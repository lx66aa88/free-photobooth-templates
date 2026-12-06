'use client';

/**
 * 结果区：标准网格 / 瀑布流两种浏览方式 + 无限滚动。
 * - 无限滚动：快到末尾时把 URL 的 page 加 1（replace，不产生历史记录），服务端返回前 page×24 个结果；
 *   返回列表时页面由 Next 原样保留（含已加载的数量和滚动位置）。
 * - 骨架卡片：还有下一页时，在同一个列表末尾放一页骨架卡片（按位置编号）。新卡片到达时直接占用骨架的位置，
 *   下一页的骨架再接在后面——已显示的东西都不移动，页脚也始终在视口之外（不跳动）。
 * - 瀑布流按每 24 个一组排版：加载下一页只在下面多一组，已显示的卡片不会被重新分栏。
 * - 筛选、排序、切换浏览方式时，结果区整体淡出淡入（QueryNav 打的 “results” 标记）。
 */
import { useTranslations } from 'next-intl';
import { useEffect, useRef, ViewTransition } from 'react';
import { EMPTY_QUERY, PAGE_SIZE } from '@/lib/query';
import type { TemplateSummary } from '@/lib/types/template';
import { TemplateCard } from '../template/TemplateCard';
import { useQueryNav } from './QueryNav';

const GRID = 'grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 md:gap-x-6 md:gap-y-8 xl:grid-cols-4';
const COLUMNS = 'columns-2 gap-3 sm:columns-3 md:gap-6 xl:columns-4';
const COLUMN_ITEM = 'mb-5 break-inside-avoid md:mb-7';

/** 骨架卡片：和真卡片同样的画框比例和文字行 */
function SkeletonCard({ className = '', ref }: { className?: string; ref?: React.Ref<HTMLLIElement> }) {
  return (
    <li ref={ref} aria-hidden className={className}>
      <div className="skeleton aspect-[2/3] rounded-[var(--radius-lg)]" />
      <div className="skeleton mt-3 h-4 w-3/4 rounded-full" />
      <div className="skeleton mt-2 h-3 w-1/2 rounded-full" />
    </li>
  );
}

export function ResultsGrid({ items }: { items: TemplateSummary[] }) {
  const t = useTranslations('filters');
  const { query, total, pending, navigate } = useQueryNav();
  const sentinel = useRef<HTMLLIElement>(null);
  const hasMore = items.length < total;
  const masonry = query.view === 'masonry';

  // 第一张骨架卡片接近视口时加载下一页
  useEffect(() => {
    const el = sentinel.current;
    if (!el || !hasMore || pending) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) navigate({ ...query, page: query.page + 1 }, { replace: true });
      },
      { rootMargin: '1200px 0px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [hasMore, pending, query, navigate]);

  if (total === 0) {
    return (
      <div className="panel px-6 py-16 text-center">
        <p className="t-h3">{t('emptyTitle')}</p>
        <p className="mt-1 text-sm text-muted">{t('emptyDesc')}</p>
        <button type="button" onClick={() => navigate({ ...EMPTY_QUERY, sort: query.sort, view: query.view })} className="btn btn-primary mt-5">
          {t('clearAll')}
        </button>
      </div>
    );
  }

  const card = (tpl: TemplateSummary, i: number) => <TemplateCard template={tpl} priority={i < 4} layout={query.view} />;
  const skeletonCount = hasMore ? Math.min(PAGE_SIZE, total - items.length) : 0;
  // 按“将来会出现在第几位”编号：新卡片到达后，这些骨架节点被移除，而不是被往下推
  const skeletons = Array.from({ length: skeletonCount }, (_, i) => (
    <SkeletonCard key={`sk-${items.length + i}`} ref={i === 0 ? sentinel : undefined} className={masonry ? COLUMN_ITEM : ''} />
  ));
  const groups = Math.ceil(items.length / PAGE_SIZE);

  return (
    <div>
      <ViewTransition update={{ results: 'results', default: 'none' }} default="none">
        <div>
          {masonry ? (
            <>
              {Array.from({ length: groups }, (_, g) => (
                <ul key={g} className={COLUMNS}>
                  {items.slice(g * PAGE_SIZE, (g + 1) * PAGE_SIZE).map((tpl, i) => (
                    <li key={tpl.id} className={COLUMN_ITEM}>
                      {card(tpl, g * PAGE_SIZE + i)}
                    </li>
                  ))}
                </ul>
              ))}
              {/* 下一组的位置先放骨架（与将来的那一组同一个 key） */}
              {skeletonCount > 0 && (
                <ul key={groups} className={COLUMNS}>
                  {skeletons}
                </ul>
              )}
            </>
          ) : (
            <ul className={GRID}>
              {items.map((tpl, i) => (
                <li key={tpl.id}>{card(tpl, i)}</li>
              ))}
              {skeletons}
            </ul>
          )}
        </div>
      </ViewTransition>
      <p aria-live="polite" className={hasMore ? 'sr-only' : 'flex h-20 items-center justify-center text-sm text-muted'}>
        {hasMore ? (pending ? t('loadingMore') : '') : items.length > 8 ? t('end') : ''}
      </p>
    </div>
  );
}
