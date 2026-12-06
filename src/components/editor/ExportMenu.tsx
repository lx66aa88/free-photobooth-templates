'use client';

/** 编辑器导出：PNG（照相亭软件用 / 打印校样）、PDF，可选含出血；全部在浏览器里生成 */
import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { renderToBlob, renderToPdf, saveBlob, type RenderOptions } from '@/lib/render/renderer';
import { fullBleedSize } from '@/lib/sizes';
import type { Layout } from '@/lib/types/template';

export function ExportMenu({ doc, options, slug }: { doc: Layout; options: RenderOptions; slug: string }) {
  const t = useTranslations('editor');
  const [open, setOpen] = useState(false);
  const [bleed, setBleed] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false);
    window.addEventListener('mousedown', close);
    return () => window.removeEventListener('mousedown', close);
  }, [open]);

  const exportOpts: RenderOptions = { ...options, mode: 'print', guides: false, editable: false };
  const base = `${slug}-${doc.size}${bleed ? '-bleed' : ''}-${doc.canvas.dpi}dpi`;
  const run = async (kind: 'booth' | 'proof' | 'pdf') => {
    setBusy(kind);
    try {
      if (kind === 'pdf') saveBlob(await renderToPdf(doc, exportOpts, { includeBleed: bleed }), `${base}.pdf`);
      else {
        const { blob } = await renderToBlob(doc, { ...exportOpts, transparentPhotos: kind === 'booth' }, { includeBleed: bleed });
        saveBlob(blob, `${base}${kind === 'proof' ? '-proof' : ''}.png`);
      }
    } finally {
      setBusy(null);
    }
  };
  const size = bleed ? fullBleedSize(doc.canvas) : doc.canvas;
  const item = (kind: 'booth' | 'proof' | 'pdf', title: string, desc: string) => (
    <button
      type="button"
      disabled={!!busy}
      onClick={() => run(kind)}
      className="flex w-full flex-col rounded-xl px-3 py-2.5 text-left hover:bg-background disabled:cursor-not-allowed disabled:opacity-50"
    >
      <span className="text-sm font-medium">{busy === kind ? t('exporting') : title}</span>
      <span className="text-xs text-muted">{desc}</span>
    </button>
  );

  return (
    <div ref={ref} className="relative">
      <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} className="btn btn-primary btn-sm shrink-0 gap-1.5 px-3 sm:px-4">
        {t('export')}
        <svg aria-hidden viewBox="0 0 12 12" className="size-3" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="m3 4.5 3 3 3-3" />
        </svg>
      </button>
      {open && (
        <div className="absolute right-0 top-full z-50 mt-2 w-80 rounded-2xl border border-border bg-surface p-2 shadow-xl">
          {item('booth', t('exportBooth'), t('exportBoothDesc'))}
          {item('proof', t('exportProof'), t('exportProofDesc'))}
          {item('pdf', t('exportPdf'), t('exportPdfDesc'))}
          <label className="mt-1 flex items-center gap-2 border-t border-border px-3 pb-1 pt-3 text-sm">
            <input type="checkbox" checked={bleed} onChange={(e) => setBleed(e.target.checked)} className="accent-[var(--brand)]" />
            {t('includeBleed')}
          </label>
          <p className="px-3 pb-2 text-xs text-muted">
            {size.width} × {size.height} px · {doc.canvas.dpi} dpi
          </p>
        </div>
      )}
    </div>
  );
}
