/**
 * 编辑器页：/[locale]/editor/?t=<slug>&size=2x6
 * 静态网站：每种语言只有这一个页面，打开后在浏览器里按 ?t= 读取模板数据（/data/templates/<slug>.json）。
 */
import { getTranslations } from 'next-intl/server';
import { Suspense } from 'react';
import { EditorFromQuery, EditorSkeleton } from '@/components/editor/EditorFromQuery';
import { NO_INDEX } from '@/lib/seo';

export async function generateMetadata() {
  const t = await getTranslations('editor');
  return { robots: NO_INDEX, title: t('title') };
}

export default function EditorPage() {
  return (
    <Suspense fallback={<EditorSkeleton />}>
      <EditorFromQuery />
    </Suspense>
  );
}
