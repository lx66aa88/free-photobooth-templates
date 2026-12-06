/**
 * 模板核心类型 —— 全站（列表、详情、编辑器、批量、导出、后台）共用。
 *
 * 约定：
 * - 所有长度单位都是像素（px），以 canvas.dpi 为准（打印版式为 300dpi）。
 * - 坐标原点 = 成品裁切线的左上角；出血区在裁切线之外，坐标可为负数。
 * - 图层顺序固定：背景 → 照片 → 前景层(overlay) → Logo → 文字。
 * - 字段命名与未来 PostgreSQL 表结构一一对应（见 supabase/migrations/0001_init.sql）。
 */

export const LOCALES = ['zh', 'ko', 'en'] as const;
export type Locale = (typeof LOCALES)[number];

/** 三语文本 */
export type I18nText = Record<Locale, string>;

/** 版式尺寸 ID；具体像素/出血/安全区见 src/lib/sizes.ts（唯一来源） */
export const SIZE_IDS = ['2x6', '4x6', '6x4', '5x5', 'welcome'] as const;
export type SizeId = (typeof SIZE_IDS)[number];

/** 场景/风格/颜色 ID 由 data/taxonomy.json 定义，新增分类不需要改代码 */
export type CategoryId = string;
export type StyleId = string;
export type ColorId = string;

export type TemplateStatus = 'draft' | 'review' | 'published';

export interface Template {
  /** UUID：由 slug 确定性生成，重复运行生成脚本时 id 不变，迁库时直接沿用 */
  id: string;
  /** URL 用的唯一标识，如 korean-wedding-blush */
  slug: string;
  name: I18nText;
  category: CategoryId;
  styleTags: StyleId[];
  /** 色系（用于"按颜色浏览"），按占比从高到低 */
  colors: ColorId[];
  /** 指向 data/licenses.json，详情页据此展示通俗的授权说明 */
  licenseId: string;
  /** 设计每改动一次 +1 */
  version: number;
  author: string;
  status: TemplateStatus;
  /** ISO 8601 */
  createdAt: string;
  updatedAt: string;
  /**
   * 系列：同一套设计拆成的几个模板（例如同一个 PSD 文件夹里的竖版、横版、欢迎屏）共用一个系列名。
   * 详情页据此展示“同系列其他版式”，推荐排序据此避免同一套设计扎堆。没有则视为自成一个系列。
   */
  series?: string;
  /** 同一设计的不同尺寸，至少 1 个 */
  layouts: Layout[];
  /** 从 PSD 批量导入的模板才有：来源文件、需要人工检查的问题、是否仅限自用 */
  importInfo?: ImportInfo;
}

export interface ImportInfo {
  /** 源文件（相对导入目录的路径） */
  source: string;
  /** 源文件在本机的完整路径（重新合成背景时读取） */
  sourcePath: string;
  /** PSD 图层列表（审核时可勾选隐藏含客户信息的图层，再重新合成背景） */
  layers: { path: string; name: string; depth: number; kind: 'image' | 'group' | 'text' | 'photo'; thumb: string | null; hiddenInPsd: boolean }[];
  /** 审核时手动隐藏的图层路径 */
  hiddenLayers: string[];
  /** 导入时发现、需要在后台检查的问题（中文说明） */
  flags: string[];
  /** true = 涉及第三方角色 / 机构标识，只能自用，不能上架 */
  restricted: boolean;
  importedAt: string;
}

export interface CanvasSpec {
  /** 成品（裁切后）宽度 px */
  width: number;
  /** 成品（裁切后）高度 px */
  height: number;
  /** 打印版式 300；欢迎屏是屏幕显示用，记 72 */
  dpi: number;
  /** 出血 px，四边相同 */
  bleed: number;
  /** 安全区：从裁切线向内缩进的 px，文字和 Logo 必须在安全区内 */
  safeArea: number;
}

export type Background =
  | { type: 'color'; color: string }
  /** src 为站内路径（/templates/...），图片须铺满含出血的整个画布 */
  | { type: 'image'; src: string };

/** 所有可放置元素的通用"框"：x/y 为框左上角，rotation 为绕框中心旋转的角度（度） */
export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
  rotation: number;
}

export interface PhotoFrame {
  /** 边框颜色 */
  color: string;
  /** 边框宽度 px（向框外扩展，不遮挡照片） */
  width: number;
  /** 圆角 px */
  radius: number;
}

export interface PhotoSlot extends Box {
  id: string;
  frame?: PhotoFrame;
}

export interface LogoSlot extends Box {
  id: string;
  /** Logo 按比例完整放入框内 */
  fit: 'contain';
}

export const TEXT_ROLES = ['names', 'date', 'venue', 'message', 'studio', 'title', 'deco', 'custom'] as const;
/** 文字角色：deco 为纯装饰文字（如"囍"），custom 为用户在编辑器里新增的文字 */
export type TextRole = (typeof TEXT_ROLES)[number];

export interface FontSpec {
  /** 主字体（必须在 data/fonts.json 白名单内） */
  family: string;
  /** 回退字体：主字体缺字时依次使用，用于中韩英混排 */
  fallbacks: string[];
  weight: number;
  italic?: boolean;
}

/** 文字框：w 即需求中的 maxWidth；文字在框内水平按 align 对齐、垂直居中 */
export interface TextBox extends Box {
  id: string;
  role: TextRole;
  /** 可含变量，如 "{{groom}} & {{bride}}"、"{{date|dot}}" */
  text: string;
  font: FontSpec;
  /** 期望字号 px */
  size: number;
  /** autoFit 缩小时的最小字号 px */
  minSize: number;
  color: string;
  align: 'left' | 'center' | 'right';
  /** 字间距，单位为 1/1000 em（与 Fabric 的 charSpacing 一致） */
  letterSpacing?: number;
  /** 行高倍数，默认 1.2 */
  lineHeight?: number;
  /** 最多行数，默认 1 */
  maxLines?: number;
  /** 拉丁字母转大写 */
  uppercase?: boolean;
  /** 名字过长时自动缩小字号 */
  autoFit: boolean;
}

export interface LayoutAssets {
  /** 列表卡片缩略图：照片位为占位块，文字为英文示例 */
  thumbnail: string;
  /** 悬停效果图：已填入示例名字和示例照片，按语言区分 */
  sample: Record<Locale, string>;
  /** 详情页大图（在 Fabric 加载完成前先显示），按语言区分 */
  preview: Record<Locale, string>;
}

export interface Layout {
  /** 全局唯一，如 korean-wedding-blush-2x6 */
  id: string;
  size: SizeId;
  canvas: CanvasSpec;
  background: Background;
  /** 可选前景层：盖在照片上方的透明图（如胶带、相框） */
  overlay?: { src: string };
  photoSlots: PhotoSlot[];
  texts: TextBox[];
  logos: LogoSlot[];
  assets: LayoutAssets;
}

/* ───────────────────────── 变量 ───────────────────────── */

export const VARIABLE_KEYS = ['groom', 'bride', 'name', 'title', 'date', 'venue', 'message', 'studio', 'logo'] as const;
/** 模板文字中可用的变量；模板实际用到哪些，由文字内容自动推导（见 src/lib/render/variables.ts） */
export type VariableKey = (typeof VARIABLE_KEYS)[number];
/** 用户填写的值：日期用 YYYY-MM-DD；logo 为图片 URL */
export type VariableValues = Partial<Record<VariableKey, string>>;

/* ───────────────────────── 字典（data/*.json） ───────────────────────── */

export interface TaxonomyEntry {
  id: string;
  label: I18nText;
  /** 搜索同义词（三语混合） */
  aliases: string[];
}
export interface ColorEntry extends TaxonomyEntry {
  /** 色块按钮显示用 */
  hex: string;
}
export interface Taxonomy {
  categories: TaxonomyEntry[];
  styles: TaxonomyEntry[];
  colors: ColorEntry[];
}

export type FontScript = 'latin' | 'han' | 'hangul';
export interface FontDef {
  family: string;
  /** 自托管来源（npm 包名） */
  package: string;
  /** 只允许可商用授权 */
  license: 'OFL-1.1';
  category: string;
  scripts: FontScript[];
  weights: number[];
}

export interface VariableDef {
  key: VariableKey;
  type: 'text' | 'date' | 'image';
  maxLength: number;
  label: I18nText;
}

export interface LicenseDef {
  id: string;
  name: I18nText;
  summary: I18nText;
  can: I18nText[];
  cannot: I18nText[];
  attributionRequired: boolean;
}

/* ───────────────────────── 列表用摘要 ───────────────────────── */

/** 列表页只传摘要（不含坐标等几何数据），减小页面体积 */
export interface TemplateSummary {
  id: string;
  slug: string;
  name: I18nText;
  category: CategoryId;
  styleTags: StyleId[];
  colors: ColorId[];
  createdAt: string;
  /** 系列名（没有设置时等于 slug） */
  series: string;
  /** 卡片上的尺寸小标签 */
  sizes: SizeId[];
  /** 各版式的照片格数（用于“照片格数”筛选） */
  photoCounts: number[];
  /**
   * 每个版式的尺寸 + 格数 + 图片。筛选“尺寸 + 格数”时按同一个版式判断
   * （例如选了 2×6 和 1 张，必须有一个 2×6 版式恰好是 1 张，而不是两个条件分别由不同版式满足）。
   */
  formats: TemplateFormat[];
  /** 封面：优先用 4×6 竖版（在网格里比例最合适） */
  cover: TemplateFormat;
}

export interface TemplateFormat {
  layoutId: string;
  size: SizeId;
  photos: number;
  /** 成品宽/高，用于图片加载前预留占位，避免布局跳动 */
  aspect: number;
  thumbnail: string;
  sample: Record<Locale, string>;
  preview: Record<Locale, string>;
}
