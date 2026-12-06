'use client';

/**
 * 下载 PNG（300dpi 原尺寸）：
 * - 照相亭软件用：照片位透明，现场照片垫在模板下面（最常见的用法）
 * - 打印校样：带当前预览里的照片，用于给客户确认效果
 * 可选是否包含出血（交给印刷厂时需要）。全部在浏览器里生成，不上传任何照片。
 */
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { renderToBlob, type RenderOptions } from '@/lib/render/renderer';
import { fullBleedSize, SIZES } from '@/lib/sizes';
import type { Layout } from '@/lib/types/template';

type Purpose = 'booth' | 'proof';

export function DownloadPanel({ layout, slug, options }: { layout: Layout; slug: string; options: RenderOptions }) {
  const t = useTranslations('detail');
  const [purpose, setPurpose] = useState<Purpose>('booth');
  const [bleed, setBleed] = useState(false);
  const [state, setState] = useState<'idle' | 'working' | 'done' | 'error'>('idle');
  const spec = SIZES[layout.size];
  const out = bleed ? fullBleedSize(layout.canvas) : layout.canvas;
  const inches = spec.inches ? `${(out.width / spec.dpi).toFixed(2).replace(/\.?0+$/, '')} × ${(out.height / spec.dpi).toFixed(2).replace(/\.?0+$/, '')} in` : '';

  async function download() {
    setState('working');
    try {
      const { blob } = await renderToBlob(layout, { ...options, guides: false, mode: 'print', transparentPhotos: purpose === 'booth' }, { includeBleed: bleed });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${slug}-${layout.size}${purpose === 'booth' ? '' : '-proof'}${bleed ? '-bleed' : ''}-${spec.dpi}dpi.png`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
      setState('done');
    } catch {
      setState('error');
    }
  }

  const radio = (value: Purpose, title: string, desc: string) => (
    <label className={`flex cursor-pointer gap-3 rounded-[var(--radius-md)] border p-3 transition-colors duration-150 ${purpose === value ? 'border-brand bg-brand-tint' : 'border-border hover:border-foreground/30'}`}>
      <input type="radio" name="purpose" checked={purpose === value} onChange={() => setPurpose(value)} className="mt-1 accent-[var(--brand)]" />
      <span>
        <span className="block text-sm font-medium">{title}</span>
        <span className="block text-xs text-muted">{desc}</span>
      </span>
    </label>
  );

  return (
    <section id="download" aria-labelledby="download-title" className="panel scroll-mt-[calc(var(--header-h)+16px)]">
      <h2 id="download-title" className="t-h3">
        {t('downloadTitle')}
      </h2>
      {/* 没有照片位的版式（如欢迎屏）两种用途导出结果一样，不显示选项 */}
      {layout.photoSlots.length > 0 && (
        <div className="mt-3 space-y-2">
          {radio('booth', t('purposeBooth'), t('purposeBoothDesc'))}
          {radio('proof', t('purposeProof'), t('purposeProofDesc'))}
        </div>
      )}
      {layout.canvas.bleed > 0 && (
        <label className="mt-3 flex cursor-pointer items-start gap-2.5 text-sm">
          <input type="checkbox" checked={bleed} onChange={(e) => setBleed(e.target.checked)} className="mt-0.5 accent-[var(--brand)]" />
          <span>
            {t('includeBleed')}
            <span className="block text-xs text-muted">{t('includeBleedDesc')}</span>
          </span>
        </label>
      )}

      <button
        type="button"
        onClick={download}
        disabled={state === 'working'}
        className="btn btn-primary btn-lg btn-block mt-4"
      >
        {state === 'working' ? t('downloading') : t('downloadPng', { dpi: spec.dpi })}
      </button>
      <p className="mt-2 text-center text-xs text-muted">
        {out.width} × {out.height} px · {spec.dpi} dpi{inches && ` · ${inches}`}
      </p>
      {state === 'done' && <p className="mt-2 text-center text-sm text-emerald-700">{t('downloaded')}</p>}
      {state === 'error' && <p className="mt-2 text-center text-sm text-rose-700">{t('downloadError')}</p>}
    </section>
  );
}
