/**
 * 字体：中韩英混排的回退顺序 + 浏览器端按需加载。
 *
 * 为什么要重新排序回退字体：
 *   思源宋体 KR 也带汉字（韩文汉字字形），如果中文名字先命中 KR 字体，
 *   简体字会出现“一半 KR 字形、一半 SC 字形”的情况。所以按文字内容决定：
 *   含韩文 → 韩文字体优先；只含汉字 → 不带韩文的中文字体优先。
 *   纯拉丁字体（如 Cormorant Garamond）始终排在最前，负责英文字母。
 */
import { fontByFamily } from '../dictionaries';
import { ensureFontCss } from './template-fonts';
import type { FontSpec } from '../types/template';

const HANGUL = /[ᄀ-ᇿ㄰-㆏가-힯]/;
const HAN = /[㐀-鿿豈-﫿]/;

export const hasHangul = (s: string) => HANGUL.test(s);
export const hasHan = (s: string) => HAN.test(s);
export const hasCJK = (s: string) => hasHangul(s) || hasHan(s);

/** 根据实际文字，得到最终的字体族顺序 */
export function resolveFontStack(font: FontSpec, text: string): string[] {
  const all = [font.family, ...font.fallbacks];
  const scriptsOf = (f: string) => fontByFamily.get(f)?.scripts ?? ['latin'];
  const isCJKFont = (f: string) => scriptsOf(f).some((s) => s !== 'latin');

  const latinOnly = all.filter((f) => !isCJKFont(f));
  const cjk = all.filter(isCJKFont);

  // 分数越高越靠前；sort 是稳定排序，同分保持模板里写的顺序
  const score = (f: string) => {
    const s = scriptsOf(f);
    if (hasHangul(text)) return s.includes('hangul') ? 1 : 0;
    if (hasHan(text)) return s.includes('han') && !s.includes('hangul') ? 2 : s.includes('han') ? 1 : 0;
    return 0;
  };
  cjk.sort((a, b) => score(b) - score(a));
  return [...latinOnly, ...cjk];
}

/** 转成 CSS / Canvas 能用的 font-family 字符串 */
export const toCssFamily = (stack: string[]) => stack.map((f) => `"${f}"`).join(', ');

/**
 * 在浏览器里加载渲染所需的字形（@fontsource 按 unicode-range 切片，
 * 只会下载这段文字实际用到的那几片）。必须在 Fabric 测量文字之前完成。
 */
export async function loadFontsFor(items: { stack: string[]; weight: number; italic?: boolean; text: string }[]) {
  if (typeof document === 'undefined' || !document.fonts) return;
  // 1) 并行声明用到的字体（按需加载对应的 @font-face CSS）
  await Promise.all(items.flatMap((it) => it.stack.map((family) => ensureFontCss(family, it.weight))));
  // 2) 再加载这段文字实际需要的字形分片
  await Promise.all(
    items.flatMap((it) =>
      it.stack.map((family) => document.fonts.load(`${it.italic ? 'italic ' : ''}${it.weight} 40px "${family}"`, it.text).catch(() => undefined)),
    ),
  );
}
