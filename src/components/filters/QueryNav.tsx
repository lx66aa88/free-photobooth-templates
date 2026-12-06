'use client';

/**
 * 列表页的“查询导航”上下文：筛选栏、标签、排序、结果网格共用。
 * 所有改动都写进地址栏（可分享、可后退）。静态网站的筛选在浏览器里完成，所以直接改地址栏
 * （history.pushState / replaceState，Next 会同步给 useSearchParams），不请求任何文件，切换瞬间完成。
 * 筛选、排序、切换浏览方式时给这次导航打上 “results” 标记，结果区据此做淡出淡入（见 ResultsGrid）；
 * 无限滚动加载下一页不打标记，新卡片直接接在后面，不打断浏览。
 */
import { addTransitionType, createContext, use, useTransition, type ReactNode } from 'react';
import { toSearchParams, type TemplateQuery } from '@/lib/query';
import type { Facets } from '@/lib/query';

interface Ctx {
  query: TemplateQuery;
  facets: Facets;
  total: number;
  pending: boolean;
  /** replace = true 时不新增历史记录（用于无限滚动加载下一页） */
  navigate: (next: TemplateQuery, opts?: { replace?: boolean }) => void;
}

const QueryNavContext = createContext<Ctx | null>(null);

export function QueryNavProvider({ query, facets, total, children }: Omit<Ctx, 'pending' | 'navigate'> & { children: ReactNode }) {
  const [pending, startTransition] = useTransition();
  const navigate: Ctx['navigate'] = (next, opts) => {
    const qs = toSearchParams(next).toString();
    // 只改查询参数，路径（含语言和部署子路径）保持不变
    const url = qs ? `?${qs}` : window.location.pathname;
    startTransition(() => {
      if (opts?.replace) {
        window.history.replaceState(null, '', url);
      } else {
        addTransitionType('results');
        window.history.pushState(null, '', url);
      }
    });
  };
  return <QueryNavContext value={{ query, facets, total, pending, navigate }}>{children}</QueryNavContext>;
}

export function useQueryNav(): Ctx {
  const ctx = use(QueryNavContext);
  if (!ctx) throw new Error('useQueryNav 必须在 QueryNavProvider 内使用');
  return ctx;
}
