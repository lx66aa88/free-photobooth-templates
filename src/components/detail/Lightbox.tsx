'use client';

/**
 * 全屏看大图（详情页）：基于公共 Dialog 的 full 变体。
 * - 缩放：± 按钮、双击在 100% / 200% 之间切换、键盘 + / - / 0
 * - 放大后拖动查看细节（鼠标拖动；触屏直接滑动）
 * - 未放大时左右滑动（触屏）或左右方向键切换版式；底部可直接点选版式
 * - Esc 或右上角按钮关闭
 */
import { useTranslations } from 'next-intl';
import { useRef, useState } from 'react';
import { CloseButton, Dialog } from '../ui/Dialog';

export interface LightboxItem {
  id: string;
  label: string;
  thumb: string;
}

const MIN = 1;
const MAX = 3;
const STEP = 0.5;

export function Lightbox({
  open,
  onClose,
  src,
  alt,
  items,
  activeId,
  onSelect,
}: {
  open: boolean;
  onClose: () => void;
  src: string;
  alt: string;
  items: LightboxItem[];
  activeId: string;
  onSelect: (id: string) => void;
}) {
  const t = useTranslations('detail');
  const [scale, setScale] = useState(1);
  const [dragX, setDragX] = useState(0);
  const stage = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; left: number; top: number; touch: boolean } | null>(null);
  const index = Math.max(0, items.findIndex((i) => i.id === activeId));

  const zoom = (next: number) => setScale(Math.min(MAX, Math.max(MIN, next)));
  const go = (delta: number) => {
    if (items.length < 2) return;
    setScale(1);
    onSelect(items[(index + delta + items.length) % items.length].id);
  };

  const onPointerDown = (e: React.PointerEvent) => {
    const el = stage.current;
    if (!el) return;
    drag.current = { x: e.clientX, y: e.clientY, left: el.scrollLeft, top: el.scrollTop, touch: e.pointerType !== 'mouse' };
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    const el = stage.current;
    if (!d || !el) return;
    if (scale > 1 && !d.touch) {
      // 鼠标拖动查看放大后的细节（触屏放大后由浏览器原生滚动处理）
      el.scrollLeft = d.left - (e.clientX - d.x);
      el.scrollTop = d.top - (e.clientY - d.y);
    } else if (scale === 1 && d.touch && items.length > 1) {
      setDragX(e.clientX - d.x);
    }
  };
  const onPointerUp = () => {
    if (scale === 1 && Math.abs(dragX) > 60) go(dragX < 0 ? 1 : -1);
    setDragX(0);
    drag.current = null;
  };

  return (
    <Dialog
      open={open}
      onClose={() => {
        setScale(1);
        onClose();
      }}
      label={alt}
      variant="full"
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') go(1);
        else if (e.key === 'ArrowLeft') go(-1);
        else if (e.key === '+' || e.key === '=') zoom(scale + STEP);
        else if (e.key === '-') zoom(scale - STEP);
        else if (e.key === '0') zoom(1);
      }}
    >
      <div className="flex items-center gap-2 px-3 py-2 text-background sm:px-5">
        <p className="min-w-0 flex-1 truncate text-sm font-medium">
          {alt}
          {items.length > 1 && <span className="ml-2 text-background/60">{index + 1} / {items.length}</span>}
        </p>
        <div className="flex items-center gap-1 rounded-full bg-background/10 p-1">
          <button type="button" onClick={() => zoom(scale - STEP)} disabled={scale <= MIN} aria-label={t('zoomOut')} className="btn btn-icon btn-sm min-h-9 w-9 text-background hover:bg-background/10 disabled:opacity-35">
            <svg aria-hidden viewBox="0 0 20 20" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
              <path d="M4.5 10h11" />
            </svg>
          </button>
          <button type="button" onClick={() => zoom(1)} aria-label={t('zoomReset')} className="min-w-12 rounded-full px-1 text-center text-xs tabular-nums text-background hover:bg-background/10">
            {Math.round(scale * 100)}%
          </button>
          <button type="button" onClick={() => zoom(scale + STEP)} disabled={scale >= MAX} aria-label={t('zoomIn')} className="btn btn-icon btn-sm min-h-9 w-9 text-background hover:bg-background/10 disabled:opacity-35">
            <svg aria-hidden viewBox="0 0 20 20" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
              <path d="M4.5 10h11M10 4.5v11" />
            </svg>
          </button>
        </div>
        <CloseButton label={t('closeFullscreen')} onClick={onClose} className="text-background hover:bg-background/10" />
      </div>

      <div
        ref={stage}
        className={`relative min-h-0 flex-1 overflow-auto ${scale > 1 ? 'cursor-grab active:cursor-grabbing' : ''}`}
        style={{ touchAction: scale > 1 ? 'pan-x pan-y' : 'pan-y' }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onDoubleClick={() => zoom(scale > 1 ? 1 : 2)}
      >
        <div className="flex min-h-full min-w-full items-center justify-center p-4 sm:p-8" style={{ width: scale > 1 ? `${scale * 100}%` : undefined }}>
          {/* eslint-disable-next-line @next/next/no-img-element -- 渲染核心输出的预览图 */}
          <img
            src={src}
            alt={alt}
            draggable={false}
            className="max-w-none select-none shadow-[var(--shadow-lg)] transition-transform duration-200 ease-[var(--ease-out)]"
            style={{ height: `calc((100dvh - ${items.length > 1 ? 180 : 110}px) * ${scale})`, transform: dragX ? `translateX(${dragX}px)` : undefined }}
          />
        </div>
      </div>

      {items.length > 1 && (
        <div className="flex items-center justify-center gap-3 px-4 pb-4 pt-2">
          <button type="button" onClick={() => go(-1)} aria-label={t('prevLayout')} className="btn btn-icon text-background hover:bg-background/10">
            <svg aria-hidden viewBox="0 0 20 20" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="m12.5 4.5-5.5 5.5 5.5 5.5" />
            </svg>
          </button>
          {items.map((it) => (
            <button
              key={it.id}
              type="button"
              aria-pressed={it.id === activeId}
              onClick={() => {
                setScale(1);
                onSelect(it.id);
              }}
              className={`flex items-center gap-2 rounded-[var(--radius-md)] p-1 pr-3 text-sm text-background transition-colors duration-150 ${it.id === activeId ? 'bg-background/20' : 'hover:bg-background/10'}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- 静态缩略图 */}
              <img src={it.thumb} alt="" className="h-10 w-auto rounded" />
              {it.label}
            </button>
          ))}
          <button type="button" onClick={() => go(1)} aria-label={t('nextLayout')} className="btn btn-icon text-background hover:bg-background/10">
            <svg aria-hidden viewBox="0 0 20 20" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="m7.5 4.5 5.5 5.5-5.5 5.5" />
            </svg>
          </button>
        </div>
      )}
    </Dialog>
  );
}
