/**
 * 模板数据的 zod 校验规则。
 * 本地 JSON、后台上传、以后从数据库读出的数据，都过这一道校验，保证结构一致。
 * 这里只校验"形状"；业务规则（越界、字体白名单、规格一致）见 src/lib/validate.ts。
 */
import { z } from 'zod';
import { LOCALES, SIZE_IDS, TEXT_ROLES } from '../types/template';

const hexColor = z.string().regex(/^#([0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/, '颜色须为 #RRGGBB 或 #RRGGBBAA');
const sitePath = z.string().startsWith('/', '须为站内路径（以 / 开头）');

export const i18nTextSchema = z.object({
  zh: z.string().min(1),
  ko: z.string().min(1),
  en: z.string().min(1),
});

const localeRecord = (v: z.ZodType<string>) =>
  z.object(Object.fromEntries(LOCALES.map((l) => [l, v])) as Record<(typeof LOCALES)[number], z.ZodType<string>>);

const boxShape = {
  x: z.number(),
  y: z.number(),
  w: z.number().positive(),
  h: z.number().positive(),
  rotation: z.number().min(-180).max(180),
};

export const photoSlotSchema = z.object({
  ...boxShape,
  id: z.string().min(1),
  frame: z
    .object({ color: hexColor, width: z.number().min(0), radius: z.number().min(0) })
    .optional(),
});

export const logoSlotSchema = z.object({
  ...boxShape,
  id: z.string().min(1),
  fit: z.literal('contain'),
});

export const textBoxSchema = z.object({
  ...boxShape,
  id: z.string().min(1),
  role: z.enum(TEXT_ROLES),
  text: z.string().min(1),
  font: z.object({
    family: z.string().min(1),
    fallbacks: z.array(z.string().min(1)),
    weight: z.number().int().min(100).max(900),
    italic: z.boolean().optional(),
  }),
  size: z.number().positive(),
  minSize: z.number().positive(),
  color: hexColor,
  align: z.enum(['left', 'center', 'right']),
  letterSpacing: z.number().optional(),
  lineHeight: z.number().positive().optional(),
  maxLines: z.number().int().min(1).max(6).optional(),
  uppercase: z.boolean().optional(),
  autoFit: z.boolean(),
});

export const layoutSchema = z.object({
  id: z.string().min(1),
  size: z.enum(SIZE_IDS),
  canvas: z.object({
    width: z.number().int().positive(),
    height: z.number().int().positive(),
    dpi: z.number().int().positive(),
    bleed: z.number().int().min(0),
    safeArea: z.number().int().min(0),
  }),
  background: z.discriminatedUnion('type', [
    z.object({ type: z.literal('color'), color: hexColor }),
    z.object({ type: z.literal('image'), src: sitePath }),
  ]),
  overlay: z.object({ src: sitePath }).optional(),
  photoSlots: z.array(photoSlotSchema),
  texts: z.array(textBoxSchema),
  logos: z.array(logoSlotSchema),
  assets: z.object({
    thumbnail: sitePath,
    sample: localeRecord(sitePath),
    preview: localeRecord(sitePath),
  }),
});

export const templateSchema = z.object({
  id: z.uuid(),
  slug: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'slug 只能包含小写字母、数字和连字符'),
  name: i18nTextSchema,
  category: z.string().min(1),
  styleTags: z.array(z.string().min(1)).min(1),
  colors: z.array(z.string().min(1)).min(1),
  licenseId: z.string().min(1),
  version: z.number().int().positive(),
  author: z.string().min(1),
  status: z.enum(['draft', 'review', 'published']),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
  series: z.string().regex(/^[a-z0-9-]+$/).optional(),
  layouts: z.array(layoutSchema).min(1),
  importInfo: z
    .object({
      source: z.string(),
      sourcePath: z.string(),
      flags: z.array(z.string()),
      restricted: z.boolean(),
      importedAt: z.iso.datetime(),
      layers: z.array(z.object({ path: z.string(), name: z.string(), depth: z.number(), kind: z.enum(['image', 'group', 'text', 'photo']), thumb: z.string().nullable(), hiddenInPsd: z.boolean() })),
      hiddenLayers: z.array(z.string()),
    })
    .optional(),
});

export type TemplateInput = z.input<typeof templateSchema>;
