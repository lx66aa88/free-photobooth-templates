/**
 * GitHub Pages 的 404 页：构建时生成 out/fallback-404.html，
 * 构建结束后由 package.json 里的 postbuild 改名为 out/404.html（覆盖 Next 自带的英文 404）。
 * 内容见 src/lib/entry-html.ts
 */
import { notFoundHtml } from '@/lib/entry-html';

export const dynamic = 'force-static';

export function GET() {
  return new Response(notFoundHtml(), { headers: { 'content-type': 'text/html; charset=utf-8' } });
}
