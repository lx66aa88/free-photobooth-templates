/** 我的收藏：收藏存在浏览器里，不需要登录。页面静态生成（带上模板列表），收藏内容在浏览器里读取。 */
import { getTranslations } from 'next-intl/server';
import { locale as rootLocale } from 'next/root-params';
import { FavoritesGrid } from '@/components/favorites/FavoritesGrid';
import { repo } from '@/lib/repo';
import { alternates, openGraph } from '@/lib/seo';
import type { Locale } from '@/lib/types/template';

export async function generateMetadata() {
  const t = await getTranslations('favorites');
  const locale = (await rootLocale()) as Locale;
  return { title: t('title'), alternates: alternates(locale, '/favorites'), openGraph: openGraph(locale, '/favorites'), robots: { index: false } };
}

export default async function FavoritesPage() {
  const t = await getTranslations('favorites');
  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-10">
      <h1 className="t-h1">{t('title')}</h1>
      <div className="mt-2">
        <FavoritesGrid all={repo.summaries()} />
      </div>
    </main>
  );
}
