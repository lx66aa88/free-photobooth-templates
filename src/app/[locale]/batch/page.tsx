/**
 * 批量生成页：/[locale]/batch/?t=<slug>
 * 静态网站：每种语言只有这一个页面，打开后在浏览器里按 ?t= 读取模板数据（/data/templates/<slug>.json）。
 */
import { getTranslations } from 'next-intl/server';
import { Suspense } from 'react';
import { BatchFromQuery, BatchSkeleton } from '@/components/batch/BatchFromQuery';
import { NO_INDEX } from '@/lib/seo';

export async function generateMetadata() {
  const t = await getTranslations('batch');
  return { robots: NO_INDEX, title: t('title') };
}

export default function BatchPage() {
  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-6">
      <Suspense fallback={<BatchSkeleton />}>
        <BatchFromQuery />
      </Suspense>
    </main>
  );
}
