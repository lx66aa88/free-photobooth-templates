'use client';

/**
 * 分类图标条的展示部分（服务端预渲染、浏览器端都能用）。
 * 当前选中的一项文字加深、带陶土色下划线；吸附在顶栏下方（sticky）；手机上横向滑动，两端淡出提示还有内容。
 * 列表页用 StripNavFromUrl：根据地址栏里的筛选条件判断选中哪一项（静态网站只能在浏览器里读地址栏）。
 */
import { useSearchParams } from 'next/navigation';
import type { ReactNode } from 'react';
import { Link } from '@/i18n/navigation';
import { parseQuery, type TemplateQuery } from '@/lib/query';

export interface StripItem {
  id: string;
  label: string;
  href: string;
}

/** 分类图标（线条风格，跟随文字颜色） */
const ICONS: Record<string, ReactNode> = {
  all: (
    <>
      <rect x="4" y="4" width="7" height="7" rx="1.5" />
      <rect x="13" y="4" width="7" height="7" rx="1.5" />
      <rect x="4" y="13" width="7" height="7" rx="1.5" />
      <rect x="13" y="13" width="7" height="7" rx="1.5" />
    </>
  ),
  wedding: (
    <>
      <circle cx="9" cy="14.5" r="5" />
      <circle cx="15" cy="14.5" r="5" />
      <path d="M10.5 6.5 12 4l1.5 2.5L12 8z" />
    </>
  ),
  birthday: (
    <>
      <path d="M4 20h16" />
      <rect x="5" y="12" width="14" height="8" rx="1.5" />
      <path d="M5 15.5c2.3 1.4 4.7 1.4 7 0s4.7-1.4 7 0" />
      <path d="M12 12V8.5" />
      <path d="M12 6.2c.9-.9.9-1.9 0-2.9-.9 1-.9 2 0 2.9z" />
    </>
  ),
  'first-birthday': (
    <>
      <circle cx="9" cy="9" r="5" />
      <path d="m12.6 12.6 6.4 6.4" />
      <path d="m17.2 21 3.8-3.8" />
    </>
  ),
  graduation: (
    <>
      <path d="M2 9.5 12 5l10 4.5L12 14z" />
      <path d="M6.5 11.5v4.5c3 2 8 2 11 0v-4.5" />
      <path d="M22 9.5v5" />
    </>
  ),
  corporate: (
    <>
      <rect x="3" y="7" width="18" height="13" rx="2" />
      <path d="M9 7V5h6v2" />
      <path d="M3 12.5h18" />
    </>
  ),
  holiday: <path d="m12 3 2.3 5.4 5.7.6-4.3 3.8 1.3 5.7L12 15.6l-5 2.9 1.3-5.7L4 9l5.7-.6z" />,
  // 通用：笑脸气球
  general: (
    <>
      <ellipse cx="12" cy="9" rx="6" ry="6.5" />
      <path d="M11 15.5h2l-1 1.5z" />
      <path d="M12 17c-1.5 1.5 1.5 2.5 0 4.5" />
    </>
  ),
  'chinese-festive': (
    <>
      <path d="M12 2v2" />
      <rect x="9" y="4" width="6" height="2" rx="0.5" />
      <ellipse cx="12" cy="12" rx="6.5" ry="6" />
      <path d="M12 6v12" />
      <path d="M9 18h6" />
      <path d="M12 18v3.5" />
    </>
  ),
  minimal: <rect x="5" y="5" width="14" height="14" rx="1" />,
  vintage: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3.2 2" />
    </>
  ),
  cartoon: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M8.5 14.5c1.8 2 5.2 2 7 0" />
      <path d="M9 9.5h.01M15 9.5h.01" />
    </>
  ),
  french: (
    <>
      <path d="M8 3h8l-1 6a3 3 0 0 1-6 0z" />
      <path d="M12 12v8" />
      <path d="M8.5 20.5h7" />
    </>
  ),
  korean: <path d="M12 21s-7-4.4-8.6-8.8C2.2 8.9 4.3 6 7.4 6c1.9 0 3.4 1 4.6 2.8C13.2 7 14.7 6 16.6 6c3.1 0 5.2 2.9 4 6.2C19 16.6 12 21 12 21z" />,
};

export function StripNav({ items, allLabel, active = null, className = '' }: { items: StripItem[]; allLabel: string; active?: string | null; className?: string }) {
  return (
    <nav aria-label={allLabel} className={`sticky top-[var(--header-h)] z-30 h-[var(--strip-h)] border-b border-border bg-background/92 backdrop-blur-md ${className}`}>
      <ul className="no-scrollbar mx-auto flex h-full max-w-7xl snap-x gap-7 overflow-x-auto px-4 [mask-image:linear-gradient(to_right,transparent,#000_20px,#000_calc(100%-20px),transparent)] lg:justify-center lg:[mask-image:none]">
        {items.map((it) => {
          const on = it.id === active;
          return (
            <li key={it.id} className="shrink-0 snap-start">
              <Link
                href={it.href}
                aria-current={on ? 'page' : undefined}
                className={`flex h-full min-w-11 flex-col items-center justify-center gap-1.5 border-b-2 pt-1 text-xs font-semibold transition-colors duration-150 hover:text-foreground ${on ? 'border-brand text-foreground' : 'border-transparent text-muted hover:border-border'}`}
              >
                <svg aria-hidden viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                  {ICONS[it.id] ?? ICONS.minimal}
                </svg>
                {it.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** 选中项：只按一个场景或一个风格筛选时高亮它；没有场景和风格条件时高亮“全部” */
function activeStrip({ category, style }: TemplateQuery): string | null {
  if (!category.length && !style.length) return 'all';
  if (category.length === 1 && !style.length) return category[0];
  if (style.length === 1 && !category.length) return style[0];
  return null;
}

/** 列表页：按地址栏里的筛选条件高亮（需要放在 Suspense 里） */
export function StripNavFromUrl(props: { items: StripItem[]; allLabel: string; className?: string }) {
  const sp = useSearchParams();
  return <StripNav {...props} active={activeStrip(parseQuery(sp))} />;
}
