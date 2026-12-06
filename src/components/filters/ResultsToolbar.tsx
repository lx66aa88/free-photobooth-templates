'use client';

/** 结果栏顶部：结果数量、浏览方式（网格 / 瀑布流）、排序、已选筛选标签、手机端“筛选”抽屉 */
import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import { taxonomy } from '@/lib/dictionaries';
import { activeFilterCount, EMPTY_QUERY, LIST_KEYS, SORTS, toggleValue, VIEWS, type SortKey, type ViewMode } from '@/lib/query';
import type { Locale, SizeId } from '@/lib/types/template';
import { CloseButton, Dialog } from '../ui/Dialog';
import { FilterPanel } from './FilterPanel';
import { useQueryNav } from './QueryNav';

function Chips() {
  const t = useTranslations('filters');
  const ts = useTranslations('sizes');
  const tc = useTranslations('common');
  const locale = useLocale() as Locale;
  const { query, navigate } = useQueryNav();

  const labelOf = (key: (typeof LIST_KEYS)[number], v: string | number): string => {
    if (key === 'size') return ts(v as SizeId);
    if (key === 'photos') return tc('photoCount', { count: Number(v) });
    const list = key === 'category' ? taxonomy.categories : key === 'style' ? taxonomy.styles : taxonomy.colors;
    return list.find((x) => x.id === v)?.label[locale] ?? String(v);
  };

  const chips: { key: string; label: string; remove: () => void }[] = [];
  if (query.q) chips.push({ key: 'q', label: t('keyword', { q: query.q }), remove: () => navigate({ ...query, q: '', page: 1 }) });
  for (const k of LIST_KEYS) {
    for (const v of query[k] as (string | number)[]) {
      chips.push({ key: `${k}:${v}`, label: labelOf(k, v), remove: () => navigate(toggleValue(query, k, v as never)) });
    }
  }
  if (!chips.length) return null;

  return (
    <ul className="flex flex-wrap items-center gap-2" aria-label={t('active')}>
      {chips.map((c) => (
        <li key={c.key}>
          <button type="button" onClick={c.remove} className="chip pr-2.5" aria-label={`${t('remove')} ${c.label}`}>
            {c.label}
            <svg aria-hidden viewBox="0 0 12 12" className="size-3 text-muted" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
              <path d="m3 3 6 6M9 3 3 9" />
            </svg>
          </button>
        </li>
      ))}
      <li>
        <button type="button" onClick={() => navigate({ ...EMPTY_QUERY, sort: query.sort, view: query.view })} className="link px-2 py-1 text-sm">
          {t('clearAll')}
        </button>
      </li>
    </ul>
  );
}

/** 手机端：底部抽屉形式的筛选栏（公共 Dialog） */
function MobileFilters() {
  const t = useTranslations('filters');
  const { query, total, pending } = useQueryNav();
  const [open, setOpen] = useState(false);
  const n = activeFilterCount(query);

  return (
    <div className="lg:hidden">
      <button type="button" onClick={() => setOpen(true)} className="btn btn-secondary btn-sm">
        <svg aria-hidden viewBox="0 0 20 20" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
          <path d="M3 6h14M6 10h8M8.5 14h3" />
        </svg>
        {t('title')}
        {n > 0 && <span className="rounded-full bg-brand px-1.5 text-xs font-semibold text-foreground">{n}</span>}
      </button>
      <Dialog open={open} onClose={() => setOpen(false)} label={t('title')} variant="sheet">
        <div className="flex items-center justify-between border-b border-border px-5 py-2">
          <span className="t-h3">{t('title')}</span>
          <CloseButton label={t('close')} onClick={() => setOpen(false)} className="-mr-2" />
        </div>
        <div className="overflow-y-auto px-5 py-4">
          <FilterPanel />
        </div>
        <div className="border-t border-border p-4">
          <button type="button" onClick={() => setOpen(false)} className="btn btn-primary btn-lg btn-block">
            {pending ? t('updating') : t('showResults', { count: total })}
          </button>
        </div>
      </Dialog>
    </div>
  );
}

/** 浏览方式切换：标准网格 / 瀑布流 */
function ViewSwitch() {
  const t = useTranslations('filters');
  const { query, navigate } = useQueryNav();
  const icon: Record<ViewMode, React.ReactNode> = {
    grid: <path d="M3.5 3.5h5v5h-5zM11.5 3.5h5v5h-5zM3.5 11.5h5v5h-5zM11.5 11.5h5v5h-5z" />,
    masonry: <path d="M3.5 3.5h5v8h-5zM11.5 3.5h5v4.5h-5zM3.5 14h5v2.5h-5zM11.5 10.5h5v6h-5z" />,
  };
  return (
    <div role="group" aria-label={t('view')} className="flex rounded-full bg-sunken p-1">
      {VIEWS.map((v) => (
        <button
          key={v}
          type="button"
          aria-pressed={query.view === v}
          aria-label={t(`view_${v}`)}
          title={t(`view_${v}`)}
          onClick={() => query.view !== v && navigate({ ...query, view: v })}
          className={`flex size-9 items-center justify-center rounded-full transition-colors duration-150 ${query.view === v ? 'bg-surface text-foreground shadow-[var(--shadow-sm)]' : 'text-muted hover:text-foreground'}`}
        >
          <svg aria-hidden viewBox="0 0 20 20" className="size-[18px]" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round">
            {icon[v]}
          </svg>
        </button>
      ))}
    </div>
  );
}

export function ResultsToolbar() {
  const t = useTranslations('filters');
  const { query, total, navigate } = useQueryNav();
  return (
    <div className="mb-6 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted" aria-live="polite">
          {t('results', { count: total })}
        </p>
        <div className="flex items-center gap-2">
          <MobileFilters />
          <ViewSwitch />
          <label className="flex items-center gap-2 text-sm">
            <span className="hidden text-muted sm:inline">{t('sort')}</span>
            <select
              value={query.sort}
              onChange={(e) => navigate({ ...query, sort: e.target.value as SortKey, page: 1 })}
              className="field min-h-9 w-auto rounded-full py-0 pl-3.5 pr-8 text-sm"
            >
              {SORTS.map((s) => (
                <option key={s} value={s}>
                  {t(`sort_${s}`)}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>
      <Chips />
    </div>
  );
}
