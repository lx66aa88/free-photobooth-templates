'use client';

/** 出错页：页面渲染出错时显示，可以重试或回到首页（Next 16：重试函数叫 retry） */
import { useTranslations } from 'next-intl';
import { useEffect } from 'react';
import { Link } from '@/i18n/navigation';

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  const t = useTranslations('errorPage');
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="mx-auto w-full max-w-xl px-4 py-24 text-center">
      <p className="t-eyebrow">{t('eyebrow')}</p>
      <h1 className="t-h1 mt-2">{t('title')}</h1>
      <p className="mx-auto mt-3 max-w-md text-muted">{t('desc')}</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <button type="button" onClick={() => retry()} className="btn btn-primary">
          {t('retry')}
        </button>
        <Link href="/" className="btn btn-secondary">
          {t('home')}
        </Link>
      </div>
    </main>
  );
}
