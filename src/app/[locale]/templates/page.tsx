/**
 * 模板列表 / 分类页：/[locale]/templates/?category=...&size=...&view=masonry
 * 筛选、排序、浏览方式全部在地址栏里，可分享、可后退。
 * 静态网站：构建时把全部模板摘要放进页面，并按“无筛选”预渲染一份；
 * 浏览器打开后按地址栏里的条件在本地筛选（不需要服务器，切换筛选瞬间完成）。
 */
import { getTranslations } from 'next-intl/server';
import { locale as rootLocale } from 'next/root-params';
import { Suspense } from 'react';
import { TemplatesFromUrl, TemplatesView } from '@/components/filters/TemplatesBrowser';
import { CategoryStrip } from '@/components/layout/CategoryStrip';
import { EMPTY_QUERY } from '@/lib/query';
import { repo } from '@/lib/repo';
import { alternates, openGraph } from '@/lib/seo';
import type { Locale } from '@/lib/types/template';

export async function generateMetadata() {
  const t = await getTranslations('list');
  const locale = (await rootLocale()) as Locale;
  return { title: t('title'), description: t('subtitle'), alternates: alternates(locale, '/templates'), openGraph: openGraph(locale, '/templates') };
}

export default async function TemplatesPage() {
  const t = await getTranslations('list');
  const th = await getTranslations('home');
  const locale = (await rootLocale()) as Locale;
  const all = repo.summaries();
  return (
    <main className="w-full">
      <div className="mx-auto max-w-7xl px-4 pb-6 pt-10">
        <h1 className="t-h1">{t('title')}</h1>
        <p className="mt-1.5 max-w-2xl text-muted">{t('subtitle')}</p>
      </div>
      <CategoryStrip locale={locale} allLabel={th('all')} followUrl />
      <Suspense fallback={<TemplatesView all={all} query={EMPTY_QUERY} />}>
        <TemplatesFromUrl all={all} />
      </Suspense>
    </main>
  );
}
