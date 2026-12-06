/**
 * 站点地图：每个页面列出三种语言版本（hreflang），方便搜索引擎分别收录中文、韩文、英文页面。
 * 构建时生成 sitemap.xml；地址末尾带 /，与 trailingSlash 设置一致。
 */
import type { MetadataRoute } from 'next';
import { repo } from '@/lib/repo';
import { HREFLANG, SITE_URL } from '@/lib/seo';
import { LOCALES } from '@/lib/types/template';

// 静态导出要求路由明确声明为静态，构建时生成文件
export const dynamic = 'force-static';

export default function sitemap(): MetadataRoute.Sitemap {
  const pages: { path: string; lastModified?: string; priority: number }[] = [
    { path: '/', priority: 1 },
    { path: '/templates/', priority: 0.9 },
    { path: '/guides/', priority: 0.6 },
    { path: '/faq/', priority: 0.6 },
    { path: '/license/', priority: 0.4 },
    ...repo.all().map((t) => ({ path: `/templates/${t.slug}/`, lastModified: t.updatedAt, priority: 0.7 })),
  ];
  return pages.flatMap((p) =>
    LOCALES.map((locale) => ({
      url: `${SITE_URL}/${locale}${p.path}`,
      lastModified: p.lastModified,
      priority: p.priority,
      alternates: { languages: Object.fromEntries(LOCALES.map((l) => [HREFLANG[l], `${SITE_URL}/${l}${p.path}`])) },
    })),
  );
}
