/**
 * data/*.json 字典的类型化入口。前后端都可以引用（体积很小）。
 */
import taxonomyJson from '../../data/taxonomy.json';
import fontsJson from '../../data/fonts.json';
import licensesJson from '../../data/licenses.json';
import variablesJson from '../../data/variables.json';
import type {
  CategoryId,
  FontDef,
  LicenseDef,
  Locale,
  Taxonomy,
  VariableDef,
  VariableKey,
  VariableValues,
} from './types/template';

export const taxonomy = taxonomyJson as unknown as Taxonomy;
export const fonts = fontsJson.fonts as FontDef[];
export const licenses = licensesJson.licenses as LicenseDef[];
export const variableDefs = variablesJson.variables as VariableDef[];

type SampleTable = Record<Locale, Partial<Record<VariableKey, string>>>;
const samples = variablesJson.samples as unknown as {
  default: SampleTable;
  byCategory: Record<string, Partial<SampleTable>>;
};

/** 按字体族名查白名单 */
export const fontByFamily = new Map(fonts.map((f) => [f.family, f]));

/** 某语言、某场景下的示例变量值（卡片悬停效果图、详情页初始值都用它） */
export function sampleValues(locale: Locale, category?: CategoryId): VariableValues {
  return {
    ...samples.default[locale],
    ...(category ? samples.byCategory[category]?.[locale] : undefined),
  };
}

export function licenseById(id: string): LicenseDef | undefined {
  return licenses.find((l) => l.id === id);
}
