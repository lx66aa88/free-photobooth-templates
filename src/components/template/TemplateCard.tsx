'use client';

/**
 * 模板卡片（设计系统 V2）。五种状态，样式在 globals.css 的 .tcard 系列：
 * - Normal：效果图 + 名称 + 尺寸
 * - Hover：整卡上浮 4px、图片放大到 1.04、柔和阴影、【快速预览】【使用模板】淡入（触屏设备常驻）
 * - Active：按下时轻微回弹
 * - Saved：收藏心形即时变色，并轻轻弹一下
 * - Loading：图片加载完成前显示骨架屏，加载完淡入（只在第一次加载时发生）
 *
 * 两种布局：grid 统一 2:3 画框，模板按原比例居中不裁切；masonry 按模板原始比例（瀑布流）。
 * 点卡片进入详情时，图片平滑放大成详情页大图（共享元素过渡，见 ui/morph.ts）。
 */
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { Link } from '@/i18n/navigation';
import type { Locale, TemplateSummary } from '@/lib/types/template';
import { useMorphNavigation } from '../ui/morph';
import { FormatTags } from './badges';
import { QuickPreview } from './QuickPreview';
import { useFavorites } from './useFavorites';

export type CardLayout = 'grid' | 'masonry';

export function TemplateCard({
  template,
  priority = false,
  layout = 'grid',
}: {
  template: TemplateSummary;
  priority?: boolean;
  layout?: CardLayout;
}) {
  const t = useTranslations('card');
  const locale = useLocale() as Locale;
  const { isFavorite, toggle } = useFavorites();
  const [previewOpen, setPreviewOpen] = useState(false);
  const [pop, setPop] = useState(false);
  const fav = isFavorite(template.id);
  const name = template.name[locale];
  const href = `/templates/${template.slug}`;
  const mediaRef = useRef<HTMLDivElement>(null);
  const morph = useMorphNavigation();
  const go = (e: React.MouseEvent<HTMLAnchorElement>) => morph(e, href, mediaRef.current);

  // null = 还不知道（服务端输出时图片照常显示）；false = 正在加载（显示骨架屏）；true = 已加载
  const img = useRef<HTMLImageElement>(null);
  const [loaded, setLoaded] = useState<boolean | null>(null);
  useEffect(() => {
    const el = img.current;
    if (!el) return;
    // 挂载时读取图片是否已经加载完成（缓存里的图片可能在挂载前就加载好了）
    setLoaded(el.complete && el.naturalWidth > 0 ? true : (v) => v ?? false);
  }, []);

  const masonry = layout === 'masonry';
  const media = (
    <div ref={mediaRef} className="tcard-media" style={{ aspectRatio: String(masonry ? template.cover.aspect : 2 / 3) }}>
      <Link href={href} onClick={go} aria-label={name} className="absolute inset-0 block">
        {loaded === false && <span aria-hidden className="skeleton absolute inset-0" />}
        {/* eslint-disable-next-line @next/next/no-img-element -- 已按卡片尺寸生成的静态 WebP，懒加载 */}
        <img
          ref={img}
          src={template.cover.sample[locale]}
          alt={t('imageAlt', { name })}
          width={427}
          height={640}
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          data-loaded={loaded === false ? 'false' : undefined}
          onLoad={() => setLoaded(true)}
          className={`tcard-img absolute inset-0 size-full ${masonry ? 'object-cover' : 'object-contain p-3'}`}
        />
      </Link>

      <button
        type="button"
        onClick={() => {
          toggle(template.id);
          setPop(true);
        }}
        aria-pressed={fav}
        aria-label={fav ? t('unfavorite') : t('favorite')}
        className="absolute right-1 top-1 flex size-11 items-center justify-center"
      >
        <svg
          aria-hidden
          viewBox="0 0 20 20"
          className={`size-6 drop-shadow-sm transition-colors duration-150 ${pop ? 'fav-pop' : ''}`}
          onAnimationEnd={() => setPop(false)}
          fill={fav ? 'var(--accent)' : 'rgb(20 20 19 / 0.36)'}
          stroke="#fff"
          strokeWidth="1.6"
        >
          <path d="M10 16.5s-6-3.6-6-8.1A3.4 3.4 0 0 1 10 6.3a3.4 3.4 0 0 1 6 2.1c0 4.5-6 8.1-6 8.1Z" strokeLinejoin="round" />
        </svg>
      </button>

      <div className="tcard-actions absolute inset-x-2.5 bottom-2.5 grid grid-cols-2 gap-2">
        <button type="button" onClick={() => setPreviewOpen(true)} className="btn btn-secondary btn-sm shadow-[var(--shadow-sm)]">
          {t('quickPreview')}
        </button>
        <Link href={href} onClick={go} className="btn btn-primary btn-sm">
          {t('useTemplate')}
        </Link>
      </div>
    </div>
  );

  return (
    <article className="tcard">
      {media}
      <div className="mt-2.5 px-0.5">
        <h3 className="truncate font-serif text-[15px] font-semibold leading-snug">
          <Link href={href} onClick={go} className="hover:underline">
            {name}
          </Link>
        </h3>
        <FormatTags formats={template.formats} />
      </div>

      {previewOpen && <QuickPreview template={template} onClose={() => setPreviewOpen(false)} />}
    </article>
  );
}
