/**
 * PSD 导入核心（导入脚本和管理后台共用）：合成背景、识别照片位和文字、图层列表、分类。
 * 只在服务端 / Node 脚本里使用。源 PSD 只读取，不会被修改。
 */
import { createHash } from 'node:crypto';
import { createCanvas, ImageData, type Canvas, type SKRSContext2D } from '@napi-rs/canvas';
import { initializeCanvas, type Layer, type Psd } from 'ag-psd';
import { taxonomy } from '../dictionaries';
import { canvasFor, fullBleedSize } from '../sizes';
import type { FontSpec, PhotoSlot, SizeId, TextBox } from '../types/template';

let canvasReady = false;
/** ag-psd 在 Node 里需要指定画布实现（只需初始化一次） */
export function initPsdCanvas() {
  if (canvasReady) return;
  initializeCanvas(
    (w, h) => createCanvas(w, h) as unknown as HTMLCanvasElement,
    (w, h) => new ImageData(w, h) as unknown as globalThis.ImageData,
  );
  canvasReady = true;
}

/** 涉及第三方角色 / 机构标识：只导入，不能上架 */
export const RESTRICTED = /哆啦|kitty|海绵宝宝|米奇|马里奥|皮卡丘|疯狂动物城|蜡笔小新|汤姆猫|玲娜贝儿|泡泡玛特|蛋仔|小刘鸭|星星人|布布|线条小狗|北京邮电/i;
/** 照片占位图层的名字 */
const PHOTO_NAME = /矩形|rectangle|照片|photo|相片|图片框|放照片|placeholder/i;

type Ctx = SKRSContext2D;
export const newCanvas = (w: number, h: number) => createCanvas(Math.max(1, Math.round(w)), Math.max(1, Math.round(h)));

/* ───────────────────────── 尺寸 ───────────────────────── */

export function sizeFor(w: number, h: number): SizeId | null {
  const r = w / h;
  const near = (x: number) => Math.abs(r - x) / x < 0.03;
  if (near(2 / 3)) return '4x6';
  if (near(3 / 2)) return '6x4';
  if (near(1 / 3)) return '2x6';
  if (near(16 / 9)) return 'welcome';
  if (near(1)) return '5x5';
  return null;
}

/* ───────────────────────── 合成背景 ───────────────────────── */

const BLEND: Record<string, GlobalCompositeOperation> = {
  normal: 'source-over', 'pass through': 'source-over', dissolve: 'source-over',
  multiply: 'multiply', screen: 'screen', overlay: 'overlay', darken: 'darken', lighten: 'lighten',
  'color dodge': 'color-dodge', 'color burn': 'color-burn', 'hard light': 'hard-light', 'soft light': 'soft-light',
  difference: 'difference', exclusion: 'exclusion', hue: 'hue', saturation: 'saturation', color: 'color', luminosity: 'luminosity',
  // 画布不支持的模式用最接近的代替
  'linear burn': 'multiply', 'darker color': 'darken', 'linear dodge': 'lighter', 'lighter color': 'lighten',
  'vivid light': 'overlay', 'linear light': 'overlay', 'pin light': 'overlay', 'hard mix': 'overlay', subtract: 'difference', divide: 'screen',
};

export interface Ctx2 {
  W: number;
  H: number;
  flags: Set<string>;
  slots: Layer[];
  /** 审核时手动隐藏的图层路径（如 "3"、"5.2"） */
  hidden: Set<string>;
}

const isText = (l: Layer) => !!l.text;
export const area = (l: Layer) => Math.max(0, (l.right ?? 0) - (l.left ?? 0)) * Math.max(0, (l.bottom ?? 0) - (l.top ?? 0));

/** 判断一个图层是不是照片占位框：名字像照片/矩形，面积在画布的 2%–85% 之间 */
function isPhotoSlot(l: Layer, c: Ctx2, hasClipped: boolean): boolean {
  if (!PHOTO_NAME.test(l.name ?? '') || l.children) return false;
  const ratio = area(l) / (c.W * c.H);
  if (ratio < 0.02 || ratio > 0.85) return false;
  // “矩形”名字很常见，只有下面剪切了示例照片、或名字直接是照片时才认作照片位
  return hasClipped || /照片|photo|相片|图片框|放照片|placeholder/i.test(l.name ?? '') || /矩形|rectangle/i.test(l.name ?? '');
}

/** 把图层画到整张画布大小的临时画布上（含图层蒙版） */
function layerToFull(l: Layer, c: Ctx2): Canvas | null {
  if (!l.canvas) return null;
  const out = newCanvas(c.W, c.H);
  const ctx = out.getContext('2d');
  ctx.drawImage(l.canvas as unknown as Canvas, l.left ?? 0, l.top ?? 0);
  const m = l.mask;
  if (m && !m.disabled && m.canvas) {
    // 蒙版是灰度图：灰度值 → 透明度
    const mask = newCanvas(c.W, c.H);
    const mctx = mask.getContext('2d');
    const fill = m.defaultColor ?? 0;
    mctx.fillStyle = `rgba(0,0,0,${fill / 255})`;
    mctx.fillRect(0, 0, c.W, c.H);
    const mc = m.canvas as unknown as Canvas;
    const gray = mc.getContext('2d').getImageData(0, 0, mc.width, mc.height);
    for (let i = 0; i < gray.data.length; i += 4) {
      gray.data[i + 3] = gray.data[i];
      gray.data[i] = gray.data[i + 1] = gray.data[i + 2] = 0;
    }
    const alpha = newCanvas(mc.width, mc.height);
    alpha.getContext('2d').putImageData(gray as unknown as ImageData, 0, 0);
    mctx.clearRect(m.left ?? 0, m.top ?? 0, mc.width, mc.height);
    mctx.drawImage(alpha, m.left ?? 0, m.top ?? 0);
    ctx.globalCompositeOperation = 'destination-in';
    ctx.drawImage(mask, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
  }
  return out;
}

function drawWith(ctx: Ctx, src: Canvas, l: Layer, c: Ctx2) {
  const mode = BLEND[l.blendMode ?? 'normal'];
  if (!mode) c.flags.add(`混合模式“${l.blendMode}”不支持，已按正常模式合成`);
  ctx.save();
  ctx.globalAlpha = l.opacity ?? 1;
  ctx.globalCompositeOperation = mode ?? 'source-over';
  ctx.drawImage(src, 0, 0);
  ctx.restore();
}

/** 按从下到上的顺序合成图层（ag-psd 的 children 第 0 个是最底层） */
export function renderLayers(layers: Layer[], ctx: Ctx, c: Ctx2, prefix = '') {
  let i = 0;
  while (i < layers.length) {
    const baseIndex = i;
    const base = layers[i];
    const clipped: Layer[] = [];
    let j = i + 1;
    while (j < layers.length && layers[j].clipping) clipped.push(layers[j++]);
    i = j;
    const path = `${prefix}${baseIndex}`;

    if (base.hidden || isText(base) || c.hidden.has(path)) continue;
    if (isPhotoSlot(base, c, clipped.length > 0)) {
      // 照片位：占位框和剪切在上面的示例照片都不画，留出透明区域
      c.slots.push(base);
      continue;
    }
    if (base.effects && Object.keys(base.effects).some((k) => k !== 'disabled' && k !== 'scale')) {
      c.flags.add('部分图层使用了图层效果（阴影、描边等），导入时未还原，请对照原稿检查');
    }
    if (base.children) {
      const tmp = newCanvas(c.W, c.H);
      renderLayers(base.children, tmp.getContext('2d'), c, `${path}.`);
      drawWith(ctx, tmp, base, c);
      continue;
    }
    const full = layerToFull(base, c);
    if (!full) continue;
    const visible = clipped.filter((x, k) => !x.hidden && !isText(x) && !c.hidden.has(`${prefix}${baseIndex + 1 + k}`));
    if (visible.length) {
      // 剪切蒙版：上面的图层只在底图有内容的地方显示
      const fctx = full.getContext('2d');
      for (const cl of visible) {
        const cc = layerToFull(cl, c);
        if (!cc) continue;
        const cctx = cc.getContext('2d');
        cctx.globalCompositeOperation = 'destination-in';
        cctx.drawImage(full, 0, 0);
        fctx.save();
        fctx.globalCompositeOperation = BLEND[cl.blendMode ?? 'normal'] ?? 'source-over';
        fctx.globalAlpha = cl.opacity ?? 1;
        fctx.drawImage(cc, 0, 0);
        fctx.restore();
      }
    }
    drawWith(ctx, full, base, c);
  }
}

/** 缩放到网站规格，四边按边缘像素延伸补出血 */
export function toBackground(src: Canvas, size: SizeId): Canvas {
  const spec = canvasFor(size);
  const { width: W, height: H } = fullBleedSize(spec);
  const b = spec.bleed;
  const out = newCanvas(W, H);
  const ctx = out.getContext('2d');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  const sw = src.width;
  const sh = src.height;
  ctx.drawImage(src, 0, 0, sw, sh, b, b, spec.width, spec.height);
  if (b > 0) {
    ctx.drawImage(src, 0, 0, 1, sh, 0, b, b, spec.height);
    ctx.drawImage(src, sw - 1, 0, 1, sh, W - b, b, b, spec.height);
    ctx.drawImage(src, 0, 0, sw, 1, b, 0, spec.width, b);
    ctx.drawImage(src, 0, sh - 1, sw, 1, b, H - b, spec.width, b);
    ctx.drawImage(src, 0, 0, 1, 1, 0, 0, b, b);
    ctx.drawImage(src, sw - 1, 0, 1, 1, W - b, 0, b, b);
    ctx.drawImage(src, 0, sh - 1, 1, 1, 0, H - b, b, b);
    ctx.drawImage(src, sw - 1, sh - 1, 1, 1, W - b, H - b, b, b);
  }
  return out;
}

/** 没有照片占位图层时：在背景透明区域里找照片位（按 1/8 网格找连通区域） */
export function transparentHoles(src: Canvas): { x: number; y: number; w: number; h: number }[] {
  const g = 8;
  const gw = Math.floor(src.width / g);
  const gh = Math.floor(src.height / g);
  const small = newCanvas(gw, gh);
  small.getContext('2d').drawImage(src, 0, 0, gw, gh);
  const a = small.getContext('2d').getImageData(0, 0, gw, gh).data;
  const empty = (x: number, y: number) => a[(y * gw + x) * 4 + 3] < 16;
  const seen = new Uint8Array(gw * gh);
  const out: { x: number; y: number; w: number; h: number }[] = [];
  for (let y = 0; y < gh; y++) {
    for (let x = 0; x < gw; x++) {
      if (seen[y * gw + x] || !empty(x, y)) continue;
      let minX = x, maxX = x, minY = y, maxY = y, n = 0;
      const stack = [[x, y]];
      seen[y * gw + x] = 1;
      while (stack.length) {
        const [px, py] = stack.pop()!;
        n++;
        minX = Math.min(minX, px); maxX = Math.max(maxX, px); minY = Math.min(minY, py); maxY = Math.max(maxY, py);
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx = px + dx, ny = py + dy;
          if (nx < 0 || ny < 0 || nx >= gw || ny >= gh || seen[ny * gw + nx] || !empty(nx, ny)) continue;
          seen[ny * gw + nx] = 1;
          stack.push([nx, ny]);
        }
      }
      if (n / (gw * gh) > 0.02 && n / (gw * gh) < 0.9) out.push({ x: minX * g, y: minY * g, w: (maxX - minX + 1) * g, h: (maxY - minY + 1) * g });
    }
  }
  return out.sort((p, q) => p.y - q.y || p.x - q.x);
}

/* ───────────────────────── 文字 ───────────────────────── */

const F = {
  script: (): FontSpec => ({ family: 'Great Vibes', fallbacks: ['Ma Shan Zheng', 'Gowun Batang'], weight: 400 }),
  brush: (): FontSpec => ({ family: 'Ma Shan Zheng', fallbacks: ['Noto Serif KR'], weight: 400 }),
  cute: (): FontSpec => ({ family: 'ZCOOL KuaiLe', fallbacks: ['Nanum Pen Script'], weight: 400 }),
  hand: (): FontSpec => ({ family: 'Caveat', fallbacks: ['Nanum Pen Script', 'ZCOOL KuaiLe'], weight: 600 }),
  serif: (): FontSpec => ({ family: 'Cormorant Garamond', fallbacks: ['Noto Serif SC', 'Noto Serif KR'], weight: 600 }),
  cnSerif: (): FontSpec => ({ family: 'Noto Serif SC', fallbacks: ['Noto Serif KR'], weight: 600 }),
  sans: (): FontSpec => ({ family: 'Montserrat', fallbacks: ['Noto Sans SC', 'Noto Sans KR'], weight: 500 }),
  cnSans: (): FontSpec => ({ family: 'Noto Sans SC', fallbacks: ['Noto Sans KR'], weight: 500 }),
};

/** 原字体 → 白名单里风格最接近的字体 */
export function mapFont(fontName: string, text: string): FontSpec {
  const n = fontName.toLowerCase();
  const han = /[㐀-鿿]/.test(text);
  if (/script|signature|vibes|italianno|snell|zapfino|calligraph|amsterdam|angelface|acterum|libertinage|bellarosa|heather|calista|burgues|parisienne|allura|sacramento|dalmatins|janeaust|october|young|lucida/.test(n)) return F.script();
  if (/行书|行楷|xingkai|楷|kai|篆|草|cao|毛笔|书法|舒体|shuti|yunyou|云游|fengyun|蔡云汉|铁山|liquan/.test(n)) return F.brush();
  if (/comic|少女|娃娃|qingcong|nangua|南瓜|duduti|骚包|saobao|可爱|cute|圆|round|xuke/.test(n)) return han ? F.cute() : F.hand();
  if (/marker|felt|hand|pen|手写/.test(n)) return han ? F.cute() : F.hand();
  if (/song|宋|serif|mincho|明朝|gungsuh|batang|fangsong|仿宋|times|garamond|didot|bodoni|playfair|georgia/.test(n)) return han ? F.cnSerif() : F.serif();
  if (/hei|黑|sans|pingfang|苹方|gothic|helvetica|arial|montserrat|futura|avenir|hiragino/.test(n)) return han ? F.cnSans() : F.sans();
  return han ? F.cnSerif() : F.serif();
}

const MONTHS = 'jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec';
const DATE_NUM = /(\d{4})\s*[.\-/年·]\s*(\d{1,2})\s*[.\-/月·]\s*(\d{1,2})\s*日?|\b\d{1,2}[./]\d{1,2}[./]\d{4}\b/;
const DATE_EN = new RegExp(`\\b(?:${MONTHS})[a-z]*\\.?[,\\s]*\\d{1,2}(?:st|nd|rd|th)?[,.\\s]+\\d{4}|\\b\\d{1,2}(?:st|nd|rd|th)?\\s+(?:${MONTHS})[a-z]*[,.\\s]+\\d{4}`, 'i');
const COMMON_EN = new Set('welcome wedding love happy birthday party our the day forever together thank thanks you and baby year anniversary mr mrs bride groom save date celebrate family sweet best wishes marry married just congrats congratulations cheers photo booth memories moment first one kid kids graduation class christmas merry new holiday time life we are is to of with my me ever after lovely good luck dear little big hello hi wish yours mine always heart sweetheart home party lets let s it a an in on at for this that wonderful beautiful'.split(' '));
const COMMON_ZH = /囍|喜|婚|礼|生日|快乐|周岁|欢迎|宴|爱|幸福|甜|家|宝贝|毕业|寿|福|年|节|谢|光临|永|恒|美|好|日|月|天|新|春|祝|贺|快|乐|心|情|缘|合|吉|祥|安|康|满/;

type Mapped = { text: string; role: TextBox['role'] };

/** 识别文字内容：日期、新人名字、单个名字；其余保留原文 */
export function mapText(raw: string, category: string): Mapped {
  let text = raw;
  if (DATE_EN.test(text)) return { text: text.replace(DATE_EN, '{{date|long}}'), role: 'date' };
  if (DATE_NUM.test(text)) return { text: text.replace(DATE_NUM, '{{date|dot}}'), role: 'date' };

  const sep = /\s*(?:&|＆|\+|♥|❤|和|与|and)\s*|\n+/i;
  const parts = text.split(sep).map((s) => s.trim()).filter(Boolean);
  const isLatinName = (s: string) => /^[A-Z][a-zA-Z'\-]{1,20}(?:\s[A-Z][a-zA-Z'\-]{1,20})?$/.test(s) && !s.toLowerCase().split(/\s+/).some((w) => COMMON_EN.has(w));
  const isZhName = (s: string) => /^[一-鿿]{2,4}$/.test(s) && !COMMON_ZH.test(s);
  const isName = (s: string) => isLatinName(s) || isZhName(s);

  if (parts.length === 2 && parts.every(isName)) {
    const joiner = /\n/.test(text) && !/[&＆+♥❤和与]|\band\b/i.test(text) ? '\n' : ' & ';
    text = `{{groom}}${joiner}{{bride}}`;
    return { text, role: 'names' };
  }
  // 拼音名字常见写法：“Ganhanbin Zhushiyi”（两个词、没有连接符）
  const words = text.trim().split(/\s+/);
  if (words.length === 2 && words.every((w) => isLatinName(w)) && category === 'wedding') return { text: '{{groom}} & {{bride}}', role: 'names' };
  if (parts.length === 1 && isName(parts[0])) return { text: category === 'wedding' ? '{{groom}} & {{bride}}' : '{{name}}', role: 'names' };
  return { text: raw, role: 'custom' };
}

const hex = (c?: { r?: number; g?: number; b?: number }) =>
  c ? `#${[c.r, c.g, c.b].map((v) => Math.round(Math.max(0, Math.min(255, v ?? 0))).toString(16).padStart(2, '0')).join('').toUpperCase()}` : '#333333';

export function textBoxFrom(l: Layer, s: number, size: SizeId, category: string, idx: number, flags: Set<string>): TextBox | null {
  const t = l.text!;
  const raw = (t.text ?? '').replace(/\r/g, '\n').replace(/\u0003/g, '\n').trim();
  if (!raw) return null;
  const spec = canvasFor(size);
  const style = t.style ?? {};
  const tr = t.transform ?? [1, 0, 0, 1, 0, 0];
  const scale = Math.hypot(tr[2] ?? 0, tr[3] ?? 1) || 1;
  const rotation = Math.round((Math.atan2(tr[1] ?? 0, tr[0] ?? 1) * 180) / Math.PI * 10) / 10;
  const pb = pixelBounds(l);
  const L0 = pb?.left ?? l.left ?? 0, T0 = pb?.top ?? l.top ?? 0, R0 = pb?.right ?? l.right ?? 0, B0 = pb?.bottom ?? l.bottom ?? 0;
  const bw = (R0 - L0) * s;
  const bh = (B0 - T0) * s;
  if (bw < 4 || bh < 4) return null;
  const lines = raw.split('\n').length;
  let fontSize = (style.fontSize ?? 0) * scale * s;
  if (!fontSize || fontSize > bh * 1.6 || fontSize < 8) fontSize = (bh / lines) * 0.85;

  const mapped = mapText(raw, category);
  if (mapped.role === 'custom' && /[A-Za-z一-鿿]{2,}/.test(raw) && raw.length <= 40) {
    flags.add(`保留了原文字「${raw.replace(/\n/g, ' ').slice(0, 24)}」，请确认不含原客户的姓名等信息`);
  }
  const just = t.paragraphStyle?.justification ?? 'left';
  const align: TextBox['align'] = /center/.test(just) ? 'center' : /right/.test(just) ? 'right' : 'left';
  const editable = mapped.role !== 'custom';

  // 可编辑文字留出更宽的空间（名字可能更长），以原文字的中心为准
  const cx = ((L0 + R0) / 2) * s;
  const cy = ((T0 + B0) / 2) * s;
  const maxW = spec.width - 2 * spec.safeArea;
  let w = editable ? Math.min(maxW, Math.max(bw * 1.3, fontSize * 7)) : Math.min(maxW, bw * 1.08);
  let h = Math.max(bh * 1.15, fontSize * 1.25 * lines);
  let x = align === 'left' ? L0 * s : align === 'right' ? R0 * s - w : cx - w / 2;
  let y = cy - h / 2;
  // 挪进安全区（文字不能被裁掉）
  w = Math.min(w, maxW);
  h = Math.min(h, spec.height - 2 * spec.safeArea);
  x = Math.max(spec.safeArea, Math.min(x, spec.width - spec.safeArea - w));
  y = Math.max(spec.safeArea, Math.min(y, spec.height - spec.safeArea - h));
  const r1 = (v: number) => Math.round(v * 10) / 10;

  return {
    id: `${mapped.role}-${idx}`,
    role: mapped.role,
    text: mapped.text,
    x: r1(x), y: r1(y), w: r1(w), h: r1(h),
    rotation: Math.abs(rotation) < 0.5 ? 0 : Math.max(-180, Math.min(180, rotation)),
    font: mapFont(style.font?.name ?? '', raw),
    size: r1(fontSize),
    minSize: r1(Math.max(8, fontSize * 0.5)),
    color: hex(style.fillColor as { r?: number; g?: number; b?: number } | undefined),
    align,
    autoFit: editable,
    maxLines: editable ? Math.max(lines, mapped.role === 'names' ? 2 : 1) : Math.max(1, Math.min(6, lines)),
    lineHeight: 1.15,
  };
}

/* ───────────────────────── 分类 ───────────────────────── */

export const CAT_RULES: [RegExp, string][] = [
  [/周岁|宝宝|满月|百天|抓周/, 'first-birthday'],
  [/生日|寿宴|寿|birthday/i, 'birthday'],
  [/毕业|学校|校园|北京邮电/, 'graduation'],
  [/圣诞|新年|春节|节日|元旦|中秋/, 'holiday'],
  [/年会|企业|公司|发布会/, 'corporate'],
  [/婚|喜|囍|爱心|玫瑰|天使|wedding/i, 'wedding'],
];
export const STYLE_RULES: [RegExp, string][] = [
  [/中式|喜|囍|红底|吾家有喜/, 'chinese-festive'],
  [/法式/, 'french'],
  [/复古|梵高|时钟|罗马/, 'vintage'],
  [/多巴胺|撞色/, 'dopamine'],
  [/卡通|小狗|kitty|米奇|小熊|小金鱼|小怪兽|狐狸|兔子|皮卡丘|哆啦|海绵|马里奥|蛋仔|布布|玲娜|汤姆|星星人|泡泡|鸭|蜡笔|简笔|动物/i, 'cartoon'],
  [/ins|韩/i, 'korean'],
  [/简约|线条|简介|渐变|简/, 'minimal'],
];
export const COLOR_RULES: [RegExp, string][] = [
  [/粉/, 'pink'], [/红|玫/, 'red'], [/绿|草地|薄荷/, 'green'], [/紫/, 'purple'], [/蓝/, 'blue'],
  [/黄|橙|金|香槟/, 'gold'], [/黑/, 'black'], [/白/, 'white'], [/米|奶/, 'cream'], [/棕|咖/, 'brown'], [/灰/, 'gray'],
];

/** 背景的主色 → 最接近的色系 */
export function dominantColor(src: Canvas): string {
  const small = newCanvas(32, 48);
  small.getContext('2d').drawImage(src, 0, 0, 32, 48);
  const d = small.getContext('2d').getImageData(0, 0, 32, 48).data;
  let r = 0, g = 0, b = 0, n = 0;
  for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200) { r += d[i]; g += d[i + 1]; b += d[i + 2]; n++; }
  if (!n) return 'white';
  const rgb = [r / n, g / n, b / n];
  const toRgb = (h: string) => [1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16));
  return taxonomy.colors
    .map((c) => ({ id: c.id, d: toRgb(c.hex).reduce((s, v, k) => s + (v - rgb[k]) ** 2, 0) }))
    .sort((p, q) => p.d - q.d)[0].id;
}


/** 图层实际有内容的像素范围（透明部分不算）；没有像素数据时返回 null */
export function pixelBounds(l: Layer): { left: number; top: number; right: number; bottom: number } | null {
  const cv = l.canvas as unknown as Canvas | undefined;
  if (!cv || !cv.width || !cv.height) return null;
  const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data;
  let minX = cv.width, minY = cv.height, maxX = -1, maxY = -1;
  for (let y = 0; y < cv.height; y += 2) {
    for (let x = 0; x < cv.width; x += 2) {
      if (d[(y * cv.width + x) * 4 + 3] > 8) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < 0) return null;
  const ox = l.left ?? 0, oy = l.top ?? 0;
  return { left: ox + minX, top: oy + minY, right: ox + maxX + 2, bottom: oy + maxY + 2 };
}

/** 像素“主体”范围：去掉只有零星像素的行和列（照片图层旁边常带一点残留笔画） */
function denseBounds(l: Layer): { left: number; top: number; right: number; bottom: number } | null {
  const cv = l.canvas as unknown as Canvas | undefined;
  if (!cv || !cv.width || !cv.height) return null;
  const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data;
  const rows = new Array<number>(cv.height).fill(0), cols = new Array<number>(cv.width).fill(0);
  for (let y = 0; y < cv.height; y += 2) for (let x = 0; x < cv.width; x += 2) if (d[(y * cv.width + x) * 4 + 3] > 8) { rows[y]++; cols[x]++; }
  const trim = (a: number[]) => {
    const max = Math.max(...a);
    if (!max) return null;
    const lim = max * 0.15;
    let i0 = 0, i1 = a.length - 1;
    while (i0 < i1 && a[i0] < lim) i0++;
    while (i1 > i0 && a[i1] < lim) i1--;
    return [i0, i1 + 2] as const;
  };
  const ry = trim(rows), rx = trim(cols);
  if (!ry || !rx) return null;
  const ox = l.left ?? 0, oy = l.top ?? 0;
  return { left: ox + rx[0], top: oy + ry[0], right: ox + rx[1], bottom: oy + ry[1] };
}

/* ───────────────────────── 图层列表（审核时可手动隐藏含客户信息的图层） ───────────────────────── */

export interface LayerInfo {
  /** 图层路径，如 "3"、"5.2"（与合成时的路径一致） */
  path: string;
  name: string;
  depth: number;
  kind: 'image' | 'group' | 'text' | 'photo';
  /** 缩略图文件名（存在 public/imported/{slug}/layers/ 下） */
  thumb: string | null;
  hiddenInPsd: boolean;
}

/** 列出图层（最多 60 个），并导出每个图层的小缩略图 */
export function listLayers(psd: Psd, c: Ctx2, saveThumb: (name: string, png: Buffer) => void): LayerInfo[] {
  const out: LayerInfo[] = [];
  const slotSet = new Set(c.slots);
  const walk = (ls: Layer[], prefix: string, depth: number) => {
    ls.forEach((l, i) => {
      if (out.length >= 60) return;
      const path = `${prefix}${i}`;
      const kind: LayerInfo['kind'] = l.text ? 'text' : l.children ? 'group' : slotSet.has(l) ? 'photo' : 'image';
      let thumb: string | null = null;
      const cv = l.canvas as unknown as Canvas | undefined;
      if (kind === 'image' && cv && cv.width && cv.height) {
        const k = Math.min(1, 160 / Math.max(cv.width, cv.height));
        const t = newCanvas(cv.width * k, cv.height * k);
        t.getContext('2d').drawImage(cv, 0, 0, t.width, t.height);
        thumb = `${path}.png`;
        saveThumb(thumb, t.toBuffer('image/png'));
      }
      out.push({ path, name: l.name ?? '', depth, kind, thumb, hiddenInPsd: !!l.hidden });
      if (l.children) walk(l.children, `${path}.`, depth + 1);
    });
  };
  walk(psd.children ?? [], '', 0);
  return out;
}

/** 合成背景（可指定要隐藏的图层），返回合成图、照片占位图层和问题清单 */
export function compositePsd(psd: Psd, hidden: string[] = []): { composite: Canvas; c: Ctx2 } {
  const c: Ctx2 = { W: psd.width, H: psd.height, flags: new Set(), slots: [], hidden: new Set(hidden) };
  const composite = newCanvas(psd.width, psd.height);
  renderLayers(psd.children ?? [], composite.getContext('2d'), c);
  return { composite, c };
}

export const uuidFrom = (s: string) => {
  const h = createHash('sha1').update(`photobooth-templates:${s}`).digest();
  h[6] = (h[6] & 0x0f) | 0x50;
  h[8] = (h[8] & 0x3f) | 0x80;
  const x = h.subarray(0, 16).toString('hex');
  return `${x.slice(0, 8)}-${x.slice(8, 12)}-${x.slice(12, 16)}-${x.slice(16, 20)}-${x.slice(20, 32)}`;
};

export type { PhotoSlot, TextBox };

/* ───────────────────────── 原稿没有照片位时的补救 ───────────────────────── */

type Rect = { x: number; y: number; w: number; h: number };

/**
 * ① PSD 里直接放了示例照片 / 灰色占位块（不透明的矩形图片图层）：
 * 返回这些图层的路径和位置，合成背景时把它们去掉，位置作为照片位。
 */
export function opaqueRectLayers(psd: Psd): (Rect & { path: string })[] {
  const out: (Rect & { path: string })[] = [];
  const total = psd.width * psd.height;
  const walk = (ls: Layer[], prefix: string) => {
    ls.forEach((l, i) => {
      const path = `${prefix}${i}`;
      if (l.hidden || l.text) return;
      if (l.children) return walk(l.children, `${path}.`);
      const cv = l.canvas as unknown as Canvas | undefined;
      if (!cv || l.clipping || !cv.width || !cv.height) return;
      // 按实际有像素的范围算（有的图层边界是整张画布、四周透明），且只算画布内的部分（照片图层常常超出画布）
      const pb = denseBounds(l);
      if (!pb) return;
      const x0 = Math.max(0, pb.left), y0 = Math.max(0, pb.top);
      const x1 = Math.min(psd.width, pb.right), y1 = Math.min(psd.height, pb.bottom);
      if (x1 <= x0 || y1 <= y0) return;
      const ratio = ((x1 - x0) * (y1 - y0)) / total;
      if (ratio < 0.008) return;
      // 在可见范围内取 24×24 个点：统计不透明度、颜色是否单一、细节多少
      const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data;
      const N = 24;
      const px: number[][] = [];
      let solid = 0;
      for (let gy = 0; gy < N; gy++) {
        for (let gx = 0; gx < N; gx++) {
          const x = Math.floor(x0 - (l.left ?? 0) + ((gx + 0.5) * (x1 - x0)) / N);
          const y = Math.floor(y0 - (l.top ?? 0) + ((gy + 0.5) * (y1 - y0)) / N);
          const k = (y * cv.width + x) * 4;
          if (d[k + 3] > 245) solid++;
          px.push([d[k], d[k + 1], d[k + 2]]);
        }
      }
      if (solid / (N * N) < 0.97) return;
      const med = [0, 1, 2].map((ch) => px.map((p) => p[ch]).sort((a, b) => a - b)[px.length >> 1]);
      const uniform = px.filter((p) => Math.abs(p[0] - med[0]) + Math.abs(p[1] - med[1]) + Math.abs(p[2] - med[2]) < 24).length / px.length;
      let edge = 0;
      for (let k = 1; k < px.length; k++) if (k % N) edge += Math.abs(px[k][0] - px[k - 1][0]) + Math.abs(px[k][1] - px[k - 1][1]) + Math.abs(px[k][2] - px[k - 1][2]);
      edge /= px.length;
      // 纯色占位块：几乎全是同一种颜色；照片：颜色丰富、细节多。中间的（白底文字、图案）不算
      const placeholder = uniform >= 0.97 && ratio <= 0.7;
      const photo = uniform <= 0.45 && edge >= 18 && ratio <= 0.95;
      if (placeholder || photo) out.push({ path, x: x0, y: y0, w: x1 - x0, h: y1 - y0 });
    });
  };
  walk(psd.children ?? [], '');
  // 去掉被其他候选完全包含的（例如照片下面的同尺寸底板）
  return out.filter((a) => !out.some((b) => b !== a && b.x <= a.x && b.y <= a.y && b.x + b.w >= a.x + a.w && b.y + b.h >= a.y + a.h && b.w * b.h > a.w * a.h));
}

/** ② 背景上的纯色矩形占位块（灰色、白色、浅紫等）：按 1/8 网格找颜色一致、形状接近矩形的区域 */
export function flatBoxes(src: Canvas): Rect[] {
  const g = 8;
  const gw = Math.floor(src.width / g);
  const gh = Math.floor(src.height / g);
  const small = newCanvas(gw, gh);
  const sctx = small.getContext('2d');
  sctx.drawImage(src, 0, 0, gw, gh);
  const d = sctx.getImageData(0, 0, gw, gh).data;
  const px = (x: number, y: number) => (y * gw + x) * 4;
  const diff = (a: number, b: number) => Math.abs(d[a] - d[b]) + Math.abs(d[a + 1] - d[b + 1]) + Math.abs(d[a + 2] - d[b + 2]);
  const seen = new Uint8Array(gw * gh);
  const out: Rect[] = [];
  for (let y = 1; y < gh - 1; y++) {
    for (let x = 1; x < gw - 1; x++) {
      const i = y * gw + x;
      if (seen[i] || d[px(x, y) + 3] < 250) continue;
      const seed = px(x, y);
      let minX = x, maxX = x, minY = y, maxY = y, n = 0;
      const stack = [[x, y]];
      seen[i] = 1;
      while (stack.length) {
        const [cx, cy] = stack.pop()!;
        n++;
        minX = Math.min(minX, cx); maxX = Math.max(maxX, cx); minY = Math.min(minY, cy); maxY = Math.max(maxY, cy);
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx = cx + dx, ny = cy + dy;
          if (nx < 0 || ny < 0 || nx >= gw || ny >= gh) continue;
          const j = ny * gw + nx;
          if (seen[j] || d[px(nx, ny) + 3] < 250 || diff(px(nx, ny), seed) > 12) continue;
          seen[j] = 1;
          stack.push([nx, ny]);
        }
      }
      const bw = maxX - minX + 1, bh = maxY - minY + 1;
      const fill = n / (bw * bh);
      const ratio = (bw * bh) / (gw * gh);
      const edges = Number(minX <= 1) + Number(minY <= 1) + Number(maxX >= gw - 2) + Number(maxY >= gh - 2);
      // 形状接近矩形、面积适中、不是贴着画布边缘的大片底色
      if (fill >= 0.92 && ratio >= 0.03 && ratio <= 0.85 && edges <= 1 && bw / bh > 0.35 && bw / bh < 3) {
        out.push({ x: minX * g, y: minY * g, w: bw * g, h: bh * g });
      }
    }
  }
  return out.sort((p, q) => p.y - q.y || p.x - q.x).slice(0, 8);
}

/**
 * ③ 自动设计照片位：在画面最大的“留白区域”（颜色平缓、没有文字）里排 1–4 张照片，
 * 按照相亭常用的 3:2 横幅 / 2:3 竖幅比例，选能占满留白区域的排法。坐标为成品尺寸。
 */
/**
 * 在格子图上找“压到内容最少”的矩形：面积从大到小尝试，内容占比不超过 6% 就用；
 * 都超过时取最小面积档里内容最少的位置。返回像素坐标。
 */
function leastBusyRect(busy: Uint8Array, blocked: Uint8Array, gw: number, gh: number, margin: number, aspects: number[], cell: number): { r: Rect; cost: number } | null {
  // 积分图：快速求任意矩形内的格子数
  const integral = (a: Uint8Array) => {
    const I = new Int32Array((gw + 1) * (gh + 1));
    for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) I[(y + 1) * (gw + 1) + x + 1] = a[y * gw + x] + I[y * (gw + 1) + x + 1] + I[(y + 1) * (gw + 1) + x] - I[y * (gw + 1) + x];
    return (x: number, y: number, w: number, h: number) => I[(y + h) * (gw + 1) + x + w] - I[y * (gw + 1) + x + w] - I[(y + h) * (gw + 1) + x] + I[y * (gw + 1) + x];
  };
  const B = integral(busy), K = integral(blocked);
  let fallback: { cost: number; r: Rect } | null = null;
  for (const frac of [0.5, 0.44, 0.38, 0.32, 0.26]) {
    let found: { cost: number; r: Rect } | null = null;
    for (const aspect of aspects) {
      const w = Math.round(Math.sqrt(frac * gw * gh * aspect)), h = Math.round(w / aspect);
      if (w > gw - 2 * margin || h > gh - 2 * margin) continue;
      for (let y = margin; y + h <= gh - margin; y++) {
        for (let x = margin; x + w <= gw - margin; x++) {
          if (K(x, y, w, h)) continue;
          const cost = B(x, y, w, h) / (w * h);
          if (!found || cost < found.cost) found = { cost, r: { x, y, w, h } };
        }
      }
    }
    if (found && found.cost <= 0.06) return { cost: found.cost, r: { x: found.r.x * cell, y: found.r.y * cell, w: found.r.w * cell, h: found.r.h * cell } };
    if (found && (!fallback || found.cost < fallback.cost * 0.8)) fallback = found;
  }
  return fallback && { cost: fallback.cost, r: { x: fallback.r.x * cell, y: fallback.r.y * cell, w: fallback.r.w * cell, h: fallback.r.h * cell } };
}

export interface DesignResult {
  rects: Rect[];
  texts: TextBox[];
  /** 是否重新排版（文字被移动过） */
  relayout: boolean;
}

export function designSlots(src: Canvas, size: SizeId, avoid: TextBox[]): DesignResult {
  const spec = canvasFor(size);
  const W = spec.width, H = spec.height;
  const cell = Math.max(W, H) / 120;
  const gw = Math.round(W / cell), gh = Math.round(H / cell);
  const small = newCanvas(gw, gh);
  const sctx = small.getContext('2d');
  sctx.drawImage(src, 0, 0, gw, gh);
  const d = sctx.getImageData(0, 0, gw, gh).data;
  const lum = (x: number, y: number) => {
    const i = (y * gw + x) * 4;
    return d[i + 3] < 30 ? -1 : 0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2];
  };
  // 用 4 倍细的网格找“有内容”的地方（细线插画在粗网格里会被平均掉），再合并到粗网格
  const F = 4;
  const fw = gw * F, fh = gh * F;
  const fine = newCanvas(fw, fh);
  // 先铺白底（背景透明时，网站上也是白底显示），否则透明底上的线稿会被当成“空白”
  fine.getContext('2d').fillStyle = '#FFFFFF';
  fine.getContext('2d').fillRect(0, 0, fw, fh);
  fine.getContext('2d').drawImage(src, 0, 0, fw, fh);
  const fd = fine.getContext('2d').getImageData(0, 0, fw, fh).data;
  const flum = (x: number, y: number) => {
    const i = (y * fw + x) * 4;
    return fd[i + 3] < 30 ? -1 : 0.3 * fd[i] + 0.59 * fd[i + 1] + 0.11 * fd[i + 2];
  };
  const calm = new Uint8Array(gw * gh).fill(1);
  for (let y = 0; y < fh - 1; y++) {
    for (let x = 0; x < fw - 1; x++) {
      const c = flum(x, y), r = flum(x + 1, y), b = flum(x, y + 1);
      const diff = c < 0 ? 0 : Math.max(r < 0 ? 0 : Math.abs(c - r), b < 0 ? 0 : Math.abs(c - b));
      if (diff >= 14) calm[Math.floor(y / F) * gw + Math.floor(x / F)] = 0;
    }
  }
  void lum;
  // 有内容的格子（插画、花纹）：放照片时尽量少压到
  const busy = new Uint8Array(gw * gh);
  for (let k = 0; k < busy.length; k++) busy[k] = calm[k] ? 0 : 1;
  // 四周留 5% 边距
  const margin = Math.round(Math.min(gw, gh) * 0.05);
  for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) if (x < margin || y < margin || x >= gw - margin || y >= gh - margin) calm[y * gw + x] = 0;
  // 文字所在区域（外扩一格）不能放照片
  const blocked = new Uint8Array(gw * gh);
  for (const a of avoid) {
    const x0 = Math.max(0, Math.floor(a.x / cell) - 1), x1 = Math.min(gw - 1, Math.ceil((a.x + a.w) / cell) + 1);
    const y0 = Math.max(0, Math.floor(a.y / cell) - 1), y1 = Math.min(gh - 1, Math.ceil((a.y + a.h) / cell) + 1);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      calm[y * gw + x] = 0;
      blocked[y * gw + x] = 1;
    }
  }
  // 最大全为“平缓”的矩形（直方图法）
  const heights = new Array<number>(gw).fill(0);
  let best = { area: 0, x: 0, y: 0, w: 0, h: 0 };
  for (let y = 0; y < gh; y++) {
    for (let x = 0; x < gw; x++) heights[x] = calm[y * gw + x] ? heights[x] + 1 : 0;
    const stack: number[] = [];
    for (let x = 0; x <= gw; x++) {
      const h = x === gw ? 0 : heights[x];
      while (stack.length && heights[stack[stack.length - 1]] >= h) {
        const top = stack.pop()!;
        const left = stack.length ? stack[stack.length - 1] + 1 : 0;
        const area = heights[top] * (x - left);
        if (area > best.area) best = { area, x: left, y: y - heights[top] + 1, w: x - left, h: heights[top] };
      }
      stack.push(x);
    }
  }
  let R: Rect = { x: best.x * cell, y: best.y * cell, w: best.w * cell, h: best.h * cell };
  let texts = avoid;
  let relayout = false;
  if (R.w * R.h < W * H * 0.18) {
    // 留白区域太小（画面铺满了插画 / 花纹）：找一个“压到内容最少”的位置放照片，不压文字
    const lb = leastBusyRect(busy, blocked, gw, gh, margin, size === '2x6' ? [1.5] : [1.5, 2 / 3], cell);
    if (lb && (lb.cost <= 0.12 || !avoid.length || size === '2x6')) R = lb.r;
    else if (avoid.length) {
      // 实在放不下（文字占满画面中间）：重新排版 —— 选内容少的一侧做“照片 + 文字”区域，照片在上，文字整体缩放后移到照片下方
      const P = panelLayout(busy, gw, gh, cell, W, H);
      R = P.photo;
      texts = moveTexts(avoid, P.text);
      relayout = true;
    } else if (lb) R = lb.r;
  }
  // 留白区域内留 4% 边距
  const m = Math.min(R.w, R.h) * 0.04;
  R = { x: R.x + m, y: R.y + m, w: R.w - 2 * m, h: R.h - 2 * m };

  const gap = Math.min(W, H) * 0.025;
  const options = size === '2x6' ? [[1, 1, 1.5], [2, 1, 1.5], [3, 1, 1.5], [4, 1, 1.5]] : [[1, 1, 1.5], [1, 1, 2 / 3], [2, 1, 1.5], [1, 2, 2 / 3], [2, 2, 1.5]];
  let pick: Rect[] = [];
  let score = 0;
  for (const [rows, cols, aspect] of options) {
    const cw = Math.min((R.w - (cols - 1) * gap) / cols, ((R.h - (rows - 1) * gap) / rows) * aspect);
    const ch = cw / aspect;
    if (cw <= 0 || ch <= 0) continue;
    const n = rows * cols;
    const s = n * cw * ch * (1 - 0.07 * (n - 1));
    if (s <= score) continue;
    score = s;
    const totalW = cols * cw + (cols - 1) * gap, totalH = rows * ch + (rows - 1) * gap;
    const ox = R.x + (R.w - totalW) / 2, oy = R.y + (R.h - totalH) / 2;
    pick = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) pick.push({ x: ox + c * (cw + gap), y: oy + r * (ch + gap), w: cw, h: ch });
  }
  return { rects: pick.map((p) => ({ x: Math.round(p.x), y: Math.round(p.y), w: Math.round(p.w), h: Math.round(p.h) })), texts, relayout };
}

/**
 * 重新排版用的区域：横版取左 / 右 60%，竖版取上 / 下 64%，选背景内容少的一侧。
 * 横版：区域上部 62% 放照片、下部放文字；竖版：区域放照片，另一侧放文字。
 */
function panelLayout(busy: Uint8Array, gw: number, gh: number, cell: number, W: number, H: number): { photo: Rect; text: Rect } {
  const sum = (x0: number, y0: number, x1: number, y1: number) => {
    let n = 0;
    for (let y = Math.round(y0); y < Math.round(y1); y++) for (let x = Math.round(x0); x < Math.round(x1); x++) n += busy[y * gw + x];
    return n;
  };
  const mg = Math.min(W, H) * 0.05;
  if (W >= H) {
    const pw = W * 0.6;
    const left = sum(0, 0, gw * 0.6, gh) <= sum(gw * 0.4, 0, gw, gh);
    const x = left ? mg : W - pw + mg * 0.2;
    const inner = { x, y: mg, w: pw - mg * 1.2, h: H - 2 * mg };
    const ph = inner.h * 0.62;
    return { photo: { x: inner.x, y: inner.y, w: inner.w, h: ph }, text: { x: inner.x, y: inner.y + ph + mg * 0.4, w: inner.w, h: inner.h - ph - mg * 0.4 } };
  }
  const ph = H * 0.64;
  const top = sum(0, 0, gw, gh * 0.64) <= sum(0, gh * 0.36, gw, gh);
  const photo = { x: mg, y: top ? mg : H - ph + mg * 0.2, w: W - 2 * mg, h: ph - mg * 1.2 };
  const text = { x: mg, y: top ? ph + mg * 0.2 : mg, w: W - 2 * mg, h: H - ph - mg * 1.4 };
  return { photo, text };
}

/** 把一组文字框整体等比缩放、居中放进目标区域（相对位置不变，字号同比缩小） */
function moveTexts(texts: TextBox[], Z: Rect): TextBox[] {
  const x0 = Math.min(...texts.map((t) => t.x)), y0 = Math.min(...texts.map((t) => t.y));
  const x1 = Math.max(...texts.map((t) => t.x + t.w)), y1 = Math.max(...texts.map((t) => t.y + t.h));
  const k = Math.min(1, Z.w / (x1 - x0), Z.h / (y1 - y0));
  const ox = Z.x + (Z.w - (x1 - x0) * k) / 2, oy = Z.y + (Z.h - (y1 - y0) * k) / 2;
  return texts.map((t) => ({
    ...t,
    x: Math.round(ox + (t.x - x0) * k), y: Math.round(oy + (t.y - y0) * k), w: Math.round(t.w * k), h: Math.round(t.h * k),
    size: Math.round(t.size * k), minSize: Math.max(8, Math.round(t.minSize * k)),
  }));
}
