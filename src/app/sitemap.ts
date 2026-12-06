/**
 * 站点地图：每个页面列出三种语言版本和 x-default（hreflang，与页面里的一致），方便搜索引擎分别收录中文、韩文、英文页面。
 * 构建时生成 sitemap.xml；地址末尾带 /，与 trailingSlash 设置一致。
 */
import type { MetadataRoute } from 'next';
import { repo } from '@/lib/repo';
import { languageUrls, pageUrl } from '@/lib/seo';
import { LOCALES } from '@/lib/types/template';

// 静态导出要求路由明确声明为静态，构建时生成文件
export const dynamic = 'force-static';

export default function sitemap(): MetadataRoute.Sitemap {
  const templates = repo.all();
  // 首页和列表页的更新时间 = 所有模板里最近一次创建或修改的时间（不用构建时间：模板没变，日期就不变）
  const times = templates.flatMap((t) => [Date.parse(t.createdAt), Date.parse(t.updatedAt)]).filter(Number.isFinite);
  const latest = times.length ? new Date(Math.max(...times)).toISOString() : undefined;
  const pages: { path: string; lastModified?: string; priority: number }[] = [
    { path: '/', lastModified: latest, priority: 1 },
    { path: '/templates/', lastModified: latest, priority: 0.9 },
    { path: '/guides/', priority: 0.6 },
    { path: '/faq/', priority: 0.6 },
    { path: '/license/', priority: 0.4 },
    ...templates.map((t) => ({ path: `/templates/${t.slug}/`, lastModified: t.updatedAt, priority: 0.7 })),
  ];
  return pages.flatMap((p) =>
    LOCALES.map((locale) => ({
      url: pageUrl(locale, p.path),
      lastModified: p.lastModified,
      priority: p.priority,
      alternates: { languages: languageUrls(p.path) },
    })),
  );
}
