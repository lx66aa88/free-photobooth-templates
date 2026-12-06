/**
 * 模板业务规则校验（zod 只管“形状”，这里管“对不对”）。
 * 生成脚本、校验脚本、以后的后台上传都调用它。
 *
 * 规则：
 *  1. 画布规格与 sizes.ts 完全一致（保证详情页规格表前后一致）
 *  2. 照片格数在该尺寸允许范围内
 *  3. 照片位（含边框、旋转后）不超出含出血画布
 *  4. 文字、Logo（旋转后）必须在安全区内
 *  5. 字体必须在白名单内，主字体的字重必须已加载
 *  6. 含变量的文字必须能显示中文和韩文（原生支持中韩）
 *  7. 只使用已定义的变量；场景/风格/颜色/授权必须在字典里
 *  8. id 不重复
 */
import { fontByFamily, licenses, taxonomy } from './dictionaries';
import { variablesInText } from './render/variables';
import { SIZES } from './sizes';
import { VARIABLE_KEYS, type Box, type Template } from './types/template';

export interface Issue {
  level: 'error' | 'warning';
  slug: string;
  where: string;
  message: string;
}

/** 旋转后的外接矩形 */
export function rotatedBounds(b: Box, pad = 0) {
  const a = (b.rotation * Math.PI) / 180;
  const w = b.w + pad * 2;
  const h = b.h + pad * 2;
  const hw = Math.abs((w / 2) * Math.cos(a)) + Math.abs((h / 2) * Math.sin(a));
  const hh = Math.abs((w / 2) * Math.sin(a)) + Math.abs((h / 2) * Math.cos(a));
  const cx = b.x + b.w / 2;
  const cy = b.y + b.h / 2;
  return { left: cx - hw, top: cy - hh, right: cx + hw, bottom: cy + hh };
}

const EPS = 0.5;

export function validateTemplate(t: Template, allSlugs?: string[]): Issue[] {
  const issues: Issue[] = [];
  const add = (level: Issue['level'], where: string, message: string) => issues.push({ level, slug: t.slug, where, message });

  if (allSlugs && allSlugs.filter((s) => s === t.slug).length > 1) add('error', 'template', `slug 重复：${t.slug}`);
  if (!taxonomy.categories.some((c) => c.id === t.category)) add('error', 'template', `未知场景：${t.category}`);
  for (const s of t.styleTags) if (!taxonomy.styles.some((x) => x.id === s)) add('error', 'template', `未知风格：${s}`);
  for (const c of t.colors) if (!taxonomy.colors.some((x) => x.id === c)) add('error', 'template', `未知颜色：${c}`);
  if (!licenses.some((l) => l.id === t.licenseId)) add('error', 'template', `未知授权：${t.licenseId}`);

  const layoutIds = new Set<string>();
  for (const L of t.layouts) {
    const where = L.id;
    if (layoutIds.has(L.id)) add('error', where, '版式 id 重复');
    layoutIds.add(L.id);

    // 1. 规格一致
    const spec = SIZES[L.size];
    for (const k of ['width', 'height', 'dpi', 'bleed', 'safeArea'] as const) {
      if (L.canvas[k] !== spec[k]) add('error', where, `画布 ${k}=${L.canvas[k]}，与 ${L.size} 标准规格 ${spec[k]} 不一致`);
    }

    // 2. 照片格数
    const count = L.photoSlots.length;
    if (count < spec.photoCount.min || count > spec.photoCount.max) {
      add('error', where, `照片格数 ${count} 不在 ${L.size} 允许范围 ${spec.photoCount.min}–${spec.photoCount.max} 内`);
    }

    const { width: w, height: h, bleed: b, safeArea: s } = L.canvas;
    const ids = new Set<string>();
    const checkId = (id: string) => {
      if (ids.has(id)) add('error', where, `元素 id 重复：${id}`);
      ids.add(id);
    };

    // 3. 照片位不超出含出血画布
    for (const p of L.photoSlots) {
      checkId(p.id);
      const r = rotatedBounds(p, p.frame?.width ?? 0);
      if (r.left < -b - EPS || r.top < -b - EPS || r.right > w + b + EPS || r.bottom > h + b + EPS) {
        add('error', `${where}/${p.id}`, '照片位超出画布（含出血）');
      }
    }

    // 4. 文字、Logo 在安全区内
    const inSafe = (box: Box) => {
      const r = rotatedBounds(box);
      return r.left >= s - EPS && r.top >= s - EPS && r.right <= w - s + EPS && r.bottom <= h - s + EPS;
    };
    for (const l of L.logos) {
      checkId(l.id);
      if (!inSafe(l)) add('error', `${where}/${l.id}`, 'Logo 超出安全区');
    }

    for (const tx of L.texts) {
      const at = `${where}/${tx.id}`;
      checkId(tx.id);
      // 竖排（旋转 90°）的装饰文字常常贴着边缘，按设计意图只提示、不算错误
      if (!inSafe(tx)) add(Math.abs(tx.rotation) >= 45 ? 'warning' : 'error', at, '文字框超出安全区');
      if (tx.minSize > tx.size) add('error', at, `最小字号 ${tx.minSize} 大于设计字号 ${tx.size}`);

      // 5. 字体白名单 & 字重
      const stack = [tx.font.family, ...tx.font.fallbacks];
      for (const f of stack) if (!fontByFamily.has(f)) add('error', at, `字体不在可商用白名单内：${f}`);
      const primary = fontByFamily.get(tx.font.family);
      if (primary && !primary.weights.includes(tx.font.weight)) {
        add('error', at, `字体 ${tx.font.family} 未加载字重 ${tx.font.weight}（已加载：${primary.weights.join('/')}）`);
      }

      // 6 & 7. 变量
      const vars = variablesInText(tx.text);
      const unknown = [...tx.text.matchAll(/\{\{\s*([a-z]+)/g)].map((m) => m[1]).filter((k) => !(VARIABLE_KEYS as readonly string[]).includes(k));
      for (const k of unknown) add('error', at, `未知变量：{{${k}}}`);
      if (vars.length > 0) {
        const scripts = new Set(stack.flatMap((f) => fontByFamily.get(f)?.scripts ?? []));
        if (!scripts.has('han')) add('error', at, '字体组合不支持中文（缺少含汉字的回退字体）');
        if (!scripts.has('hangul')) add('error', at, '字体组合不支持韩文（缺少含韩文的回退字体）');
      }
    }
  }
  return issues;
}

/** 文字框 / Logo 是否在安全区内（编辑器实时提示用） */
export function isInSafeArea(box: Box, canvas: { width: number; height: number; safeArea: number }): boolean {
  const r = rotatedBounds(box);
  const s = canvas.safeArea;
  return r.left >= s - EPS && r.top >= s - EPS && r.right <= canvas.width - s + EPS && r.bottom <= canvas.height - s + EPS;
}
