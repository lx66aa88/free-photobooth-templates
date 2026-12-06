/**
 * 生成 24 个原创示例模板：6 种风格 × 2 套配色 × 2 个场景，每个模板含 2×6 和 4×6 两个版式（共 48 个版式）。
 *
 * 输出：
 *   data/templates/{slug}.json                     模板数据
 *   public/templates/{slug}/{size}/background.svg   背景（矢量，300dpi 下依然清晰）
 *   public/templates/{slug}/{size}/overlay.svg      前景层（部分风格才有）
 *   public/samples/photos/*.svg                     示例照片插画
 *   data/sample-photos.json                         场景 → 示例照片列表
 *
 * 运行：npm run gen
 * 缩略图/效果图另由 npm run assets 生成（需要浏览器渲染）。
 */
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { taxonomy } from '../src/lib/dictionaries';
import { templateSchema } from '../src/lib/schema/template';
import { SIZES, canvasFor } from '../src/lib/sizes';
import { LOCALES, type I18nText, type Layout, type Template } from '../src/lib/types/template';
import { seeded, uuidFromSlug, type StyleDef } from './samples/kit';
import { buildSamplePhotos } from './samples/photos';
import { chinese } from './samples/styles/chinese';
import { film } from './samples/styles/film';
import { korean } from './samples/styles/korean';
import { minimal } from './samples/styles/minimal';
import { scrapbook } from './samples/styles/scrapbook';
import { vintage } from './samples/styles/vintage';

const ROOT = join(__dirname, '..');
const DATA_DIR = join(ROOT, 'data/templates');
const PUBLIC_DIR = join(ROOT, 'public');
/** 示例模板的作者标记：重新生成时只清理带这个标记的文件，不会误删以后上传的真实模板 */
const AUTHOR = 'sample-generator';

const STYLES: StyleDef[] = [minimal, vintage, film, scrapbook, korean, chinese];
const SIZES_TO_MAKE = ['2x6', '4x6'] as const;

const sceneLabel = (id: string): I18nText => {
  const c = taxonomy.categories.find((x) => x.id === id);
  if (!c) throw new Error(`未知场景：${id}`);
  return c.label;
};

function clean() {
  mkdirSync(DATA_DIR, { recursive: true });
  for (const f of readdirSync(DATA_DIR).filter((x) => x.endsWith('.json'))) {
    const t = JSON.parse(readFileSync(join(DATA_DIR, f), 'utf8'));
    if (t.author === AUTHOR) {
      rmSync(join(DATA_DIR, f));
      rmSync(join(PUBLIC_DIR, 'templates', t.slug), { recursive: true, force: true });
    }
  }
}

function writeFile(path: string, content: string) {
  mkdirSync(join(path, '..'), { recursive: true });
  writeFileSync(path, content);
}

function main() {
  clean();

  // 示例照片
  const photos = buildSamplePhotos();
  for (const [file, svg] of Object.entries(photos.files)) writeFile(join(PUBLIC_DIR, 'samples/photos', file), svg);
  writeFile(join(ROOT, 'data/sample-photos.json'), JSON.stringify(photos.byCategory, null, 2) + '\n');

  const base = Date.parse('2026-11-18T09:00:00Z');
  let index = 0;
  const made: Template[] = [];

  STYLES.forEach((style) => {
    style.palettes.forEach((palette) => {
      style.scenes.forEach((scene) => {
        const slug = `${style.id}-${scene}-${palette.id}`;
        const rand = seeded(slug);

        const layouts: Layout[] = SIZES_TO_MAKE.map((size) => {
          const spec = SIZES[size];
          const out = style.design({ size, w: spec.width, h: spec.height, bleed: spec.bleed, safe: spec.safeArea, scene, p: palette, rand });
          const dir = `/templates/${slug}/${size}`;
          writeFile(join(PUBLIC_DIR, dir, 'background.svg'), out.background);
          if (out.overlay) writeFile(join(PUBLIC_DIR, dir, 'overlay.svg'), out.overlay);

          const roleCount: Record<string, number> = {};
          return {
            id: `${slug}-${size}`,
            size,
            canvas: canvasFor(size),
            background: { type: 'image', src: `${dir}/background.svg` },
            ...(out.overlay ? { overlay: { src: `${dir}/overlay.svg` } } : {}),
            photoSlots: out.photos.map((p, i) => ({ id: `photo-${i + 1}`, ...p })),
            texts: out.texts.map((t) => {
              roleCount[t.role] = (roleCount[t.role] ?? 0) + 1;
              return { id: `${t.role}-${roleCount[t.role]}`, ...t };
            }),
            logos: out.logos.map((l, i) => ({ id: `logo-${i + 1}`, ...l })),
            assets: {
              thumbnail: `${dir}/thumb.webp`,
              sample: Object.fromEntries(LOCALES.map((l) => [l, `${dir}/sample-${l}.webp`])) as Record<(typeof LOCALES)[number], string>,
              preview: Object.fromEntries(LOCALES.map((l) => [l, `${dir}/preview-${l}.webp`])) as Record<(typeof LOCALES)[number], string>,
            },
          } satisfies Layout;
        });

        const label = sceneLabel(scene);
        const created = new Date(base - index * 36 * 3600 * 1000).toISOString();
        const template: Template = {
          id: uuidFromSlug(slug),
          slug,
          name: { zh: `${palette.name.zh} · ${label.zh}`, ko: `${palette.name.ko} · ${label.ko}`, en: `${palette.name.en} · ${label.en}` },
          category: scene,
          styleTags: [style.id],
          colors: palette.colors,
          licenseId: 'mit',
          version: 1,
          author: AUTHOR,
          status: 'published',
          createdAt: created,
          updatedAt: created,
          layouts,
        };

        // 结构校验：生成器自己产出的数据也必须过 schema
        templateSchema.parse(template);
        writeFile(join(DATA_DIR, `${slug}.json`), JSON.stringify(template, null, 2) + '\n');
        made.push(template);
        index++;
      });
    });
  });

  console.log(`✔ 已生成 ${made.length} 个模板（${made.length * SIZES_TO_MAKE.length} 个版式）`);
  const byCat = made.reduce<Record<string, number>>((acc, t) => ((acc[t.category] = (acc[t.category] ?? 0) + 1), acc), {});
  console.log('  按场景：', byCat);
}

main();
