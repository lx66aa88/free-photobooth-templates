'use client';

/**
 * 批量生成：导入名单（粘贴 / 上传 CSV、Excel）→ 预览网格（可逐个修改）→ 一键打包 ZIP。
 * 如果编辑器里改过这个模板，自动使用改好的版式。
 */
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from '@/i18n/navigation';
import { variableDefs } from '@/lib/dictionaries';
import { mapTable, parseFile, parsePasted, sampleCsv } from '@/lib/editor/batchTable';
import { loadProject } from '@/lib/editor/project';
import { renderToBlob, renderToDataURL, saveBlob } from '@/lib/render/renderer';
import { demoValues, samplePhotosFor } from '@/lib/render/samples';
import { templateVariables } from '@/lib/render/variables';
import type { Layout, Locale, Template, VariableKey, VariableValues } from '@/lib/types/template';

const MAX_ROWS = 200;
const PREVIEW_H = 420;
const SAMPLE_ROWS: Record<Locale, VariableValues[]> = {
  zh: [{ groom: '浩然', bride: '思琪', name: '安安', date: '2026-05-20' }, { groom: '子轩', bride: '雨桐', name: '小满', date: '2026-06-08' }],
  ko: [{ groom: '민준', bride: '서연', name: '지민', date: '2026-05-20' }, { groom: '도윤', bride: '하은', name: '하윤', date: '2026-06-08' }],
  en: [{ groom: 'Daniel', bride: 'Grace', name: 'Mia', date: '2026-05-20' }, { groom: 'Lucas', bride: 'Chloe', name: 'Olivia', date: '2026-06-08' }],
};

const fileSafe = (s: string) => s.replace(/[\\/:*?"<>|\s]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);

export function BatchGenerator({ template }: { template: Template }) {
  const t = useTranslations('batch');
  const ts = useTranslations('sizes');
  const locale = useLocale() as Locale;
  const keys = useMemo(() => templateVariables(template).filter((k) => k !== 'logo'), [template]);
  const labels = Object.fromEntries(variableDefs.map((d) => [d.key, d.label[locale]]));
  // 列表分隔符：中文用顿号，韩文、英文用逗号
  const listSep = locale === 'zh' ? '、' : ', ';
  const [docs, setDocs] = useState<Record<string, Layout>>(() => Object.fromEntries(template.layouts.map((l) => [l.id, l])));
  const [fromEditor, setFromEditor] = useState(false);
  const [common, setCommon] = useState<VariableValues>(() => demoValues(template, locale));
  const [rows, setRows] = useState<VariableValues[]>([]);
  const [paste, setPaste] = useState('');
  const [note, setNote] = useState<string | null>(null);
  const [layoutIds, setLayoutIds] = useState<string[]>([template.layouts.find((l) => l.size === '4x6')?.id ?? template.layouts[0].id]);
  const [purpose, setPurpose] = useState<'booth' | 'proof'>('booth');
  const [bleed, setBleed] = useState(false);
  const [logo, setLogo] = useState<{ url: string; name: string } | null>(null);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [previews, setPreviews] = useState<Record<string, { url: string; overflow: boolean }>>({});

  // 编辑器里改过的版式和共用信息
  useEffect(() => {
    const p = loadProject(template);
    if (!p) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 挂载时从浏览器存储读取一次
    setDocs((d) => ({ ...d, ...p.layouts }));
    setCommon((c) => ({ ...c, ...p.values }));
    setFromEditor(true);
  }, [template]);

  const effective = (row: VariableValues): VariableValues => ({ ...common, ...row });
  const previewLayout = docs[layoutIds[0]] ?? docs[template.layouts[0].id];

  // 预览：逐行渲染（缓存键包含内容，改了才重画）
  const keyOf = (row: VariableValues) => `${previewLayout.id}|${JSON.stringify(effective(row))}|${logo?.url ?? ''}`;
  const keyRef = useRef(keyOf);
  useEffect(() => {
    keyRef.current = keyOf;
  });
  useEffect(() => {
    let cancelled = false;
    (async () => {
      for (const row of rows) {
        const k = keyRef.current(row);
        if (cancelled) return;
        if (previews[k]) continue;
        const { dataUrl, overflowTextIds } = await renderToDataURL(
          previewLayout,
          { locale, values: { ...common, ...row }, photos: samplePhotosFor(previewLayout, template.category), logoUrl: logo?.url ?? null, mode: 'design' },
          { width: Math.round((PREVIEW_H * previewLayout.canvas.width) / previewLayout.canvas.height), format: 'webp', quality: 0.8, includeBleed: false },
        );
        if (cancelled) return;
        setPreviews((p) => ({ ...p, [k]: { url: dataUrl, overflow: overflowTextIds.length > 0 } }));
      }
    })();
    return () => {
      cancelled = true;
    };
    // previews 只用于跳过已渲染的行，不作为依赖
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows, common, previewLayout, logo, locale, template.category]);

  const importTable = (table: unknown[][]) => {
    const mapped = mapTable(table, keys);
    if (!mapped.rows.length) {
      setNote(t('importEmpty'));
      return;
    }
    const added = mapped.rows.slice(0, Math.max(0, MAX_ROWS - rows.length));
    setRows((r) => [...r, ...added]);
    const cols = mapped.columns.filter(Boolean).map((k) => labels[k as string]).join(listSep);
    setNote(t('imported', { count: added.length, columns: cols || '—' }) + (mapped.rows.length > added.length ? ` ${t('rowLimit', { max: MAX_ROWS })}` : ''));
  };

  const downloadSample = () => {
    const csv = sampleCsv(keys, labels, SAMPLE_ROWS[locale]);
    saveBlob(new Blob([csv], { type: 'text/csv;charset=utf-8' }), `${template.slug}-names.csv`);
  };

  const generate = async () => {
    if (!rows.length || !layoutIds.length) return;
    const total = rows.length * layoutIds.length;
    setProgress({ done: 0, total });
    const { default: JSZip } = await import('jszip');
    const zip = new JSZip();
    let done = 0;
    for (const [i, row] of rows.entries()) {
      const v = effective(row);
      // 文件名只用这个模板实际用到的名字类字段（周岁模板用“主角名字”，婚礼用“新郎-新娘”）
      const nameKeys = (['groom', 'bride', 'name', 'title'] as const).filter((k) => keys.includes(k) && v[k]);
      const label = fileSafe(nameKeys.map((k) => v[k]).join('-')) || 'row';
      for (const id of layoutIds) {
        const layout = docs[id];
        const { blob } = await renderToBlob(
          layout,
          {
            locale, values: v, mode: 'print', logoUrl: logo?.url ?? null,
            transparentPhotos: purpose === 'booth',
            photos: purpose === 'proof' ? samplePhotosFor(layout, template.category) : undefined,
          },
          { includeBleed: bleed },
        );
        zip.file(`${String(i + 1).padStart(3, '0')}_${label}_${layout.size}.png`, blob);
        done++;
        setProgress({ done, total });
      }
    }
    const out = await zip.generateAsync({ type: 'blob', compression: 'STORE' });
    saveBlob(out, `${template.slug}-batch-${rows.length}.zip`);
    setProgress(null);
  };

  const input = 'h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm outline-none focus:border-brand';
  const field = (k: VariableKey, value: string, onChange: (v: string) => void, compact = false) => (
    <label key={k} className="block">
      <span className={`mb-1 block font-medium ${compact ? 'text-xs text-muted' : 'text-sm'}`}>{labels[k]}</span>
      <input type={k === 'date' && !compact ? 'date' : 'text'} value={value} onChange={(e) => onChange(e.target.value)} className={compact ? 'h-8 w-full rounded-md border border-border bg-surface px-2 text-sm outline-none focus:border-brand' : input} />
    </label>
  );

  return (
    <div className="grid gap-8 lg:grid-cols-[24rem_minmax(0,1fr)]">
      {/* 左：导入与设置 */}
      <div className="space-y-5">
        <div>
          <div className="flex items-start justify-between gap-3">
            <h1 className="text-xl font-semibold">{t('title')}</h1>
          </div>
          <p className="mt-1 text-sm text-muted">{template.name[locale]}</p>
          {fromEditor && <p className="mt-2 rounded-xl bg-sunken p-3 text-xs text-foreground/80">{t('fromEditor')}</p>}
        </div>

        <section className="panel">
          <h2 className="t-h3">{t('step1')}</h2>
          <p className="mt-1 text-xs text-muted">{t('step1Desc', { columns: keys.map((k) => labels[k]).join(listSep) })}</p>
          <textarea value={paste} onChange={(e) => setPaste(e.target.value)} rows={5} placeholder={[keys.slice(0, 3).map((k) => labels[k]).join('\t'), keys.slice(0, 3).map((k) => SAMPLE_ROWS[locale][0][k] ?? common[k] ?? '').join('\t')].join('\n')} className="mt-3 w-full rounded-lg border border-border bg-background p-3 font-mono text-xs outline-none focus:border-brand" />
          <div className="mt-2 flex flex-wrap gap-2">
            <button type="button" onClick={() => { importTable(parsePasted(paste)); setPaste(''); }} disabled={!paste.trim()} className="h-9 rounded-full bg-foreground px-4 text-sm text-background disabled:opacity-40">
              {t('importPaste')}
            </button>
            <label className="flex h-9 cursor-pointer items-center rounded-full border border-border px-4 text-sm hover:border-foreground/40">
              <input type="file" accept=".csv,.tsv,.txt,.xlsx" className="sr-only" onChange={async (e) => { const f = e.target.files?.[0]; if (f) importTable(await parseFile(f)); e.target.value = ''; }} />
              {t('uploadFile')}
            </label>
            <button type="button" onClick={downloadSample} className="h-9 px-2 text-sm text-brand-strong hover:underline">
              {t('sampleCsv')}
            </button>
          </div>
          {note && <p className="mt-2 text-xs text-emerald-700" role="status">{note}</p>}
        </section>

        <section className="panel">
          <h2 className="t-h3">{t('step2')}</h2>
          <p className="mt-1 text-xs text-muted">{t('step2Desc')}</p>
          <div className="mt-3 grid grid-cols-2 gap-3">
            {keys.filter((k) => !['groom', 'bride', 'name'].includes(k)).map((k) => (
              <div key={k} className={k === 'date' ? '' : 'col-span-2'}>
                {field(k, common[k] ?? '', (v) => setCommon((c) => ({ ...c, [k]: v })))}
              </div>
            ))}
          </div>
          {template.layouts.some((l) => l.logos.length) && (
            <label className="mt-3 flex h-10 cursor-pointer items-center justify-center rounded-lg border border-dashed border-foreground/30 text-sm hover:border-brand">
              <input type="file" accept="image/png,image/svg+xml,image/jpeg,image/webp" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; if (f) setLogo({ url: URL.createObjectURL(f), name: f.name }); }} />
              {logo ? logo.name : t('uploadLogo')}
            </label>
          )}
        </section>

        <section className="panel">
          <h2 className="t-h3">{t('step3')}</h2>
          <div className="mt-3 flex gap-2">
            {template.layouts.map((l) => (
              <label key={l.id} className={`flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl border p-2.5 text-sm ${layoutIds.includes(l.id) ? 'border-brand bg-brand-tint' : 'border-border'}`}>
                <input type="checkbox" checked={layoutIds.includes(l.id)} onChange={(e) => setLayoutIds((ids) => (e.target.checked ? [...ids, l.id] : ids.filter((x) => x !== l.id)))} className="accent-[var(--brand)]" />
                {ts(l.size)}
              </label>
            ))}
          </div>
          <div className="mt-3 space-y-1.5 text-sm">
            <label className="flex items-center gap-2">
              <input type="radio" name="purpose" checked={purpose === 'booth'} onChange={() => setPurpose('booth')} className="accent-[var(--brand)]" />
              {t('purposeBooth')}
            </label>
            <label className="flex items-center gap-2">
              <input type="radio" name="purpose" checked={purpose === 'proof'} onChange={() => setPurpose('proof')} className="accent-[var(--brand)]" />
              {t('purposeProof')}
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={bleed} onChange={(e) => setBleed(e.target.checked)} className="accent-[var(--brand)]" />
              {t('includeBleed')}
            </label>
          </div>
          <button
            type="button"
            onClick={generate}
            disabled={!rows.length || !layoutIds.length || !!progress}
            className="btn btn-primary btn-lg btn-block mt-4"
          >
            {progress ? t('generating', { done: progress.done, total: progress.total }) : t('generate', { count: rows.length * layoutIds.length })}
          </button>
          {progress && (
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-black/5" role="progressbar" aria-valuenow={progress.done} aria-valuemax={progress.total}>
              <div className="h-full bg-brand transition-all" style={{ width: `${(progress.done / progress.total) * 100}%` }} />
            </div>
          )}
          <Link href={`/editor?t=${template.slug}`} className="mt-3 block text-center text-sm text-brand-strong hover:underline">
            {t('openEditor')}
          </Link>
        </section>
      </div>

      {/* 右：预览网格 */}
      <section aria-label={t('previewTitle')}>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="t-h3">{t('previewTitle')} {rows.length > 0 && <span className="text-sm font-normal text-muted">· {t('rowsCount', { count: rows.length })}</span>}</h2>
          {rows.length > 0 && (
            <div className="flex gap-3 text-sm">
              <button type="button" onClick={() => setRows((r) => [...r, {}])} className="text-brand-strong hover:underline">
                {t('addRow')}
              </button>
              <button type="button" onClick={() => setRows([])} className="text-muted hover:text-foreground">
                {t('clearRows')}
              </button>
            </div>
          )}
        </div>
        {rows.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border px-6 py-20 text-center">
            <p className="font-medium">{t('emptyTitle')}</p>
            <p className="mt-1 text-sm text-muted">{t('emptyDesc')}</p>
            <button type="button" onClick={() => setRows(SAMPLE_ROWS[locale].map((r) => Object.fromEntries(keys.filter((k) => r[k]).map((k) => [k, r[k]!]))))} className="mt-5 rounded-full bg-foreground px-5 py-2 text-sm text-background">
              {t('trySample')}
            </button>
          </div>
        ) : (
          <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-4">
            {rows.map((row, i) => {
              const pv = previews[keyOf(row)];
              return (
                <li key={i} className={`rounded-2xl border bg-surface p-2.5 ${pv?.overflow ? 'border-amber-400' : 'border-border'}`}>
                  <div className="mb-2 flex items-center justify-between text-xs text-muted">
                    <span>#{i + 1}</span>
                    <button type="button" onClick={() => setRows((r) => r.filter((_, j) => j !== i))} aria-label={t('removeRow', { n: i + 1 })} className="hover:text-rose-700">
                      ✕
                    </button>
                  </div>
                  <div className="flex items-center justify-center rounded-lg bg-sunken p-2" style={{ aspectRatio: '3 / 4' }}>
                    {pv ? (
                      // eslint-disable-next-line @next/next/no-img-element -- 渲染核心实时输出
                      <img src={pv.url} alt="" className="max-h-full w-auto shadow" />
                    ) : (
                      <span className="text-xs text-muted">{t('rendering')}</span>
                    )}
                  </div>
                  {pv?.overflow && <p className="mt-1.5 text-xs text-amber-700">{t('overflow')}</p>}
                  <div className="mt-2 space-y-1.5">
                    {keys
                      .filter((k) => ['groom', 'bride', 'name', 'date'].includes(k))
                      .map((k) => field(k, row[k] ?? '', (v) => setRows((r) => r.map((x, j) => (j === i ? { ...x, [k]: v } : x))), true))}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
