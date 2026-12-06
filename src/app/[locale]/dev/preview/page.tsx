/** 开发预览页：/[locale]/dev/preview（生产环境不可访问） */
import { getTranslations } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { PreviewGrid } from '@/components/dev/PreviewGrid';
import { repo } from '@/lib/repo';

export const metadata = { robots: { index: false, follow: false } };

export default async function DevPreviewPage() {
  if (process.env.NODE_ENV === 'production') notFound();
  const t = await getTranslations('dev');
  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-8">
      <h1 className="mb-2 text-2xl font-semibold">{t('previewTitle')}</h1>
      <PreviewGrid templates={repo.all()} />
    </main>
  );
}
