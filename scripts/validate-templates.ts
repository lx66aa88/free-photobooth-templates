/**
 * 校验 data/templates 下的全部模板：结构（zod）+ 业务规则 + 引用的文件是否存在。
 * 运行：npm run validate        有错误时退出码为 1（可用于 CI）
 *      npm run validate -- --no-assets   跳过缩略图/效果图存在性检查（生成缩略图之前用）
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { templateSchema } from '../src/lib/schema/template';
import type { Template } from '../src/lib/types/template';
import { validateTemplate, type Issue } from '../src/lib/validate';

const ROOT = join(__dirname, '..');
const DIR = join(ROOT, 'data/templates');
const checkAssets = !process.argv.includes('--no-assets');

const files = readdirSync(DIR).filter((f) => f.endsWith('.json'));
const templates: Template[] = [];
const issues: Issue[] = [];

for (const f of files) {
  const raw = JSON.parse(readFileSync(join(DIR, f), 'utf8'));
  const parsed = templateSchema.safeParse(raw);
  if (!parsed.success) {
    issues.push({ level: 'error', slug: f, where: 'schema', message: parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ') });
    continue;
  }
  templates.push(raw as Template);
}

const slugs = templates.map((t) => t.slug);
for (const t of templates) {
  issues.push(...validateTemplate(t, slugs));

  // 引用的文件必须存在
  const exists = (p: string) => existsSync(join(ROOT, 'public', p));
  for (const L of t.layouts) {
    const paths = [
      ...(L.background.type === 'image' ? [L.background.src] : []),
      ...(L.overlay ? [L.overlay.src] : []),
      ...(checkAssets ? [L.assets.thumbnail, ...Object.values(L.assets.sample), ...Object.values(L.assets.preview)] : []),
    ];
    for (const p of paths) if (!exists(p)) issues.push({ level: 'error', slug: t.slug, where: L.id, message: `文件不存在：public${p}` });
  }
}

const errors = issues.filter((i) => i.level === 'error');
const warnings = issues.filter((i) => i.level === 'warning');
for (const i of issues) console.log(`${i.level === 'error' ? '✖' : '⚠'} [${i.slug}] ${i.where}：${i.message}`);
console.log(`\n共 ${files.length} 个模板、${templates.reduce((n, t) => n + t.layouts.length, 0)} 个版式：${errors.length} 个错误，${warnings.length} 个警告`);
process.exit(errors.length > 0 ? 1 : 0);
