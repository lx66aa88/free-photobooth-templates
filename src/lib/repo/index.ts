/**
 * 数据访问层（只在服务端使用）。
 *
 * 页面只依赖 TemplateRepository 接口：现在由本地 JSON 实现，
 * 以后换成 Supabase 实现时，页面代码不需要改。
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { withBase } from '../base-path';
import type { Locale, SizeId, Template, TemplateFormat, TemplateSummary } from '../types/template';

export interface TemplateRepository {
  /** 全部已上架模板 */
  all(): Template[];
  getBySlug(slug: string): Template | null;
  /** 列表用摘要 */
  summaries(): TemplateSummary[];
  /** 相关推荐：只取同场景，按风格、颜色重合度排序；不够就少给，不拿别的场景凑数 */
  related(t: Template, limit: number): TemplateSummary[];
  /** 同系列的其他模板（同一套设计的其他版式），按 slug 排序 */
  siblings(t: Template): TemplateSummary[];
}

/** 封面优先顺序：4×6 竖版在网格里比例最好看 */
const COVER_ORDER: SizeId[] = ['4x6', '5x5', '6x4', '2x6', 'welcome'];

/** 模板 → 列表摘要 */
export function toSummary(t: Template): TemplateSummary {
  const formats: TemplateFormat[] = t.layouts.map((l) => ({
    layoutId: l.id,
    size: l.size,
    photos: l.photoSlots.length,
    aspect: l.canvas.width / l.canvas.height,
    thumbnail: l.assets.thumbnail,
    sample: l.assets.sample,
    preview: l.assets.preview,
  }));
  const cover = [...formats].sort((a, b) => COVER_ORDER.indexOf(a.size) - COVER_ORDER.indexOf(b.size))[0];
  return {
    id: t.id,
    slug: t.slug,
    name: t.name,
    category: t.category,
    styleTags: t.styleTags,
    colors: t.colors,
    createdAt: t.createdAt,
    series: t.series ?? t.slug,
    sizes: [...new Set(t.layouts.map((l) => l.size))],
    photoCounts: [...new Set(t.layouts.map((l) => l.photoSlots.length))].sort(),
    formats,
    cover,
  };
}

/**
 * 相关度：同风格权重高于同颜色；同分时按 slug 排，结果稳定。
 * 同系列的不算（详情页另有“同系列”区块），并且每个系列只取一个，避免同一套设计占满推荐位。
 */
export function relatedTo(t: Template, pool: Template[], limit: number): TemplateSummary[] {
  const own = t.series ?? t.slug;
  const seen = new Set<string>();
  return pool
    .filter((o) => (o.series ?? o.slug) !== own && o.category === t.category)
    .map((o) => ({
      o,
      score: 2 * o.styleTags.filter((s) => t.styleTags.includes(s)).length + o.colors.filter((c) => t.colors.includes(c)).length,
    }))
    .sort((a, b) => b.score - a.score || a.o.slug.localeCompare(b.o.slug))
    .filter(({ o }) => {
      const s = o.series ?? o.slug;
      if (seen.has(s)) return false;
      seen.add(s);
      return true;
    })
    .slice(0, limit)
    .map(({ o }) => toSummary(o));
}

/** 模板里的图片地址加上部署子路径前缀（GitHub Pages 项目站点需要；本地开发时原样返回） */
function prefixAssets(t: Template): Template {
  const perLocale = (m: Record<Locale, string>) => Object.fromEntries(Object.entries(m).map(([k, v]) => [k, withBase(v)])) as Record<Locale, string>;
  return {
    ...t,
    layouts: t.layouts.map((l) => ({
      ...l,
      background: l.background.type === 'image' ? { ...l.background, src: withBase(l.background.src) } : l.background,
      ...(l.overlay ? { overlay: { ...l.overlay, src: withBase(l.overlay.src) } } : {}),
      assets: { thumbnail: withBase(l.assets.thumbnail), sample: perLocale(l.assets.sample), preview: perLocale(l.assets.preview) },
    })),
  };
}

/**
 * 本地 JSON 实现：读取 data/templates/*.json。
 * 使用同步读取，Next 预渲染时可以直接当作静态数据；生产环境只读一次并缓存。
 */
class JsonTemplateRepository implements TemplateRepository {
  private cache: Template[] | null = null;
  private readonly dir = join(process.cwd(), 'data/templates');

  all(): Template[] {
    if (this.cache && process.env.NODE_ENV === 'production') return this.cache;
    const read = (dir: string) =>
      existsSync(dir)
        ? readdirSync(dir)
            .filter((f) => f.endsWith('.json') && !f.startsWith('_'))
            .map((f) => JSON.parse(readFileSync(join(dir, f), 'utf8')) as Template)
        : [];
    // 开源免费版只读 data/templates：导入的模板要先清掉客户信息、压缩图片后再放进这里
    const list = read(this.dir)
      .filter((t) => t.status === 'published' && !t.importInfo?.restricted)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map(prefixAssets);
    this.cache = list;
    return list;
  }

  getBySlug(slug: string): Template | null {
    return this.all().find((t) => t.slug === slug) ?? null;
  }

  summaries(): TemplateSummary[] {
    return this.all().map(toSummary);
  }

  related(t: Template, limit: number): TemplateSummary[] {
    return relatedTo(t, this.all(), limit);
  }

  siblings(t: Template): TemplateSummary[] {
    if (!t.series) return [];
    return this.all()
      .filter((o) => o.series === t.series && o.id !== t.id)
      .sort((a, b) => a.slug.localeCompare(b.slug, 'en', { numeric: true }))
      .map(toSummary);
  }
}

export const repo: TemplateRepository = new JsonTemplateRepository();
