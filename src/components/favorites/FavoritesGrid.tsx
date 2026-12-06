'use client';

/**
 * 我的收藏：收藏的 id 存在浏览器本地（useFavorites），模板信息来自页面里的模板列表（静态网站没有服务器）。
 * - 挂载前显示骨架，不会先闪一下“还没有收藏”
 * - 在这里取消收藏，卡片立即消失
 */
import { useTranslations } from 'next-intl';
import { useEffect, useMemo, useState } from 'react';
import { Link } from '@/i18n/navigation';
import type { TemplateSummary } from '@/lib/types/template';
import { TemplateCard } from '../template/TemplateCard';
import { useFavorites } from '../template/useFavorites';

const GRID = 'grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 md:gap-x-6 md:gap-y-8 lg:grid-cols-4';

export function FavoritesGrid({ all }: { all: TemplateSummary[] }) {
  const t = useTranslations('favorites');
  const { ids } = useFavorites();
  const [mounted, setMounted] = useState(false);
  const byId = useMemo(() => new Map(all.map((x) => [x.id, x])), [all]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 挂载后才能读到浏览器里的收藏
    setMounted(true);
  }, []);

  // 只显示仍在收藏里、且模板库里还有的模板（下架的模板自动不显示）；最近收藏的在前
  const items = mounted ? ids.map((id) => byId.get(id)).filter((x): x is TemplateSummary => !!x) : [];

  return (
    <div>
      <p className="mb-6 text-sm text-muted">{t('noteLocal')}</p>
      {!mounted ? (
        <ul className={GRID} aria-hidden>
          {Array.from({ length: 4 }, (_, i) => (
            <li key={i}>
              <div className="skeleton aspect-[2/3] rounded-[var(--radius-lg)]" />
              <div className="skeleton mt-3 h-4 w-3/4 rounded-full" />
            </li>
          ))}
        </ul>
      ) : items.length === 0 ? (
        <div className="panel px-6 py-16 text-center">
          <svg aria-hidden viewBox="0 0 24 24" className="mx-auto size-10 text-brand" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round">
            <path d="M12 20.5s-7.5-4.6-9.3-9.4C1.4 7.6 3.6 4.5 6.9 4.5c2 0 3.6 1.1 5.1 3 1.5-1.9 3.1-3 5.1-3 3.3 0 5.5 3.1 4.2 6.6-1.8 4.8-9.3 9.4-9.3 9.4z" />
          </svg>
          <p className="t-h3 mt-4">{t('emptyTitle')}</p>
          <p className="mt-1 text-sm text-muted">{t('emptyDesc')}</p>
          <Link href="/templates" className="btn btn-primary mt-6">
            {t('browse')}
          </Link>
        </div>
      ) : (
        <>
          <p className="mb-4 text-sm text-muted" aria-live="polite">
            {t('count', { count: items.length })}
          </p>
          <ul className={GRID}>
            {items.map((x, i) => (
              <li key={x.id}>
                <TemplateCard template={x} priority={i < 4} />
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
