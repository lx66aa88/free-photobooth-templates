/**
 * 示例模板生成工具箱：类型、随机数、SVG 辅助函数、字体预设。
 * 所有图形都由代码绘制（原创），不引用任何外部图片。
 */
import { createHash } from 'node:crypto';
import type { FontSpec, I18nText, LogoSlot, PhotoSlot, TextBox } from '../../src/lib/types/template';

/* ───────── 类型 ───────── */

export interface Palette {
  id: string;
  /** 系列名（三语），模板名 = 系列名 · 场景 */
  name: I18nText;
  /** 色系 id（对应 data/taxonomy.json 的 colors） */
  colors: string[];
  bg: string;
  bg2: string;
  accent: string;
  text: string;
  muted: string;
  /** 照片边框色 */
  frame: string;
}

export interface DesignCtx {
  size: '2x6' | '4x6';
  /** 成品宽高（不含出血） */
  w: number;
  h: number;
  bleed: number;
  safe: number;
  scene: string;
  p: Palette;
  rand: () => number;
}

export type PhotoDraft = Omit<PhotoSlot, 'id'>;
export type TextDraft = Omit<TextBox, 'id'>;
export type LogoDraft = Omit<LogoSlot, 'id'>;

export interface DesignOut {
  /** 背景 SVG（铺满含出血的整张画布） */
  background: string;
  /** 可选前景层 SVG（盖在照片之上，如胶带） */
  overlay?: string;
  photos: PhotoDraft[];
  texts: TextDraft[];
  logos: LogoDraft[];
}

export interface StyleDef {
  id: string;
  /** 每个风格做 2 个场景 */
  scenes: [string, string];
  /** 每个风格 2 套配色 */
  palettes: [Palette, Palette];
  design(ctx: DesignCtx): DesignOut;
}

/* ───────── 随机数 & ID ───────── */

/** 可复现的伪随机数（同一个种子每次生成结果相同） */
export function seeded(seedText: string): () => number {
  let a = createHash('md5').update(seedText).digest().readUInt32LE(0);
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** 由 slug 确定性生成 UUID（v5 格式），重复生成时 id 不变 */
export function uuidFromSlug(slug: string): string {
  const h = createHash('sha1').update(`photobooth-templates:${slug}`).digest();
  h[6] = (h[6] & 0x0f) | 0x50;
  h[8] = (h[8] & 0x3f) | 0x80;
  const x = h.subarray(0, 16).toString('hex');
  return `${x.slice(0, 8)}-${x.slice(8, 12)}-${x.slice(12, 16)}-${x.slice(16, 20)}-${x.slice(20, 32)}`;
}

/* ───────── SVG 辅助 ───────── */

/** 数字保留 1 位小数，减小 SVG 体积 */
export const n = (v: number) => Math.round(v * 10) / 10;

/**
 * SVG 文档：viewBox 从 (-出血, -出血) 开始，
 * 这样画图时直接用“成品坐标”，与模板数据的坐标系完全一致。
 */
export function svgDoc(ctx: DesignCtx, body: string, defs = ''): string {
  const W = ctx.w + ctx.bleed * 2;
  const H = ctx.h + ctx.bleed * 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="${-ctx.bleed} ${-ctx.bleed} ${W} ${H}">${defs ? `<defs>${defs}</defs>` : ''}${body}</svg>`;
}

/** 铺满含出血区域的矩形 */
export const fullRect = (ctx: DesignCtx, fill: string, extra = '') =>
  `<rect x="${-ctx.bleed}" y="${-ctx.bleed}" width="${ctx.w + ctx.bleed * 2}" height="${ctx.h + ctx.bleed * 2}" fill="${fill}" ${extra}/>`;

/** 纸张颗粒质感（feTurbulence 噪点），opacity 控制强度 */
export const grainFilter = (id: string, opacity: number) =>
  `<filter id="${id}" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" stitchTiles="stitch"/><feColorMatrix type="saturate" values="0"/><feComponentTransfer><feFuncA type="table" tableValues="0 ${opacity}"/></feComponentTransfer></filter>`;

/** 照片下方的柔和投影（画在背景里，位置与照片位一致） */
export function photoShadow(s: PhotoDraft, pad: number, filterId: string): string {
  const cx = s.x + s.w / 2;
  const cy = s.y + s.h / 2;
  return `<rect x="${n(s.x - pad)}" y="${n(s.y - pad + 10)}" width="${n(s.w + pad * 2)}" height="${n(s.h + pad * 2)}" fill="#000" opacity="0.22" filter="url(#${filterId})" transform="rotate(${s.rotation} ${n(cx)} ${n(cy)})"/>`;
}

export const blurFilter = (id: string, std: number) =>
  `<filter id="${id}" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="${std}"/></filter>`;

/* ───────── 文字 & 字体预设 ───────── */

/** 字体预设：拉丁主字体 + 中/韩回退（渲染时会按文字内容自动调整回退顺序） */
export const F = {
  serif: (weight = 600): FontSpec => ({ family: 'Cormorant Garamond', fallbacks: ['Noto Serif SC', 'Noto Serif KR'], weight }),
  display: (weight = 700): FontSpec => ({ family: 'Playfair Display', fallbacks: ['Noto Serif SC', 'Noto Serif KR'], weight }),
  script: (): FontSpec => ({ family: 'Great Vibes', fallbacks: ['Ma Shan Zheng', 'Gowun Batang'], weight: 400 }),
  sans: (weight = 300): FontSpec => ({ family: 'Montserrat', fallbacks: ['Noto Sans SC', 'Noto Sans KR'], weight }),
  mono: (weight = 400): FontSpec => ({ family: 'Courier Prime', fallbacks: ['Noto Sans SC', 'Noto Sans KR'], weight }),
  hand: (): FontSpec => ({ family: 'Caveat', fallbacks: ['Nanum Pen Script', 'Ma Shan Zheng'], weight: 600 }),
  kserif: (weight = 400): FontSpec => ({ family: 'Gowun Batang', fallbacks: ['Noto Serif SC'], weight }),
  cn: (weight = 600): FontSpec => ({ family: 'Noto Serif SC', fallbacks: ['Noto Serif KR'], weight }),
  brush: (): FontSpec => ({ family: 'Ma Shan Zheng', fallbacks: ['Noto Serif KR'], weight: 400 }),
};

/** 文字框（默认居中、开启 autoFit、最小字号为设计字号的 55%） */
export function tx(o: Omit<TextDraft, 'rotation' | 'align' | 'autoFit' | 'minSize'> & Partial<Pick<TextDraft, 'rotation' | 'align' | 'autoFit' | 'minSize'>>): TextDraft {
  return { rotation: 0, align: 'center', autoFit: true, minSize: Math.round(o.size * 0.55), ...o };
}

/** 照片位 */
export const photo = (x: number, y: number, w: number, h: number, rotation = 0, frame?: PhotoDraft['frame']): PhotoDraft => ({
  x, y, w, h, rotation, ...(frame ? { frame } : {}),
});

/** 各场景的主文字 / 副文字用哪些变量 */
export function sceneCopy(scene: string): { main: string; line: string } {
  switch (scene) {
    case 'wedding':
      return { main: '{{groom}} & {{bride}}', line: '{{message}}' };
    case 'corporate':
      return { main: '{{title}}', line: '{{message}}' };
    case 'holiday':
      return { main: '{{message}}', line: '{{title}}' };
    default: // birthday / first-birthday / graduation
      return { main: '{{name}}', line: '{{message}}' };
  }
}
