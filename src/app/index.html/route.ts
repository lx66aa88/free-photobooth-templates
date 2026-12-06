/** 网站根地址的入口页（构建时生成 out/index.html），内容见 src/lib/entry-html.ts */
import { indexHtml } from '@/lib/entry-html';

export const dynamic = 'force-static';

export function GET() {
  return new Response(indexHtml(), { headers: { 'content-type': 'text/html; charset=utf-8' } });
}
