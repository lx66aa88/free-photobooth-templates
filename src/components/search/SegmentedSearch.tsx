'use client';

/**
 * 首页的分段搜索条：场合 | 尺寸 | 风格 + 圆形搜索按钮。
 * 点某一段弹出选项，选好后点搜索，跳到列表页并带上对应筛选条件（地址可以直接分享）。
 */
import { useEffect, useRef, useState } from 'react';
import { useRouter } from '@/i18n/navigation';
import { templatesHref } from '@/lib/query';
import type { CategoryId, SizeId, StyleId } from '@/lib/types/template';

type Key = 'category' | 'size' | 'style';
interface Option {
  id: string;
  label: string;
}

export interface SegmentedSearchProps {
  options: Record<Key, Option[]>;
  labels: { segment: Record<Key, string>; pick: Record<Key, string>; any: string; submit: string };
}

const KEYS: Key[] = ['category', 'size', 'style'];

export function SegmentedSearch({ options, labels }: SegmentedSearchProps) {
  const router = useRouter();
  const [open, setOpen] = useState<Key | null>(null);
  const [value, setValue] = useState<Record<Key, string | null>>({ category: null, size: null, style: null });
  const box = useRef<HTMLDivElement>(null);

  // 点外面或按 Esc 关闭弹层
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(null);
    };
    document.addEventListener('pointerdown', onDown);
    return () => document.removeEventListener('pointerdown', onDown);
  }, [open]);

  const label = (k: Key) => options[k].find((o) => o.id === value[k])?.label ?? labels.any;
  const submit = () => {
    router.push(
      templatesHref({
        category: value.category ? [value.category as CategoryId] : [],
        size: value.size ? [value.size as SizeId] : [],
        style: value.style ? [value.style as StyleId] : [],
      }),
    );
  };

  return (
    <div ref={box} className="relative mx-auto max-w-[860px] text-left" onKeyDown={(e) => e.key === 'Escape' && setOpen(null)}>
      <div className={`flex items-center rounded-full border border-border shadow-[var(--shadow-sm)] transition-colors duration-200 ${open ? 'bg-sunken' : 'bg-surface'}`}>
        {KEYS.map((k, i) => (
          <div key={k} className="flex min-w-0 flex-1 items-center">
            {i > 0 && <span aria-hidden className="h-8 w-px shrink-0 bg-border" />}
            <button
              type="button"
              onClick={() => setOpen(open === k ? null : k)}
              aria-expanded={open === k}
              aria-haspopup="true"
              className={`min-h-16 w-full min-w-0 rounded-full px-4 py-2.5 text-left transition duration-200 sm:px-7 ${open === k ? 'bg-surface shadow-[var(--shadow-md)]' : 'hover:bg-sunken'}`}
            >
              <span className="block text-xs font-bold">{labels.segment[k]}</span>
              <span className={`mt-0.5 block truncate text-[15px] ${value[k] ? 'text-foreground' : 'text-muted'}`}>{label(k)}</span>
            </button>
          </div>
        ))}
        <button
          type="button"
          onClick={submit}
          aria-label={labels.submit}
          className="mx-2 flex size-12 shrink-0 items-center justify-center rounded-full bg-brand text-white transition duration-200 hover:brightness-105 active:scale-95"
        >
          <svg aria-hidden viewBox="0 0 24 24" className="size-[18px]" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round">
            <circle cx="10.5" cy="10.5" r="6.5" />
            <path d="m15.5 15.5 5 5" />
          </svg>
        </button>
      </div>

      {open && (
        <div className="fade-in absolute inset-x-0 top-[calc(100%+12px)] z-20 rounded-[var(--radius-xl)] border border-border bg-surface p-6 shadow-[var(--shadow-lg)]">
          <p className="mb-3.5 text-sm font-bold">{labels.pick[open]}</p>
          <div className="flex flex-wrap gap-2.5">
            {[{ id: '', label: labels.any }, ...options[open]].map((o) => {
              const on = (value[open] ?? '') === o.id;
              return (
                <button
                  key={o.id || 'any'}
                  type="button"
                  aria-pressed={on}
                  onClick={() => {
                    setValue((v) => ({ ...v, [open]: o.id || null }));
                    setOpen(null);
                  }}
                  className="chip min-h-11 px-[18px] text-[15px]"
                >
                  {o.label}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
