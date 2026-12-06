/**
 * 搜索引擎规则：开发页不抓取。静态导出时在构建阶段生成 robots.txt。
 * 编辑器、批量页不在这里 Disallow：它们靠页面里的 noindex 排除收录，
 * 如果同时禁止抓取，搜索引擎读不到 noindex，反而可能只凭外链收录这些地址。
 */
import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/seo';

// 静态导出要求路由明确声明为静态，构建时生成文件
export const dynamic = 'force-static';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: '*', allow: '/', disallow: ['/*/dev/'] }],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
