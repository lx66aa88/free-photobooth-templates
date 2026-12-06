/**
 * 批量名单解析：把粘贴的表格（Excel 复制、CSV、TSV）或上传的 .xlsx / .csv 转成每行的变量值。
 * - 第一行如果是表头（“新郎 / 신랑 / groom”等），按表头对应列；
 * - 没有表头时，按模板变量的固定顺序对应（例如婚礼：新郎、新娘、日期……）。
 * - 日期统一成 YYYY-MM-DD（支持 2026/5/20、2026.5.20、20260520、Excel 日期）；无法识别时原样保留。
 */
import Papa from 'papaparse';
import { variableDefs } from '../dictionaries';
import { VARIABLE_KEYS, type VariableKey, type VariableValues } from '../types/template';

/** 各变量可识别的表头写法（三语 + 常见说法） */
const HEADER_ALIASES: Partial<Record<VariableKey, string[]>> = {
  groom: ['新郎', '신랑', 'groom', 'husband'],
  bride: ['新娘', '신부', 'bride', 'wife'],
  name: ['名字', '姓名', '主角', '이름', '성함', 'name'],
  title: ['标题', '活动', '행사', '제목', 'title', 'event'],
  date: ['日期', '날짜', '일자', 'date'],
  venue: ['场地', '地点', '장소', 'venue', 'place', 'location'],
  message: ['寄语', '祝福', '文字', '문구', '메시지', 'message', 'text'],
  studio: ['商家', '店名', '업체', '업체명', 'studio', 'company', 'business'],
};

const norm = (s: string) => s.toLowerCase().replace(/[\s_\-:：]/g, '');

function headerKey(cell: string): VariableKey | null {
  const c = norm(cell);
  if (!c) return null;
  for (const k of VARIABLE_KEYS) {
    const def = variableDefs.find((d) => d.key === k);
    const names = [k, ...(HEADER_ALIASES[k] ?? []), ...(def ? Object.values(def.label) : [])].map(norm);
    if (names.includes(c)) return k;
  }
  return null;
}

/** 日期标准化 */
export function normalizeDate(v: string): string {
  const s = v.trim();
  let m = /^(\d{4})[./\-年](\d{1,2})[./\-月](\d{1,2})日?$/.exec(s);
  if (!m) m = /^(\d{4})(\d{2})(\d{2})$/.exec(s);
  if (!m) return s;
  const [, y, mo, d] = m;
  return `${y}-${mo.padStart(2, '0')}-${d.padStart(2, '0')}`;
}

const cellToString = (c: unknown): string => {
  if (c === null || c === undefined) return '';
  if (c instanceof Date) return `${c.getFullYear()}-${String(c.getMonth() + 1).padStart(2, '0')}-${String(c.getDate()).padStart(2, '0')}`;
  return String(c).trim();
};

export interface MappedTable {
  rows: VariableValues[];
  /** 识别到的列 → 变量（null = 忽略的列） */
  columns: (VariableKey | null)[];
  hasHeader: boolean;
}

/** 表格（二维数组）→ 每行的变量值 */
export function mapTable(table: unknown[][], keys: VariableKey[]): MappedTable {
  const cells = table.map((r) => r.map(cellToString)).filter((r) => r.some((c) => c));
  if (!cells.length) return { rows: [], columns: [], hasHeader: false };
  const headerGuess = cells[0].map(headerKey);
  const hasHeader = headerGuess.some((k) => k && keys.includes(k));
  const columns = hasHeader ? headerGuess.map((k) => (k && keys.includes(k) ? k : null)) : cells[0].map((_, i) => keys[i] ?? null);
  const rows = (hasHeader ? cells.slice(1) : cells).map((r) => {
    const v: VariableValues = {};
    columns.forEach((k, i) => {
      if (k && r[i]) v[k] = k === 'date' ? normalizeDate(r[i]) : r[i];
    });
    return v;
  });
  return { rows: rows.filter((r) => Object.keys(r).length > 0), columns, hasHeader };
}

/** 粘贴的文字 → 表格（自动识别 Tab / 逗号 / 分号分隔） */
export function parsePasted(text: string): string[][] {
  const res = Papa.parse<string[]>(text.trim(), { skipEmptyLines: true, delimitersToGuess: ['\t', ',', ';', '|'] });
  return res.data;
}

/** 上传文件 → 表格（.xlsx 读第一个工作表；其他按文本解析） */
export async function parseFile(file: File): Promise<unknown[][]> {
  if (/\.xlsx$/i.test(file.name)) {
    const { readSheet } = await import('read-excel-file/browser');
    return (await readSheet(file)) as unknown[][];
  }
  return parsePasted(await file.text());
}

/** 示例名单 CSV（带 BOM，Excel 直接打开不乱码） */
export function sampleCsv(keys: VariableKey[], labels: Record<string, string>, samples: VariableValues[]): string {
  const csv = Papa.unparse({ fields: keys.map((k) => labels[k] ?? k), data: samples.map((s) => keys.map((k) => s[k] ?? '')) });
  return `﻿${csv}`;
}
