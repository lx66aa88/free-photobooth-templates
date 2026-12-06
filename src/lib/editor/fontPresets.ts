/**
 * 编辑器里的字体选项：每个选项 = 一个拉丁主字体 + 中/韩回退字体（全部在可商用白名单内）。
 * 用户只选“字体风格”，中韩英混排由回退字体自动处理。
 */
import type { FontSpec, I18nText } from '../types/template';

export interface FontPreset {
  id: string;
  label: I18nText;
  family: string;
  fallbacks: string[];
  weights: number[];
}

export const FONT_PRESETS: FontPreset[] = [
  { id: 'serif', label: { zh: '优雅衬线', ko: '우아한 세리프', en: 'Elegant serif' }, family: 'Cormorant Garamond', fallbacks: ['Noto Serif SC', 'Noto Serif KR'], weights: [400, 600] },
  { id: 'display', label: { zh: '复古标题', ko: '클래식 디스플레이', en: 'Classic display' }, family: 'Playfair Display', fallbacks: ['Noto Serif SC', 'Noto Serif KR'], weights: [400, 700] },
  { id: 'script', label: { zh: '花体', ko: '스크립트', en: 'Script' }, family: 'Great Vibes', fallbacks: ['Ma Shan Zheng', 'Gowun Batang'], weights: [400] },
  { id: 'sans', label: { zh: '现代无衬线', ko: '모던 산세리프', en: 'Modern sans' }, family: 'Montserrat', fallbacks: ['Noto Sans SC', 'Noto Sans KR'], weights: [300, 500] },
  { id: 'mono', label: { zh: '打字机', ko: '타자기', en: 'Typewriter' }, family: 'Courier Prime', fallbacks: ['Noto Sans SC', 'Noto Sans KR'], weights: [400, 700] },
  { id: 'hand', label: { zh: '手写', ko: '손글씨', en: 'Handwritten' }, family: 'Caveat', fallbacks: ['Nanum Pen Script', 'Ma Shan Zheng'], weights: [600] },
  { id: 'kserif', label: { zh: '韩式明朝', ko: '고운 바탕', en: 'Korean serif' }, family: 'Gowun Batang', fallbacks: ['Noto Serif SC'], weights: [400, 700] },
  { id: 'cn', label: { zh: '思源宋体', ko: '노토 세리프', en: 'Noto Serif' }, family: 'Noto Serif SC', fallbacks: ['Noto Serif KR'], weights: [400, 600, 900] },
  { id: 'cute', label: { zh: '可爱手写', ko: '귀여운 손글씨', en: 'Cute hand' }, family: 'ZCOOL KuaiLe', fallbacks: ['Nanum Pen Script'], weights: [400] },
  { id: 'brush', label: { zh: '书法', ko: '붓글씨', en: 'Brush' }, family: 'Ma Shan Zheng', fallbacks: ['Noto Serif KR'], weights: [400] },
];

export const presetOf = (font: FontSpec) => FONT_PRESETS.find((p) => p.family === font.family);

/** 换字体风格：字重取该字体已加载的最接近值 */
export function applyPreset(font: FontSpec, preset: FontPreset): FontSpec {
  const weight = preset.weights.reduce((best, w) => (Math.abs(w - font.weight) < Math.abs(best - font.weight) ? w : best), preset.weights[0]);
  return { family: preset.family, fallbacks: preset.fallbacks, weight, italic: false };
}
