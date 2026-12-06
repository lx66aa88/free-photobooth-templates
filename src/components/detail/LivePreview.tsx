'use client';

/**
 * 实时预览：表单一改，用渲染核心重画（防抖 150ms），新图出来之前保留旧图，不闪烁。
 * 首次渲染前先显示静态预览图，页面打开即有内容。
 */
import { useEffect, useRef, useState } from 'react';
import { renderToDataURL, type RenderOptions } from '@/lib/render/renderer';
import { fullBleedSize } from '@/lib/sizes';
import type { Layout } from '@/lib/types/template';

/** 输出高度：在 2 倍屏上显示约 550px 高也清晰 */
const OUTPUT_H = 1100;

export function LivePreview({
  layout,
  options,
  placeholder,
  alt,
  onRendered,
  onImage,
}: {
  layout: Layout;
  options: RenderOptions;
  /** 首次渲染完成前显示的静态图 */
  placeholder: string;
  alt: string;
  onRendered?: (overflowTextIds: string[]) => void;
  /** 当前显示的图片地址变化时通知（全屏查看用同一张图） */
  onImage?: (url: string) => void;
}) {
  const [src, setSrc] = useState<{ url: string; key: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const seq = useRef(0);
  const cb = useRef(onRendered);
  useEffect(() => {
    cb.current = onRendered;
  });

  // 选项序列化后作为依赖，避免父组件每次渲染都触发重画
  const optsKey = JSON.stringify(options);
  useEffect(() => {
    const my = ++seq.current;
    const timer = setTimeout(async () => {
      setBusy(true);
      const opts = JSON.parse(optsKey) as RenderOptions;
      const size = opts.guides ? fullBleedSize(layout.canvas) : layout.canvas;
      const { dataUrl, overflowTextIds } = await renderToDataURL(layout, opts, {
        width: Math.round((OUTPUT_H * size.width) / size.height),
        format: 'webp',
        quality: 0.9,
        includeBleed: !!opts.guides,
      });
      if (my !== seq.current) return; // 已有更新的渲染请求，丢弃这次结果
      setSrc({ url: dataUrl, key: layout.id });
      setBusy(false);
      cb.current?.(overflowTextIds);
    }, 150);
    return () => clearTimeout(timer);
  }, [layout, optsKey]);

  // 切换版式时，旧版式的图不能拿来占位（比例不同）
  const shown = src && src.key === layout.id ? src.url : placeholder;
  const imageCb = useRef(onImage);
  useEffect(() => {
    imageCb.current = onImage;
  });
  useEffect(() => {
    imageCb.current?.(shown);
  }, [shown]);

  return (
    <div className="relative flex h-full items-center justify-center">
      {/* eslint-disable-next-line @next/next/no-img-element -- 渲染核心实时输出的图片 */}
      <img src={shown} alt={alt} className={`max-h-full w-auto max-w-full rounded-sm object-contain shadow-[var(--shadow-md)] transition-opacity duration-200 ${busy ? 'opacity-90' : ''}`} />
      {busy && <span className="absolute right-2 top-2 size-2 animate-pulse rounded-full bg-brand" aria-hidden />}
    </div>
  );
}
