/** 搜索引擎规则：工具类页面（编辑器、批量、开发页）不收录。静态导出时在构建阶段生成 robots.txt。 */
import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/seo';

// 静态导出要求路由明确声明为静态，构建时生成文件
export const dynamic = 'force-static';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: '*', allow: '/', disallow: ['/*/editor/', '/*/batch/', '/*/dev/'] }],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
