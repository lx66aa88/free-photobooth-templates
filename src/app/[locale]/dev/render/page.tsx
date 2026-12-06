/** 缩略图生成入口：/[locale]/dev/render（仅供 scripts/render-assets.ts 调用，生产环境不可访问） */
import { notFound } from 'next/navigation';
import { RenderHarness } from '@/components/dev/RenderHarness';
import { repo } from '@/lib/repo';

export const metadata = { robots: { index: false, follow: false } };

export default function DevRenderPage() {
  if (process.env.NODE_ENV === 'production') notFound();
  return <RenderHarness templates={repo.all()} />;
}
