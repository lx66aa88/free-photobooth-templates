/**
 * 批量导入 PSD 模板为“待审核”草稿。
 *
 * 运行：npm run import:psd -- "<PSD 文件夹路径>"
 *      已导入的会自动跳过（断点续传）；要全部重新导入：IMPORT_FORCE=1 npm run import:psd -- ...
 *      只导入部分（第二个参数是匹配路径的正则）：npm run import:psd -- "<PSD 文件夹路径>" "^(39|09|125)"
 *
 * 每个 PSD → 一个模板（一个版式）：
 * 1. 背景：按图层重新合成，不画文字图层、照片占位框（“矩形/照片”图层）及剪切在它上面的示例照片；
 *    支持图层混合模式、蒙版、剪切蒙版；图层效果（阴影、描边）暂不支持，会在问题清单里提示。
 *    再缩放到网站规格（如 4×6 = 1200×1800），四边补 3mm 出血（边缘像素延伸）。
 * 2. 照片位：优先用“矩形/照片”图层的位置；没有时用背景上的透明区域自动识别。
 * 3. 文字：日期 → {{date}}，新人名字 → {{groom}} & {{bride}}，单个名字 → {{name}}，其余保留原文；
 *    字体换成可商用白名单里风格最接近的字体。
 * 4. 场景 / 风格 / 颜色按文件夹名判断；涉及第三方角色或机构标识的模板标记为“仅限自用”，不能上架。
 *
 * 输出（都不提交到 git，草稿里可能残留客户信息，需在后台审核后才上架）：
 *   data/imported/{slug}.json             草稿模板
 *   public/imported/{slug}/{size}/background.png
 *   data/imported/_report.json            导入报告（成功、跳过、失败及原因）
 * 源文件只读取，不会被修改。
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { createHash } from 'node:crypto';
import { readPsd } from 'ag-psd';
import { taxonomy } from '../src/lib/dictionaries';
import {
  CAT_RULES, COLOR_RULES, RESTRICTED, STYLE_RULES, area, compositePsd, designSlots, dominantColor, flatBoxes, initPsdCanvas, listLayers, newCanvas, opaqueRectLayers, sizeFor, textBoxFrom, toBackground, transparentHoles, uuidFrom,
} from '../src/lib/import/psd-core';
import { templateSchema } from '../src/lib/schema/template';
import { canvasFor } from '../src/lib/sizes';
import type { Layer } from 'ag-psd';
import type { Layout, PhotoSlot, Template, TextBox } from '../src/lib/types/template';
import { validateTemplate } from '../src/lib/validate';

initPsdCanvas();

const ROOT = join(__dirname, '..');
const SRC = process.argv[2];
if (!SRC) {
  console.error('用法：npm run import:psd -- "<PSD 文件夹路径>" [只导入匹配的路径（正则）]');
  process.exit(1);
}
const OUT_JSON = join(ROOT, 'data/imported');
const OUT_IMG = join(ROOT, 'public/imported');
const MAX_BYTES = 80e6;
const FILTER = process.argv[3] ? new RegExp(process.argv[3]) : null;
/** 展示用的拼图，不是模板 */
const SKIP_DIR = /展示/;

/* ───────────────────────── 主流程 ───────────────────────── */

function listPsds(dir: string): string[] {
  const out: string[] = [];
  for (const f of readdirSync(dir)) {
    const p = join(dir, f);
    const st = statSync(p);
    if (st.isDirectory()) {
      if (!SKIP_DIR.test(f)) out.push(...listPsds(p));
    } else if (/\.psd$/i.test(f)) out.push(p);
  }
  return out.sort((a, b) => a.localeCompare(b, 'zh'));
}

function cleanName(folder: string) {
  return folder.replace(/^\d+\s*/, '').replace(/[_\s]*\d{1,6}[、.·_-]\d{1,2}(?:\s*\d+)?$/, '').replace(/_+$/, '').trim();
}

function main() {
  mkdirSync(OUT_JSON, { recursive: true });
  mkdirSync(OUT_IMG, { recursive: true });
  const files = listPsds(SRC).filter((f) => !FILTER || FILTER.test(relative(SRC, f)));
  const report = { source: SRC, total: files.length, imported: 0, restricted: 0, resumed: 0, skipped: [] as string[], failed: [] as string[] };
  const variantCount = new Map<string, number>();
  const started = Date.now();

  files.forEach((file, i) => {
    const rel = relative(SRC, file);
    const folder = rel.split('/')[0];
    const num = (/^(\d+)/.exec(folder)?.[1] ?? createHash('md5').update(folder).digest('hex').slice(0, 6)).padStart(3, '0');
    try {
      if (statSync(file).size > MAX_BYTES) {
        report.skipped.push(`${rel}：文件超过 80MB（多为展示拼图）`);
        return;
      }
      // 断点续传：这个 PSD 已经导入过（同一个 slug、同一个源文件）就跳过，保留后台里做过的修改
      const nextV = (variantCount.get(folder) ?? 0) + 1;
      const existing = join(OUT_JSON, `p${num}-${nextV}.json`);
      // 之前导入过的同一个文件：重新导入时保留人工确认过的名称、场景、风格和颜色
      const prev = existsSync(existing) ? (JSON.parse(readFileSync(existing, 'utf8')) as Template) : undefined;
      const same = prev?.importInfo?.source === rel ? prev : undefined;
      if (!process.env.IMPORT_FORCE && same) {
        // IMPORT_FIX_SLOTS=1：只重新处理“打印版式但原稿没有照片位”的草稿（含之前自动补的），其余保持不变
        const autoFixed = /示例照片|纯色占位块|自动设计/.test(same.importInfo?.flags.join() ?? '');
        const keep = !process.env.IMPORT_FIX_SLOTS || same.layouts[0].size === 'welcome' || (same.layouts[0].photoSlots.length > 0 && !autoFixed);
        if (keep) {
          variantCount.set(folder, nextV);
          report.imported++;
          if (same.importInfo?.restricted) report.restricted++;
          report.resumed++;
          return;
        }
      }
      const psd = readPsd(readFileSync(file), { skipCompositeImageData: true, skipThumbnail: true });
      const size = sizeFor(psd.width, psd.height);
      if (!size) {
        report.skipped.push(`${rel}：尺寸 ${psd.width}×${psd.height} 不属于 2×6 / 4×6 / 6×4 / 5×5 / 欢迎屏`);
        return;
      }
      const first = compositePsd(psd);
      let composite = first.composite;
      const c = first.c;
      const flags = c.flags;
      let hiddenLayers: string[] = [];
      let framed = false;

      const spec = canvasFor(size);
      const s = spec.width / psd.width;
      const category = CAT_RULES.find(([re]) => re.test(folder))?.[1] ?? 'wedding';
      if (!CAT_RULES.some(([re]) => re.test(folder))) flags.add('场景按默认“婚礼”设置，请确认');
      const styles = [...new Set(STYLE_RULES.filter(([re]) => re.test(folder)).map(([, id]) => id))];
      const colorsByName = [...new Set(COLOR_RULES.filter(([re]) => re.test(folder)).map(([, id]) => id))];
      const colors = colorsByName.length ? colorsByName : [dominantColor(composite)];

      // 照片位
      let rects = c.slots.map((l) => ({ x: (l.left ?? 0) * s, y: (l.top ?? 0) * s, w: area(l) ? ((l.right ?? 0) - (l.left ?? 0)) * s : 0, h: ((l.bottom ?? 0) - (l.top ?? 0)) * s }));
      if (!rects.length) {
        rects = transparentHoles(composite).map((r) => ({ x: r.x * s, y: r.y * s, w: r.w * s, h: r.h * s }));
        if (rects.length) flags.add('照片位是按背景透明区域自动识别的，请核对位置');
      }
      const print = size !== 'welcome'; // 欢迎屏本来就不放照片
      if (!rects.length && print) {
        // ① PSD 里直接放了示例照片 / 占位块：从背景里去掉，位置作为照片位（也避免把原客户照片发布出去）
        const layers = opaqueRectLayers(psd);
        if (layers.length) {
          hiddenLayers = layers.map((l) => l.path);
          ({ composite } = compositePsd(psd, hiddenLayers));
          // 去掉照片后如果露出了相框里的透明窗口，按窗口定位更准
          const holes = transparentHoles(composite);
          rects = (holes.length ? holes : layers).map((r) => ({ x: r.x * s, y: r.y * s, w: r.w * s, h: r.h * s }));
          flags.add('照片位按 PSD 里的示例照片 / 占位图层识别，并已从背景中去掉');
        }
      }
      if (!rects.length && print) {
        // ② 背景上画好的纯色占位块（灰色、白色等）
        rects = flatBoxes(composite).map((r) => ({ x: r.x * s, y: r.y * s, w: r.w * s, h: r.h * s }));
        if (rects.length) flags.add('照片位按背景上的纯色占位块识别');
      }

      // 文字
      const textLayers: Layer[] = [];
      const collect = (ls: Layer[]) => ls.forEach((l) => (l.text && !l.hidden ? textLayers.push(l) : l.children && !l.hidden && collect(l.children)));
      collect(psd.children ?? []);
      let texts = textLayers.map((l, k) => textBoxFrom(l, s, size, category, k + 1, flags)).filter((x): x is TextBox => !!x);
      if (!textLayers.length) flags.add('没有文字图层（文字可能已合并在图片里）：请检查背景里是否残留原客户的姓名或日期');

      if (!rects.length && print) {
        // ③ 原稿没有照片位：在画面留白处自动设计照片位（避开文字），加白色相框
        const trim = newCanvas(spec.width, spec.height);
        trim.getContext('2d').drawImage(composite, 0, 0, spec.width, spec.height);
        const design = designSlots(trim, size, texts);
        rects = design.rects;
        texts = design.texts;
        framed = rects.length > 0;
        if (framed && design.relayout) flags.add('原稿没有照片位，已自动设计照片位并重新排版（照片在上、文字移到照片下方，带白色相框）');
        else if (framed) flags.add('原稿没有照片位，已按画面留白自动设计照片位（带白色相框）');
      }
      if (!rects.length && print) flags.add('没有识别到照片位，请在后台手动添加');
      const frameW = Math.round(Math.min(spec.width, spec.height) * 0.012);
      const overlap = (a: typeof rects[0], b: typeof rects[0]) => {
        const w = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x), h = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
        return w > 0 && h > 0 ? (w * h) / Math.min(a.w * a.h, b.w * b.h) : 0;
      };
      const photoSlots: PhotoSlot[] = rects
        .filter((r, k) => r.w > 20 && r.h > 20 && !rects.slice(0, k).some((o) => overlap(o, r) > 0.85))
        .slice(0, 8)
        .map((r, k) => ({
          id: `photo-${k + 1}`, x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.w), h: Math.round(r.h), rotation: 0,
          ...(framed ? { frame: { color: '#FFFFFF', width: frameW, radius: 6 } } : {}),
        }));

      const v = (variantCount.get(folder) ?? 0) + 1;
      variantCount.set(folder, v);
      const slug = `p${num}-${v}`;
      const restricted = RESTRICTED.test(folder);
      const dir = `/imported/${slug}/${size}`;
      mkdirSync(join(ROOT, 'public', dir), { recursive: true });
      const layerDir = join(ROOT, 'public/imported', slug, 'layers');
      mkdirSync(layerDir, { recursive: true });
      const layers = listLayers(psd, c, (name, png) => writeFileSync(join(layerDir, name), png));
      writeFileSync(join(ROOT, 'public', dir, 'background.png'), toBackground(composite, size).toBuffer('image/png'));

      const label = (cat: string) => taxonomy.categories.find((x) => x.id === cat)!.label;
      const zh = `${cleanName(folder) || `模板 ${num}`}${v > 1 ? ` · ${v}` : ''}`;
      const layout: Layout = {
        id: `${slug}-${size}`,
        size,
        canvas: spec,
        background: { type: 'image', src: `${dir}/background.png` },
        photoSlots,
        texts,
        logos: [],
        assets: {
          thumbnail: `${dir}/thumb.webp`,
          sample: { zh: `${dir}/sample-zh.webp`, ko: `${dir}/sample-ko.webp`, en: `${dir}/sample-en.webp` },
          preview: { zh: `${dir}/preview-zh.webp`, ko: `${dir}/preview-ko.webp`, en: `${dir}/preview-en.webp` },
        },
      };
      const now = new Date().toISOString();
      const tpl: Template = {
        id: uuidFrom(slug),
        slug,
        name: same?.name ?? { zh, ko: `${label(category).ko} 템플릿 ${num}${v > 1 ? `-${v}` : ''}`, en: `${label(category).en} template ${num}${v > 1 ? `-${v}` : ''}` },
        category: same?.category ?? category,
        styleTags: same?.styleTags ?? (styles.length ? styles : ['minimal']),
        colors: same?.colors ?? colors,
        licenseId: 'mit',
        version: 1,
        author: 'psd-import',
        status: 'review',
        createdAt: statSync(file).mtime.toISOString(),
        updatedAt: now,
        series: `p${num}`,
        layouts: [layout],
        importInfo: { source: rel, sourcePath: file, flags: [], restricted, importedAt: now, layers, hiddenLayers },
      };
      if (!same) flags.add('韩文、英文名称是自动生成的，可在后台修改');
      for (const issue of validateTemplate(tpl)) flags.add(`${issue.where.replace(`${layout.id}/`, '')}：${issue.message}`);
      tpl.importInfo!.flags = [...flags];
      templateSchema.parse(tpl);
      writeFileSync(join(OUT_JSON, `${slug}.json`), JSON.stringify(tpl, null, 2) + '\n');
      report.imported++;
      if (restricted) report.restricted++;
    } catch (e) {
      report.failed.push(`${rel}：${(e as Error).message.slice(0, 120)}`);
    }
    // 每个文件处理完立即回收内存（图层画布占用的是 V8 之外的内存，不主动回收会越积越多，长时间运行会被系统结束）
    (globalThis as { gc?: () => void }).gc?.();
    if ((i + 1) % 20 === 0) console.log(`  ${i + 1}/${files.length}  ${((Date.now() - started) / 1000).toFixed(0)}s`);
  });

  writeFileSync(join(OUT_JSON, '_report.json'), JSON.stringify(report, null, 2) + '\n');
  console.log(`\n✔ 导入完成：共 ${report.total} 个 PSD，导入 ${report.imported} 个（其中仅限自用 ${report.restricted} 个，之前已导入 ${report.resumed} 个），跳过 ${report.skipped.length} 个，失败 ${report.failed.length} 个`);
  console.log(`  报告：${relative(ROOT, join(OUT_JSON, '_report.json'))}`);
}

main();
