'use client';

/**
 * 模板列表的浏览器端部分（静态网站没有服务器）：
 * 从地址栏读筛选条件 → 在全部模板里筛选、排序、分页 → 筛选栏 + 结果区。
 * 构建时先按“无筛选”渲染一份 TemplatesView（搜索引擎和首屏看到的就是它），
 * 浏览器打开后 TemplatesFromUrl 再按地址栏里的条件显示。
 */
import { useSearchParams } from 'next/navigation';
import { useEffect, useMemo } from 'react';
import { parseQuery, runQuery, toSearchParams, type TemplateQuery } from '@/lib/query';
import type { TemplateSummary } from '@/lib/types/template';
import { FilterPanel } from './FilterPanel';
import { QueryNavProvider } from './QueryNav';
import { ResultsGrid } from './ResultsGrid';
import { ResultsToolbar } from './ResultsToolbar';

export function TemplatesView({ all, query }: { all: TemplateSummary[]; query: TemplateQuery }) {
  const { items, total, facets } = useMemo(() => runQuery(all, query), [all, query]);
  return (
    <QueryNavProvider query={query} facets={facets} total={total}>
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-8 lg:grid-cols-[15rem_1fr]">
        <aside className="hidden lg:block">
          <div className="no-scrollbar sticky top-[calc(var(--header-h)+var(--strip-h)+16px)] max-h-[calc(100dvh-var(--header-h)-var(--strip-h)-32px)] overflow-y-auto pb-6 pr-2">
            <FilterPanel />
          </div>
        </aside>
        <section>
          <ResultsToolbar />
          <ResultsGrid items={items} />
        </section>
      </div>
    </QueryNavProvider>
  );
}

/** 按地址栏里的筛选条件显示（需要放在 Suspense 里） */
export function TemplatesFromUrl({ all }: { all: TemplateSummary[] }) {
  const sp = useSearchParams();
  const key = sp.toString();
  const query = useMemo(() => parseQuery(new URLSearchParams(key)), [key]);

  // 搜索词里能识别的部分（如“粉色 韩式”）转成正式筛选条件，地址规范化后每个条件都能单独删除
  const rawQ = sp.get('q') ?? '';
  useEffect(() => {
    if (!rawQ || rawQ.trim() === query.q) return;
    const qs = toSearchParams(query).toString();
    window.history.replaceState(null, '', qs ? `?${qs}` : window.location.pathname);
  }, [rawQ, query]);

  return <TemplatesView all={all} query={query} />;
}
