/**
 * 单个模板的完整数据：/data/templates/<slug>.json
 * 编辑器和批量生成页是同一个静态页面（/editor/?t=<slug>），打开后在浏览器里按 slug 读取这个文件。
 * 静态导出时为每个模板各生成一个 JSON 文件。
 */
import { repo } from '@/lib/repo';

export const dynamic = 'force-static';

export function generateStaticParams() {
  return repo.all().map((t) => ({ file: `${t.slug}.json` }));
}

export async function GET(_req: Request, { params }: RouteContext<'/data/templates/[file]'>) {
  const { file } = await params;
  const tpl = repo.getBySlug(file.replace(/\.json$/, ''));
  if (!tpl) return new Response('Not found', { status: 404 });
  return Response.json(tpl);
}
