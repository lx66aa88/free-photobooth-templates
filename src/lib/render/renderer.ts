/**
 * ★ 渲染核心（浏览器端）：版式 + 变量 → Fabric 画布。
 *
 * 全站只有这一份渲染代码：缩略图生成、详情页预览、编辑器、批量生成、PNG/PDF 导出都调用它，
 * 保证“屏幕上看到的 = 打印出来的”。
 *
 * 坐标约定（与 types/template.ts 一致）：
 *   模板坐标原点 = 成品裁切线左上角；画布像素坐标 = 模板坐标 + 出血。
 * 图层顺序：背景 → 照片 → 前景层 overlay → Logo → 文字 →（可选）参考线。
 *
 * 编辑模式（editable）：文字、照片位、Logo 可以选中拖动缩放；其余图层锁定。
 * 渲染结果里返回每个可编辑元素对应的 Fabric 对象，编辑器据此把画布上的改动写回版式数据。
 */
import { Circle, FabricImage, Group, Rect, StaticCanvas, Textbox, cache, type FabricObject } from 'fabric';
import { fullBleedSize } from '../sizes';
import type { Layout, Locale, LogoSlot, PhotoSlot, TextBox, VariableValues } from '../types/template';
import { hasCJK, loadFontsFor, resolveFontStack, toCssFamily } from './fonts';
import { setPngDpi } from './png-dpi';
import { fillText } from './variables';

/** 照片裁切：zoom ≥ 1 为放大倍数；x / y ∈ [-1, 1] 为取景位置（0 = 居中，1 = 靠右 / 靠下） */
export interface PhotoCrop {
  zoom: number;
  x: number;
  y: number;
}

export interface RenderOptions {
  locale: Locale;
  /** 已合并好的变量值（示例值 + 用户填写） */
  values: VariableValues;
  /** 照片位 id → 图片 URL；没有的照片位画灰色占位块 */
  photos?: Record<string, string>;
  /** 照片位 id → 裁切设置 */
  crops?: Record<string, PhotoCrop>;
  /** 用户上传的 Logo；为空时：design 模式画“LOGO”占位框，print 模式什么都不画 */
  logoUrl?: string | null;
  mode: 'design' | 'print';
  /** 显示出血 / 裁切线 / 安全区参考线（导出时不要开） */
  guides?: boolean;
  /** 照片位挖空为透明（给照相亭软件用的模板 PNG） */
  transparentPhotos?: boolean;
  /** 编辑模式：文字、照片位、Logo 可交互 */
  editable?: boolean;
  /** 屏幕显示缩放（只用于编辑器；导出时不要设置） */
  viewScale?: number;
}

/** 可编辑元素与画布对象的对应关系 */
export interface ElementRef {
  kind: 'text' | 'photo' | 'logo';
  id: string;
  /** 用户选中、拖动的那个对象（照片位是透明的“代理框”） */
  obj: FabricObject;
  /** 渲染时的缩放（文字 autoFit 压缩、Logo 等比缩放），读回尺寸时要除掉 */
  baseScale: number;
  /** 跟随代理框移动的其他对象（照片、边框） */
  parts: FabricObject[];
}

export interface RenderResult {
  /** 缩到最小字号仍放不下、被强制压缩的文字 id（界面上可提示用户名字过长） */
  overflowTextIds: string[];
  elements: ElementRef[];
}

/** 加载图片；失败时返回 null，不让一张坏图拖垮整张画布 */
async function loadImage(url: string): Promise<FabricImage | null> {
  try {
    return await FabricImage.fromURL(url, { crossOrigin: 'anonymous' });
  } catch {
    return null;
  }
}

const center = (box: { x: number; y: number; w: number; h: number }, b: number) => ({ cx: b + box.x + box.w / 2, cy: b + box.y + box.h / 2 });

/** 把照片按“铺满裁切”放进照片位，并应用裁切设置（放大、取景位置） */
function placePhoto(img: FabricImage, slot: PhotoSlot, b: number, crop?: PhotoCrop): FabricObject {
  const { cx, cy } = center(slot, b);
  const zoom = Math.max(1, crop?.zoom ?? 1);
  const scale = Math.max(slot.w / img.width, slot.h / img.height) * zoom;
  // 可移动的余量（图片比照片位大出来的部分），取景位置在余量范围内平移
  const ox = (img.width * scale - slot.w) / 2;
  const oy = (img.height * scale - slot.h) / 2;
  const dx = -(crop?.x ?? 0) * ox;
  const dy = -(crop?.y ?? 0) * oy;
  const a = (slot.rotation * Math.PI) / 180;
  const r = slot.frame?.radius ?? 0;
  img.set({
    originX: 'center', originY: 'center',
    left: cx + dx * Math.cos(a) - dy * Math.sin(a), top: cy + dx * Math.sin(a) + dy * Math.cos(a),
    scaleX: scale, scaleY: scale, angle: slot.rotation,
  });
  img.clipPath = new Rect({
    originX: 'center', originY: 'center', left: cx, top: cy,
    width: slot.w, height: slot.h, rx: r, ry: r, angle: slot.rotation,
    absolutePositioned: true,
  });
  return img;
}

/** 没有照片时的占位块：半透明灰 + 简笔相机图标（深浅背景上都看得清） */
function photoPlaceholder(slot: PhotoSlot, b: number): FabricObject {
  const r = slot.frame?.radius ?? 0;
  const s = Math.min(slot.w, slot.h) * 0.2;
  const { cx, cy } = center(slot, b);
  const block = new Rect({ originX: 'center', originY: 'center', left: 0, top: 0, width: slot.w, height: slot.h, rx: r, ry: r, fill: 'rgba(128,128,128,0.22)' });
  const body = new Rect({ originX: 'center', originY: 'center', left: 0, top: 0, width: s, height: s * 0.68, rx: s * 0.1, ry: s * 0.1, fill: 'rgba(255,255,255,0.7)' });
  const lens = new Circle({ originX: 'center', originY: 'center', left: 0, top: 0, radius: s * 0.2, fill: 'rgba(128,128,128,0.45)' });
  return new Group([block, body, lens], { originX: 'center', originY: 'center', left: cx, top: cy, angle: slot.rotation });
}

/**
 * 照片位“挖洞”：用 destination-out 把背景在照片位处擦成透明。
 * 照相亭软件（把现场照片垫在模板下面）需要这种 PNG；胶带等前景层画在洞之后，仍会盖在照片上。
 */
function photoHole(slot: PhotoSlot, b: number): FabricObject {
  const r = slot.frame?.radius ?? 0;
  const { cx, cy } = center(slot, b);
  return new Rect({
    originX: 'center', originY: 'center', left: cx, top: cy, angle: slot.rotation,
    width: slot.w, height: slot.h, rx: r, ry: r,
    fill: '#000', globalCompositeOperation: 'destination-out',
  });
}

/** 照片边框：画在照片位外侧，不遮挡照片 */
function photoFrame(slot: PhotoSlot, b: number): FabricObject | null {
  const f = slot.frame;
  if (!f || f.width <= 0) return null;
  const { cx, cy } = center(slot, b);
  return new Rect({
    originX: 'center', originY: 'center', left: cx, top: cy, angle: slot.rotation,
    width: slot.w + f.width, height: slot.h + f.width,
    rx: f.radius + f.width / 2, ry: f.radius + f.width / 2,
    fill: '', stroke: f.color, strokeWidth: f.width,
  });
}

/** 编辑模式下照片位的“代理框”：透明、可选中，拖动时照片和边框跟着走 */
function photoProxy(slot: PhotoSlot, b: number): FabricObject {
  const { cx, cy } = center(slot, b);
  return new Rect({
    originX: 'center', originY: 'center', left: cx, top: cy, angle: slot.rotation,
    width: slot.w, height: slot.h, fill: 'rgba(0,0,0,0)', strokeWidth: 0,
  });
}

/** Logo：按比例完整放进框内 */
function placeLogo(img: FabricImage, slot: LogoSlot, b: number): { obj: FabricObject; scale: number } {
  const scale = Math.min(slot.w / img.width, slot.h / img.height);
  const { cx, cy } = center(slot, b);
  img.set({ originX: 'center', originY: 'center', left: cx, top: cy, scaleX: scale, scaleY: scale, angle: slot.rotation });
  return { obj: img, scale };
}

/** 未上传 Logo 时的占位框（只在 design 模式出现，让商家知道 Logo 放哪里） */
function logoPlaceholder(slot: LogoSlot, b: number, color: string): FabricObject {
  const box = new Rect({
    originX: 'center', originY: 'center', left: 0, top: 0, width: slot.w, height: slot.h, rx: 8, ry: 8,
    fill: '', stroke: color, strokeWidth: 3, strokeDashArray: [12, 9], opacity: 0.6,
  });
  const label = new Textbox('LOGO', {
    originX: 'center', originY: 'center', left: 0, top: 0, width: slot.w, textAlign: 'center',
    fontSize: Math.min(slot.h * 0.32, slot.w * 0.2), fontFamily: '"Montserrat"', fontWeight: 500,
    charSpacing: 250, fill: color, opacity: 0.6,
  });
  const { cx, cy } = center(slot, b);
  return new Group([box, label], { originX: 'center', originY: 'center', left: cx, top: cy, angle: slot.rotation });
}

/** 准备一段文字：替换变量 → 决定字体顺序 */
function prepareText(t: TextBox, opts: RenderOptions) {
  let str = fillText(t.text, opts.values, opts.locale);
  if (t.uppercase) str = str.toUpperCase();
  return { str, stack: resolveFontStack(t.font, str) };
}

/**
 * 生成文字对象，并执行 autoFit：
 * 1. 设计字号放得下 → 直接用；
 * 2. 放不下 → 在 [minSize, size] 之间二分查找能放下的最大字号（可换行到 maxLines 行）；
 * 3. 最小字号仍放不下 → 整体等比压缩到框内，并报告 overflow。
 */
function buildText(t: TextBox, str: string, stack: string[], b: number): { obj: Textbox; overflow: boolean; scale: number } {
  const maxLines = t.maxLines ?? 1;
  const noSpaces = !/\s/.test(str);
  const { cx, cy } = center(t, b);
  const make = (fontSize: number) =>
    new Textbox(str, {
      originX: 'center', originY: 'center', left: cx, top: cy, angle: t.rotation,
      width: t.w, fontSize,
      fontFamily: toCssFamily(stack), fontWeight: t.font.weight, fontStyle: t.font.italic ? 'italic' : 'normal',
      fill: t.color, textAlign: t.align, lineHeight: t.lineHeight ?? 1.2, charSpacing: t.letterSpacing ?? 0,
      // 中文/韩文没有空格时按字断行，否则一整串会被当成一个“单词”而撑宽文本框
      splitByGrapheme: hasCJK(str) && noSpaces,
    });
  const fits = (tb: Textbox) => tb.textLines.length <= maxLines && tb.width <= t.w + 0.5 && tb.height <= t.h + 0.5;

  let best = make(t.size);
  if (!t.autoFit || fits(best)) return { obj: best, overflow: false, scale: 1 };

  let lo = t.minSize;
  let hi = t.size;
  best = make(lo);
  if (!fits(best)) {
    const s = Math.min(t.w / best.width, t.h / best.height, 1);
    best.set({ scaleX: s, scaleY: s });
    return { obj: best, overflow: true, scale: s };
  }
  for (let i = 0; i < 10 && hi - lo > 0.5; i++) {
    const mid = (lo + hi) / 2;
    const tb = make(mid);
    if (fits(tb)) {
      lo = mid;
      best = tb;
    } else {
      hi = mid;
    }
  }
  return { obj: best, overflow: false, scale: 1 };
}

/** 参考线：出血区（红色半透明）、裁切线（红）、安全区（蓝色虚线） */
function guides(layout: Layout): FabricObject[] {
  const { width: W, height: H } = fullBleedSize(layout.canvas);
  const { width: w, height: h, bleed: b, safeArea: s } = layout.canvas;
  const tint = 'rgba(220,60,60,0.14)';
  const base = { originX: 'left' as const, originY: 'top' as const };
  const out: FabricObject[] = [];
  if (b > 0) {
    out.push(
      new Rect({ ...base, left: 0, top: 0, width: W, height: b, fill: tint }),
      new Rect({ ...base, left: 0, top: H - b, width: W, height: b, fill: tint }),
      new Rect({ ...base, left: 0, top: b, width: b, height: h, fill: tint }),
      new Rect({ ...base, left: W - b, top: b, width: b, height: h, fill: tint }),
      new Rect({ ...base, left: b, top: b, width: w, height: h, fill: '', stroke: 'rgba(220,60,60,0.9)', strokeWidth: 2, strokeUniform: true }),
    );
  }
  out.push(
    new Rect({ ...base, left: b + s, top: b + s, width: w - 2 * s, height: h - 2 * s, fill: '', stroke: 'rgba(40,120,220,0.9)', strokeWidth: 2, strokeDashArray: [14, 10], strokeUniform: true }),
  );
  return out;
}

/** 编辑模式下可交互元素的统一外观 */
function makeInteractive(obj: FabricObject, kind: ElementRef['kind']) {
  obj.set({
    selectable: true, evented: true, lockScalingFlip: true, lockSkewingX: true, lockSkewingY: true,
    borderColor: '#a9825a', cornerColor: '#ffffff', cornerStrokeColor: '#a9825a', cornerStyle: 'circle', transparentCorners: false, cornerSize: 14,
    padding: kind === 'text' ? 6 : 0,
  });
  // 文字框只允许左右拉宽（改行宽）和四角等比缩放（改字号），上下拉伸没有意义
  if (kind === 'text') obj.setControlsVisibility({ mt: false, mb: false });
  if (obj instanceof Textbox) obj.set({ editable: false });
}

/** 把一个版式渲染到给定的 Fabric 画布上（画布尺寸会被设为含出血的原始像素尺寸） */
export async function renderLayout(canvas: StaticCanvas, layout: Layout, opts: RenderOptions): Promise<RenderResult> {
  const { width: W, height: H } = fullBleedSize(layout.canvas);
  const b = layout.canvas.bleed;

  // 1) 文字准备 + 字体加载（必须在测量文字之前完成）
  const texts = layout.texts.map((t) => ({ t, ...prepareText(t, opts) })).filter((x) => x.str.length > 0);
  await loadFontsFor([
    ...texts.map(({ t, str, stack }) => ({ stack, weight: t.font.weight, italic: t.font.italic, text: str })),
    ...(layout.logos.length && opts.mode === 'design' && !opts.logoUrl ? [{ stack: ['Montserrat'], weight: 500, text: 'LOGO' }] : []),
  ]);
  // 字体刚加载完时，清掉 Fabric 之前用回退字体测量的字宽缓存
  cache.clearFontCache();

  // 2) 并行加载所有图片（透明照片位模式不需要照片）
  const [bgImg, overlayImg, logoImg, ...photoImgs] = await Promise.all([
    layout.background.type === 'image' ? loadImage(layout.background.src) : Promise.resolve(null),
    layout.overlay ? loadImage(layout.overlay.src) : Promise.resolve(null),
    opts.logoUrl ? loadImage(opts.logoUrl) : Promise.resolve(null),
    ...layout.photoSlots.map((s) => (!opts.transparentPhotos && opts.photos?.[s.id] ? loadImage(opts.photos[s.id]) : Promise.resolve(null))),
  ]);

  // 3) 组装图层
  canvas.clear();
  // 编辑器在屏幕上按缩放显示；导出时 viewScale = 1（原始像素）
  const vs = opts.viewScale ?? 1;
  canvas.setDimensions({ width: Math.round(W * vs), height: Math.round(H * vs) });
  canvas.setZoom(vs);
  // 透明照片位模式下画布本身必须透明，否则“挖洞”后会露出白底
  canvas.backgroundColor = opts.transparentPhotos ? '' : '#ffffff';
  const objects: FabricObject[] = [];
  const elements: ElementRef[] = [];
  const fullCanvas = (img: FabricImage) =>
    img.set({ originX: 'left', originY: 'top', left: 0, top: 0, scaleX: W / img.width, scaleY: H / img.height });

  if (layout.background.type === 'color') {
    objects.push(new Rect({ originX: 'left', originY: 'top', left: 0, top: 0, width: W, height: H, fill: layout.background.color }));
  } else if (bgImg) {
    objects.push(fullCanvas(bgImg));
  }

  const proxies: ElementRef[] = [];
  layout.photoSlots.forEach((slot, i) => {
    const img = photoImgs[i];
    const content = opts.transparentPhotos ? photoHole(slot, b) : img ? placePhoto(img, slot, b, opts.crops?.[slot.id]) : photoPlaceholder(slot, b);
    const frame = photoFrame(slot, b);
    objects.push(content, ...(frame ? [frame] : []));
    if (opts.editable) proxies.push({ kind: 'photo', id: slot.id, obj: photoProxy(slot, b), baseScale: 1, parts: frame ? [content, frame] : [content] });
  });
  // 照片位代理框放在照片之上（前景层、文字不响应点击，所以不会挡住它）
  for (const p of proxies) {
    objects.push(p.obj);
    elements.push(p);
  }

  if (overlayImg) objects.push(fullCanvas(overlayImg));

  const textColor = layout.texts[0]?.color ?? '#808080';
  for (const slot of layout.logos) {
    let obj: FabricObject | null = null;
    let scale = 1;
    if (logoImg) ({ obj, scale } = placeLogo(logoImg, slot, b));
    else if (opts.mode === 'design') obj = logoPlaceholder(slot, b, textColor);
    if (obj) {
      objects.push(obj);
      elements.push({ kind: 'logo', id: slot.id, obj, baseScale: scale, parts: [] });
    }
  }

  const overflowTextIds: string[] = [];
  for (const { t, str, stack } of texts) {
    const { obj, overflow, scale } = buildText(t, str, stack, b);
    if (overflow) overflowTextIds.push(t.id);
    objects.push(obj);
    elements.push({ kind: 'text', id: t.id, obj, baseScale: scale, parts: [] });
  }

  if (opts.guides) objects.push(...guides(layout));

  // 编辑模式：只有文字、照片位代理框、Logo 可以交互，其余全部锁定
  for (const o of objects) o.set({ selectable: false, evented: false });
  if (opts.editable) for (const e of elements) makeInteractive(e.obj, e.kind);

  canvas.add(...objects);
  canvas.renderAll();
  return { overflowTextIds, elements: opts.editable ? elements : [] };
}

/* ───────────────────────── 编辑器：画布 → 版式数据 ───────────────────────── */

/** 拖动照片位代理框时，让照片、边框（以及它们的裁切框）跟着平移 */
export function translateParts(ref: ElementRef, dx: number, dy: number) {
  for (const p of ref.parts) {
    p.set({ left: (p.left ?? 0) + dx, top: (p.top ?? 0) + dy });
    if (p.clipPath?.absolutePositioned) p.clipPath.set({ left: (p.clipPath.left ?? 0) + dx, top: (p.clipPath.top ?? 0) + dy });
    p.setCoords();
  }
}

/** 把编辑后的对象几何（位置、尺寸、旋转）读回成版式坐标 */
export function readBack(ref: ElementRef, b: number): { x: number; y: number; w: number; h: number; rotation: number; scaleFactor: number } {
  const o = ref.obj;
  const c = o.getCenterPoint();
  const sx = (o.scaleX ?? 1) / ref.baseScale;
  const sy = (o.scaleY ?? 1) / ref.baseScale;
  let w: number;
  let h: number;
  if (ref.kind === 'text') {
    // 文字：左右拉宽改变 width；四角等比缩放改变 scale（= 字号倍数）
    w = (o.width ?? 0) * sx;
    h = 0; // 由调用方按 scaleFactor 换算原文字框高度
  } else if (ref.kind === 'logo') {
    w = 0;
    h = 0;
  } else {
    w = (o.width ?? 0) * sx;
    h = (o.height ?? 0) * sy;
  }
  let rotation = Math.round(((o.angle ?? 0) % 360) * 10) / 10;
  if (rotation > 180) rotation -= 360;
  if (rotation < -180) rotation += 360;
  return { x: c.x - b, y: c.y - b, w, h, rotation, scaleFactor: sy };
}

/* ───────────────────────── 导出 ───────────────────────── */

export interface ExportOptions {
  /** 输出宽度 px（默认 = 原始像素，即 300dpi 原尺寸） */
  width?: number;
  format?: 'png' | 'webp' | 'jpeg';
  quality?: number;
  /** false = 裁掉出血，只输出成品尺寸 */
  includeBleed?: boolean;
}

/** 离屏渲染并导出为 dataURL（缩略图、预览、批量预览共用） */
export async function renderToDataURL(layout: Layout, opts: RenderOptions, exp: ExportOptions = {}) {
  const { width: W, height: H } = fullBleedSize(layout.canvas);
  const b = layout.canvas.bleed;
  const el = document.createElement('canvas');
  const sc = new StaticCanvas(el, { width: W, height: H, enableRetinaScaling: false, renderOnAddRemove: false });
  try {
    const result = await renderLayout(sc, layout, { ...opts, editable: false, viewScale: 1, guides: opts.guides ?? false });
    const includeBleed = exp.includeBleed ?? true;
    const srcW = includeBleed ? W : layout.canvas.width;
    const multiplier = (exp.width ?? srcW) / srcW;
    const dataUrl = sc.toDataURL({
      format: exp.format ?? 'png',
      quality: exp.quality ?? 0.92,
      multiplier,
      enableRetinaScaling: false,
      ...(includeBleed ? {} : { left: b, top: b, width: layout.canvas.width, height: layout.canvas.height }),
    });
    return { dataUrl, overflowTextIds: result.overflowTextIds };
  } finally {
    sc.dispose();
  }
}

/**
 * 导出打印文件（Blob）：按原始像素（300dpi）渲染，PNG 会写入 DPI 信息，
 * 这样 Photoshop、照相亭软件、打印驱动打开时看到的是正确的物理尺寸（而不是默认的 72dpi）。
 */
export async function renderToBlob(layout: Layout, opts: RenderOptions, exp: Omit<ExportOptions, 'width'> = {}) {
  const { width: W, height: H } = fullBleedSize(layout.canvas);
  const b = layout.canvas.bleed;
  const el = document.createElement('canvas');
  const sc = new StaticCanvas(el, { width: W, height: H, enableRetinaScaling: false, renderOnAddRemove: false });
  try {
    const result = await renderLayout(sc, layout, { ...opts, editable: false, viewScale: 1, guides: false });
    const includeBleed = exp.includeBleed ?? false;
    const out = sc.toCanvasElement(1, includeBleed ? { left: 0, top: 0, width: W, height: H } : { left: b, top: b, width: layout.canvas.width, height: layout.canvas.height });
    const format = exp.format ?? 'png';
    const blob = await new Promise<Blob>((resolve, reject) =>
      out.toBlob((bl) => (bl ? resolve(bl) : reject(new Error('导出失败'))), `image/${format}`, exp.quality ?? 0.95),
    );
    const finalBlob = format === 'png' ? await setPngDpi(blob, layout.canvas.dpi) : blob;
    return { blob: finalBlob, width: out.width, height: out.height, overflowTextIds: result.overflowTextIds };
  } finally {
    sc.dispose();
  }
}

/**
 * 导出 PDF：页面尺寸 = 成品尺寸（或含出血），图像按 300dpi 嵌入。
 * jsPDF 体积较大，按需动态加载，不影响其他页面。
 */
export async function renderToPdf(layout: Layout, opts: RenderOptions, exp: { includeBleed?: boolean } = {}) {
  const { blob, width, height } = await renderToBlob(layout, { ...opts, transparentPhotos: false }, { format: 'png', includeBleed: exp.includeBleed });
  const { jsPDF } = await import('jspdf');
  const dpi = layout.canvas.dpi;
  const wIn = width / dpi;
  const hIn = height / dpi;
  const pdf = new jsPDF({ unit: 'in', format: [wIn, hIn], orientation: wIn > hIn ? 'landscape' : 'portrait', compress: true });
  pdf.addImage(new Uint8Array(await blob.arrayBuffer()), 'PNG', 0, 0, wIn, hIn, undefined, 'FAST');
  return pdf.output('blob');
}

/** 触发浏览器下载 */
export function saveBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
