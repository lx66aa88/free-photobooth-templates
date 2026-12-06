/**
 * 生成缩略图 / 示例效果图 / 详情预览图（WebP）。
 *
 * 做法：用本机 Chrome（playwright-core，无需额外下载浏览器）打开 /en/dev/render，
 * 调用网站自己的渲染核心逐个出图 —— 缩略图和用户在网站上看到、导出的效果完全一致。
 *
 * 每个版式输出（不含出血，即成品效果）：
 *   thumb.webp            列表缩略图（照片为占位块、英文示例文字），高 640px
 *   sample-{zh,ko,en}.webp 卡片悬停效果图（示例照片 + 各语言示例名字），高 640px
 *   preview-{zh,ko,en}.webp 详情页大图，高 1400px
 *
 * 运行：npm run assets
 *   - 如果 3210 端口没有开发服务器，脚本会自动启动一个，结束后关闭
 *   - 也可以指定已运行的服务器：BASE_URL=http://localhost:3000 npm run assets
 *
 * 批量上架导入的草稿：npm run assets -- --drafts [slug]
 *   - 为 data/imported 里所有“非仅限自用”的模板生成图片（写到 public/imported/{slug}/），并把状态改为已上架
 *   - 发布前请检查背景里没有残留原客户的姓名、日期
 */
import { spawn, type ChildProcess } from 'node:child_process';
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { chromium } from 'playwright-core';
import { LOCALES, type Locale, type Template } from '../src/lib/types/template';

const ROOT = join(__dirname, '..');
const PORT = Number(process.env.ASSETS_PORT ?? 3210);
const BASE = process.env.BASE_URL ?? `http://localhost:${PORT}`;
const RENDER_URL = `${BASE}/en/dev/render`;
const HEIGHT = { thumbnail: 640, sample: 640, preview: 1400 } as const;

async function isUp(url: string) {
  try {
    return (await fetch(url)).ok;
  } catch {
    return false;
  }
}

/** 没有可用的服务器时，启动一个 next dev */
async function ensureServer(): Promise<ChildProcess | null> {
  if (await isUp(RENDER_URL)) return null;
  if (process.env.BASE_URL) throw new Error(`无法访问 ${RENDER_URL}`);
  console.log(`启动开发服务器（端口 ${PORT}）…`);
  const child = spawn(join(ROOT, 'node_modules/.bin/next'), ['dev', '-p', String(PORT)], { cwd: ROOT, stdio: 'ignore', detached: true });
  const deadline = Date.now() + 180_000;
  while (Date.now() < deadline) {
    if (await isUp(RENDER_URL)) return child;
    await new Promise((r) => setTimeout(r, 1500));
  }
  process.kill(-child.pid!);
  throw new Error('开发服务器启动超时');
}

const DRAFTS = process.argv.includes('--drafts');
const DRAFT_DIR = join(ROOT, 'data/imported');

function loadTemplates(): Template[] {
  const dir = DRAFTS ? DRAFT_DIR : join(ROOT, 'data/templates');
  return readdirSync(dir)
    .filter((f) => f.endsWith('.json') && !f.startsWith('_'))
    .map((f) => JSON.parse(readFileSync(join(dir, f), 'utf8')) as Template)
    // 草稿模式：“仅限自用”的永远不上架
    .filter((t) => !DRAFTS || !t.importInfo?.restricted)
    .sort((a, b) => a.slug.localeCompare(b.slug, 'en', { numeric: true }));
}

/** 草稿出图完成后改为已上架；上架时间按编号依次错开 1 秒，让“最新”排序稳定 */
function markPublished(t: Template, index: number, base: number) {
  if (t.status === 'published') return;
  const now = new Date(base - index * 1000).toISOString();
  writeFileSync(join(DRAFT_DIR, `${t.slug}.json`), JSON.stringify({ ...t, status: 'published', createdAt: now, updatedAt: now }, null, 2) + '\n');
}

async function main() {
  const only = process.argv.slice(2).find((a) => !a.startsWith('--')); // 可选：只生成某个 slug
  // 可以传一个 slug，或用 | 分隔的多个 slug
  const templates = loadTemplates().filter((t) => !only || only.split('|').includes(t.slug));
  const server = await ensureServer();
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const warnings: string[] = [];
  let count = 0;
  const started = Date.now();
  let index = 0;

  try {
    const page = await browser.newPage();
    page.on('pageerror', (e) => console.error('页面错误：', e.message));
    await page.goto(RENDER_URL, { waitUntil: 'load' });
    await page.waitForFunction(() => (window as unknown as { __ptbReady?: boolean }).__ptbReady === true, null, { timeout: 120_000 });

    for (const t of templates) {
      for (const L of t.layouts) {
        const jobs: { kind: keyof typeof HEIGHT; locale: Locale; out: string }[] = [
          { kind: 'thumbnail', locale: 'en', out: L.assets.thumbnail },
          ...LOCALES.map((l) => ({ kind: 'sample' as const, locale: l, out: L.assets.sample[l] })),
          ...LOCALES.map((l) => ({ kind: 'preview' as const, locale: l, out: L.assets.preview[l] })),
        ];
        for (const job of jobs) {
          const req = { layoutId: L.id, kind: job.kind, locale: job.locale, height: HEIGHT[job.kind], template: DRAFTS ? { ...t, importInfo: undefined } : undefined };
          const res = await page.evaluate(
            (r) => (window as unknown as { __ptb: { render: (x: typeof r) => Promise<{ dataUrl: string; overflowTextIds: string[] }> } }).__ptb.render(r),
            req,
          );
          const file = join(ROOT, 'public', job.out);
          mkdirSync(dirname(file), { recursive: true });
          writeFileSync(file, Buffer.from(res.dataUrl.split(',')[1], 'base64'));
          if (res.overflowTextIds.length) warnings.push(`${L.id} [${job.kind}/${job.locale}] 文字放不下：${res.overflowTextIds.join(', ')}`);
          count++;
        }
      }
      if (DRAFTS) markPublished(t, index++, started);
      process.stdout.write('.');
    }
  } finally {
    await browser.close();
    if (server?.pid) process.kill(-server.pid);
  }

  console.log(`\n✔ 已生成 ${count} 张图片，用时 ${((Date.now() - started) / 1000).toFixed(1)}s`);
  for (const w of warnings) console.log(`⚠ ${w}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
