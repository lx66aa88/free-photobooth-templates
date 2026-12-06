/**
 * 变量替换（纯函数，前后端通用）。
 * 文字里写 {{groom}}、{{date|dot}} 这样的占位符，渲染时替换成用户填写的值。
 */
import { VARIABLE_KEYS } from '../types/template';
import type { Layout, Locale, Template, VariableKey, VariableValues } from '../types/template';

/** 匹配 {{key}} 或 {{key|格式}} */
const TOKEN = /\{\{\s*([a-z]+)\s*(?:\|\s*([a-z]+)\s*)?\}\}/g;

const isVariableKey = (k: string): k is VariableKey => (VARIABLE_KEYS as readonly string[]).includes(k);

/** 某段文字里用到的变量 */
export function variablesInText(text: string): VariableKey[] {
  const keys = new Set<VariableKey>();
  for (const m of text.matchAll(TOKEN)) if (isVariableKey(m[1])) keys.add(m[1]);
  return [...keys];
}

/** 某个版式用到的变量（有 Logo 位就包含 logo） */
export function layoutVariables(layout: Layout): VariableKey[] {
  const keys = new Set<VariableKey>();
  for (const t of layout.texts) variablesInText(t.text).forEach((k) => keys.add(k));
  if (layout.logos.length > 0) keys.add('logo');
  return VARIABLE_KEYS.filter((k) => keys.has(k));
}

/** 整个模板（所有版式）用到的变量，按固定顺序返回 —— 一键换名表单和批量 CSV 的列由它决定 */
export function templateVariables(template: Template): VariableKey[] {
  const keys = new Set(template.layouts.flatMap(layoutVariables));
  return VARIABLE_KEYS.filter((k) => keys.has(k));
}

const EN_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/**
 * 日期格式：
 * - dot   2026.05.20（各语言通用）
 * - long  zh 2026年5月20日 / ko 2026년 5월 20일 / en May 20, 2026
 * - upper MAY 20, 2026（适合英文大写排版）
 * - year  2026（只要年份，在 fillText 里处理）
 * 名字类变量可以写 {{groom|initial}}，只取首字母（花体字母组合用）。
 * 用户输入的不是 YYYY-MM-DD 时，原样输出（允许自由写法，如“2026 春”）。
 */
export function formatDate(value: string, format: string | undefined, locale: Locale): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (!m) return value;
  const [, y, mm, dd] = m;
  const month = Number(mm);
  const day = Number(dd);
  switch (format) {
    case 'long':
      if (locale === 'zh') return `${y}年${month}月${day}日`;
      if (locale === 'ko') return `${y}년 ${month}월 ${day}일`;
      return `${EN_MONTHS[month - 1]} ${day}, ${y}`;
    case 'upper':
      return `${EN_MONTHS[month - 1]} ${day}, ${y}`.toUpperCase();
    case 'dot':
    default:
      return `${y}.${mm}.${dd}`;
  }
}

/** 首尾残留的连接符（某个变量留空时，避免出现 “Daniel &” 这种情况） */
const DANGLING = /^[\s&·|,+\-–—/]+|[\s&·|,+\-–—/]+$/g;

/** 名字首字母（花体字母组合用）：拉丁字母取首字母大写，中文/韩文取第一个字 */
function initialOf(value: string): string {
  const first = [...value.trim()][0] ?? '';
  return first.toUpperCase();
}

/** 把文字里的变量替换成实际值 */
export function fillText(text: string, values: VariableValues, locale: Locale): string {
  const filled = text.replace(TOKEN, (_, key: string, fmt?: string) => {
    if (!isVariableKey(key) || key === 'logo') return '';
    const v = values[key]?.trim() ?? '';
    if (!v) return '';
    if (key === 'date') return fmt === 'year' ? (/^(\d{4})/.exec(v)?.[1] ?? v) : formatDate(v, fmt, locale);
    return fmt === 'initial' ? initialOf(v) : v;
  });
  return filled.replace(/\s{2,}/g, ' ').replace(DANGLING, '');
}
