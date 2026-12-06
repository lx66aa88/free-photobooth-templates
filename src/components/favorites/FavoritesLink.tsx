'use client';

/** 顶栏的“我的收藏”入口：心形图标 + 收藏数量（挂载后才显示数量，避免服务端与浏览器渲染不一致） */
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { Link } from '@/i18n/navigation';
import { useFavorites } from '../template/useFavorites';

export function FavoritesLink() {
  const t = useTranslations('favorites');
  const { ids } = useFavorites();
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 挂载后才能读到浏览器里的收藏
    setMounted(true);
  }, []);
  const n = mounted ? ids.length : 0;

  return (
    <Link href="/favorites" aria-label={n ? t('linkLabelCount', { count: n }) : t('title')} title={t('title')} className="btn btn-ghost btn-icon relative">
      <svg aria-hidden viewBox="0 0 24 24" className="size-5" fill={n ? 'var(--accent)' : 'none'} stroke={n ? 'var(--accent)' : 'currentColor'} strokeWidth="1.7" strokeLinejoin="round">
        <path d="M12 20.5s-7.5-4.6-9.3-9.4C1.4 7.6 3.6 4.5 6.9 4.5c2 0 3.6 1.1 5.1 3 1.5-1.9 3.1-3 5.1-3 3.3 0 5.5 3.1 4.2 6.6-1.8 4.8-9.3 9.4-9.3 9.4z" />
      </svg>
      {n > 0 && <span className="absolute right-0.5 top-0.5 min-w-4 rounded-full bg-foreground px-1 text-center text-[10px] font-semibold leading-4 text-background">{n > 99 ? '99+' : n}</span>}
    </Link>
  );
}
