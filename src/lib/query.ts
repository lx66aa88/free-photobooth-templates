/**
 * 列表查询：URL 参数 ⇄ 查询条件、组合搜索解析、筛选、分面计数、排序。
 * 纯函数，在浏览器里执行（静态网站没有服务器）：列表页、筛选栏、搜索框共用。
 *
 * URL 示例：/zh/templates?category=wedding&size=2x6&photos=3&style=korean,minimal&color=pink&sort=newest&q=花
 * 规则：同一组内多选为“或”，不同组之间为“且”；尺寸和格数按同一个版式判断。
 */
import { taxonomy } from './dictionaries';
import { SIZE_IDS, type SizeId, type TemplateSummary } from './types/template';

export const SORTS = ['recommended', 'newest'] as const;
export type SortKey = (typeof SORTS)[number];
export const PHOTO_COUNTS = [1, 2, 3, 4, 6] as const;
/** 浏览方式：标准网格（统一画框）/ 瀑布流（按模板原始比例） */
export const VIEWS = ['grid', 'masonry'] as const;
export type ViewMode = (typeof VIEWS)[number];
/** 每次加载的数量（无限滚动每次多加载这么多） */
export const PAGE_SIZE = 24;

export interface TemplateQuery {
  /** 搜索框里没被识别成筛选条件的文字 */
  q: string;
  category: string[];
  size: SizeId[];
  photos: number[];
  style: string[];
  color: string[];
  sort: SortKey;
  /** 已加载到第几页（无限滚动），返回列表时据此恢复 */
  page: number;
  /** 浏览方式（写进地址，返回列表、分享链接时保持不变） */
  view: ViewMode;
}

export const EMPTY_QUERY: TemplateQuery = { q: '', category: [], size: [], photos: [], style: [], color: [], sort: 'recommended', page: 1, view: 'grid' };

export type ListKey = 'category' | 'size' | 'photos' | 'style' | 'color';
export const LIST_KEYS: ListKey[] = ['category', 'size', 'photos', 'style', 'color'];

/* ───────────────────────── 组合搜索解析 ───────────────────────── */

type Term = { alias: string; key: ListKey; value: string };

/** 尺寸的同义词（场景/风格/颜色的同义词在 data/taxonomy.json） */
const EXTRA_TERMS: Term[] = [
  ...['2x6', '2×6', '2*6', '条状', '长条', '스트립', 'strip'].map((alias) => ({ alias, key: 'size' as const, value: '2x6' })),
  ...['4x6', '4×6', '4*6', '竖版', '세로'].map((alias) => ({ alias, key: 'size' as const, value: '4x6' })),
  ...['6x4', '6×4', '6*4', '横版', '가로'].map((alias) => ({ alias, key: 'size' as const, value: '6x4' })),
  ...['5x5', '5×5', '方形', '正方形', '정사각', 'square'].map((alias) => ({ alias, key: 'size' as const, value: '5x5' })),
  ...['欢迎屏', '欢迎牌', '웰컴', 'welcome'].map((alias) => ({ alias, key: 'size' as const, value: 'welcome' })),
];

let termCache: Term[] | null = null;
function terms(): Term[] {
  if (termCache) return termCache;
  const fromTaxonomy = (key: 'category' | 'style' | 'color', list: { id: string; aliases: string[]; label: Record<string, string> }[]) =>
    list.flatMap((e) => [...e.aliases, ...Object.values(e.label)].map((alias) => ({ alias: alias.toLowerCase(), key, value: e.id })));
  // 长词优先匹配（“周岁宴”先于“周岁”，“first birthday”先于“birthday”）
  termCache = [
    ...fromTaxonomy('category', taxonomy.categories),
    ...fromTaxonomy('style', taxonomy.styles),
    ...fromTaxonomy('color', taxonomy.colors),
    ...EXTRA_TERMS.map((t) => ({ ...t, alias: t.alias.toLowerCase() })),
  ].sort((a, b) => b.alias.length - a.alias.length);
  return termCache;
}

/** 不参与搜索的虚词 */
const STOPWORDS = new Set(['免费', '무료', 'free', '模板', '的', '템플릿', 'template', 'templates', 'photo', 'booth', '照相亭', '포토부스']);
const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * 把“粉色 韩式 婚礼”“粉色韩式婚礼”“pink korean wedding”这类输入
 * 拆成筛选条件；剩下没认出来的词作为关键词匹配模板名称。
 */
export function parseSearch(input: string): Omit<TemplateQuery, 'sort' | 'page'> {
  const out: Omit<TemplateQuery, 'sort' | 'page'> = { ...EMPTY_QUERY, category: [], size: [], photos: [], style: [], color: [] };
  let rest = ` ${input.toLowerCase().replace(/[，,、/|]+/g, ' ')} `;
  for (const t of terms()) {
    // 拉丁字母的词要整词匹配（避免 “red” 命中 “credit”）；中韩文直接包含即可
    const re = /^[\x20-\x7e]+$/.test(t.alias) ? new RegExp(`(^|[^a-z0-9])${escapeRe(t.alias)}(?=$|[^a-z0-9])`, 'g') : new RegExp(escapeRe(t.alias), 'g');
    if (!re.test(rest)) continue;
    rest = rest.replace(re, (m, pre?: string) => `${typeof pre === 'string' ? pre : ''} `);
    if (t.key === 'size') out.size = [...new Set([...out.size, t.value as SizeId])];
    else if (t.key !== 'photos') out[t.key] = [...new Set([...out[t.key], t.value])];
  }
  out.q = rest
    .split(/\s+/)
    .filter((w) => w && !STOPWORDS.has(w))
    .join(' ');
  return out;
}

/* ───────────────────────── URL ⇄ 查询 ───────────────────────── */

type Params = URLSearchParams | Record<string, string | string[] | undefined>;
const getParam = (p: Params, key: string): string => {
  const v = p instanceof URLSearchParams ? p.get(key) : p[key];
  return (Array.isArray(v) ? v[0] : v) ?? '';
};
const listParam = (p: Params, key: string) => getParam(p, key).split(',').map((s) => s.trim()).filter(Boolean);

/** 从 URL 参数读取查询条件（无效值直接忽略）；q 里能识别的词会并入对应筛选 */
export function parseQuery(p: Params): TemplateQuery {
  const ids = (list: { id: string }[]) => new Set(list.map((x) => x.id));
  const cats = ids(taxonomy.categories);
  const styles = ids(taxonomy.styles);
  const colors = ids(taxonomy.colors);
  const searched = parseSearch(getParam(p, 'q'));
  const merge = <T,>(a: T[], b: T[]) => [...new Set([...a, ...b])];
  const sort = getParam(p, 'sort') as SortKey;
  const page = Number.parseInt(getParam(p, 'page'), 10);
  const view = getParam(p, 'view') as ViewMode;
  return {
    q: searched.q,
    category: merge(listParam(p, 'category').filter((v) => cats.has(v)), searched.category),
    size: merge(listParam(p, 'size').filter((v): v is SizeId => (SIZE_IDS as readonly string[]).includes(v)), searched.size),
    photos: listParam(p, 'photos').map(Number).filter((n) => (PHOTO_COUNTS as readonly number[]).includes(n)),
    style: merge(listParam(p, 'style').filter((v) => styles.has(v)), searched.style),
    color: merge(listParam(p, 'color').filter((v) => colors.has(v)), searched.color),
    sort: SORTS.includes(sort) ? sort : 'recommended',
    page: Number.isFinite(page) && page > 1 ? Math.min(page, 50) : 1,
    view: VIEWS.includes(view) ? view : 'grid',
  };
}

/** 查询条件 → URL 参数（默认值不写进 URL，保持地址简短） */
export function toSearchParams(q: TemplateQuery): URLSearchParams {
  const sp = new URLSearchParams();
  for (const k of LIST_KEYS) if (q[k].length) sp.set(k, q[k].join(','));
  if (q.q) sp.set('q', q.q);
  if (q.sort !== 'recommended') sp.set('sort', q.sort);
  if (q.page > 1) sp.set('page', String(q.page));
  if (q.view !== 'grid') sp.set('view', q.view);
  return sp;
}

/** 列表页地址（不含语言前缀，交给 next-intl 的 Link/router 补上） */
export function templatesHref(q: Partial<TemplateQuery> = {}): string {
  const s = toSearchParams({ ...EMPTY_QUERY, ...q }).toString();
  return s ? `/templates?${s}` : '/templates';
}

/** 切换某个多选筛选值（改筛选时回到第 1 页） */
export function toggleValue<K extends ListKey>(q: TemplateQuery, key: K, value: TemplateQuery[K][number]): TemplateQuery {
  const list = q[key] as (string | number)[];
  const next = list.includes(value) ? list.filter((v) => v !== value) : [...list, value];
  return { ...q, [key]: next, page: 1 };
}

export const activeFilterCount = (q: TemplateQuery) => LIST_KEYS.reduce((n, k) => n + q[k].length, 0) + (q.q ? 1 : 0);

/* ───────────────────────── 筛选 / 分面 / 排序 ───────────────────────── */

function matches(t: TemplateSummary, q: TemplateQuery): boolean {
  if (q.category.length && !q.category.includes(t.category)) return false;
  if (q.style.length && !t.styleTags.some((s) => q.style.includes(s))) return false;
  if (q.color.length && !t.colors.some((c) => q.color.includes(c))) return false;
  if ((q.size.length || q.photos.length) && !t.formats.some((f) => (!q.size.length || q.size.includes(f.size)) && (!q.photos.length || q.photos.includes(f.photos)))) {
    return false;
  }
  if (q.q) {
    const hay = [t.slug, ...Object.values(t.name)].join(' ').toLowerCase();
    if (!q.q.split(/\s+/).every((w) => hay.includes(w))) return false;
  }
  return true;
}

/** 稳定的伪随机数（同一个 slug 每次结果相同），用来把不同来源的模板打散 */
function hash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** 按系列轮流出场：每套设计先出排在最前的一个，所有系列都出过一轮后再出各自的第二个…… */
function bySeriesRounds(list: TemplateSummary[]): TemplateSummary[] {
  const seen = new Map<string, number>();
  return list
    .map((t, i) => {
      const round = seen.get(t.series) ?? 0;
      seen.set(t.series, round + 1);
      return { t, i, round };
    })
    .sort((a, b) => a.round - b.round || a.i - b.i)
    .map((x) => x.t);
}

/**
 * 推荐排序（静态网站没有下载统计）：
 * 先用稳定的伪随机顺序把各种风格、场景打散，再按系列轮流出场——
 * 同一套设计的竖版、横版、欢迎屏不会挤在一起，每次打开顺序都一样（页面可以静态生成）。
 */
function recommend(list: TemplateSummary[]): TemplateSummary[] {
  return bySeriesRounds([...list].sort((a, b) => hash(a.series) - hash(b.series) || a.slug.localeCompare(b.slug, 'en', { numeric: true })));
}

export function sortTemplates(items: TemplateSummary[], sort: SortKey): TemplateSummary[] {
  const list = [...items];
  if (sort === 'newest') return list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return recommend(list);
}

export type Facets = Record<ListKey, Record<string, number>>;

/**
 * 分面计数：每个筛选项旁边显示“选上它之后有几个结果”。
 * 计算某一组时忽略该组自身的已选值（组内是“或”的关系）。
 */
export function computeFacets(items: TemplateSummary[], q: TemplateQuery): Facets {
  const values: Record<ListKey, (string | number)[]> = {
    category: taxonomy.categories.map((c) => c.id),
    size: [...SIZE_IDS],
    photos: [...PHOTO_COUNTS],
    style: taxonomy.styles.map((s) => s.id),
    color: taxonomy.colors.map((c) => c.id),
  };
  const facets = {} as Facets;
  for (const key of LIST_KEYS) {
    const base = items.filter((t) => matches(t, { ...q, [key]: [] }));
    facets[key] = Object.fromEntries(values[key].map((v) => [String(v), base.filter((t) => matches(t, { ...q, [key]: [v] })).length]));
  }
  return facets;
}

/** 执行查询：返回排好序的当前页（含之前已加载的页）、总数和分面计数 */
export function runQuery(all: TemplateSummary[], q: TemplateQuery) {
  const matched = sortTemplates(all.filter((t) => matches(t, q)), q.sort);
  return {
    items: matched.slice(0, q.page * PAGE_SIZE),
    total: matched.length,
    facets: computeFacets(all, q),
  };
}
