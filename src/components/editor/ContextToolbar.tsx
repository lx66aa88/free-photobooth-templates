'use client';

/**
 * 上下文工具栏：选中文字时显示字体 / 字号 / 颜色 / 对齐 / 字距；选中照片位时显示替换 / 裁切。
 * 选中的元素超出安全区时给出提示。
 */
import { useLocale, useTranslations } from 'next-intl';
import { applyPreset, FONT_PRESETS, presetOf } from '@/lib/editor/fontPresets';
import type { Locale } from '@/lib/types/template';
import { isInSafeArea } from '@/lib/validate';
import type { EditorApi } from './useEditor';

const field = 'h-9 rounded-lg border border-border bg-surface px-2 text-sm';

export function ContextToolbar({ ed, onPickPhoto }: { ed: EditorApi; onPickPhoto: (slotId: string) => void }) {
  const t = useTranslations('editor');
  const locale = useLocale() as Locale;
  const sel = ed.selection;
  if (!sel) return <p className="px-4 text-xs text-muted lg:text-sm">{t('hintSelect')}</p>;

  if (sel.kind === 'text') {
    const tx = ed.doc.texts.find((x) => x.id === sel.id);
    if (!tx) return null;
    const preset = presetOf(tx.font);
    const palette = [...new Set([...ed.doc.texts.map((x) => x.color), '#FFFFFF', '#1D1C1A'])].slice(0, 8);
    const safe = isInSafeArea(tx, ed.doc.canvas);
    return (
      <div className="flex w-max items-center gap-2 px-4 lg:w-auto lg:flex-wrap">
        <select aria-label={t('font')} value={preset?.id ?? ''} onChange={(e) => ed.updateText(tx.id, { font: applyPreset(tx.font, FONT_PRESETS.find((p) => p.id === e.target.value)!) })} className={`${field} w-36`}>
          {!preset && <option value="">{tx.font.family}</option>}
          {FONT_PRESETS.map((p) => (
            <option key={p.id} value={p.id}>
              {p.label[locale]}
            </option>
          ))}
        </select>
        {preset && preset.weights.length > 1 && (
          <select aria-label={t('weight')} value={tx.font.weight} onChange={(e) => ed.updateText(tx.id, { font: { ...tx.font, weight: Number(e.target.value) } })} className={`${field} w-20`}>
            {preset.weights.map((w) => (
              <option key={w} value={w}>
                {w}
              </option>
            ))}
          </select>
        )}
        <label className="flex items-center gap-1 text-sm">
          <span className="sr-only">{t('size')}</span>
          <input
            type="number"
            min={8}
            max={600}
            value={Math.round(tx.size)}
            onChange={(e) => {
              const size = Math.max(8, Number(e.target.value) || 8);
              ed.updateText(tx.id, { size, minSize: Math.min(tx.minSize, size) });
            }}
            className={`${field} w-20`}
          />
          <span className="text-xs text-muted">px</span>
        </label>
        <div className="flex items-center gap-1" role="group" aria-label={t('color')}>
          {palette.map((c) => (
            <button key={c} type="button" aria-label={c} onClick={() => ed.updateText(tx.id, { color: c })} className={`size-6 rounded-full border ${tx.color.toLowerCase() === c.toLowerCase() ? 'ring-2 ring-brand ring-offset-1' : 'border-black/15'}`} style={{ background: c }} />
          ))}
          <input type="color" aria-label={t('customColor')} value={tx.color.slice(0, 7)} onChange={(e) => ed.updateText(tx.id, { color: e.target.value.toUpperCase() })} className="size-7 cursor-pointer rounded border-0 bg-transparent p-0" />
        </div>
        <div className="flex overflow-hidden rounded-lg border border-border" role="group" aria-label={t('align')}>
          {(['left', 'center', 'right'] as const).map((a) => (
            <button key={a} type="button" aria-pressed={tx.align === a} aria-label={t(`align_${a}`)} onClick={() => ed.updateText(tx.id, { align: a })} className={`flex h-9 w-9 items-center justify-center ${tx.align === a ? 'bg-foreground text-background' : 'bg-surface hover:bg-background'}`}>
              <svg aria-hidden viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
                {a === 'left' && <path d="M2 4h12M2 8h8M2 12h10" />}
                {a === 'center' && <path d="M2 4h12M4 8h8M3 12h10" />}
                {a === 'right' && <path d="M2 4h12M6 8h8M4 12h10" />}
              </svg>
            </button>
          ))}
        </div>
        <label className="flex items-center gap-2 text-xs text-muted">
          {t('spacing')}
          <input type="range" min={-100} max={600} step={10} value={tx.letterSpacing ?? 0} onChange={(e) => ed.updateText(tx.id, { letterSpacing: Number(e.target.value) })} className="w-24 accent-[var(--brand)]" />
        </label>
        <button type="button" onClick={ed.removeSelected} className="ml-auto h-9 rounded-lg px-3 text-sm text-rose-700 hover:bg-rose-50">
          {t('delete')}
        </button>
        {!safe && <p className="shrink-0 text-xs text-amber-700 lg:w-full">{t('outsideSafe')}</p>}
      </div>
    );
  }

  if (sel.kind === 'photo') {
    const c = ed.crop(sel.id);
    const slider = (label: string, key: 'zoom' | 'x' | 'y', min: number, max: number) => (
      <label className="flex items-center gap-2 text-xs text-muted">
        {label}
        <input type="range" min={min} max={max} step={0.01} value={c[key]} onChange={(e) => ed.setCrop(sel.id, { ...c, [key]: Number(e.target.value) })} className="w-24 accent-[var(--brand)]" />
      </label>
    );
    return (
      <div className="flex w-max items-center gap-3 px-4 lg:w-auto lg:flex-wrap">
        <button type="button" onClick={() => onPickPhoto(sel.id)} className="h-9 rounded-lg border border-border bg-surface px-3 text-sm hover:border-foreground/40">
          {ed.photos[sel.id] ? t('replacePhoto') : t('uploadPhoto')}
        </button>
        {ed.photos[sel.id] && (
          <button type="button" onClick={() => ed.setPhotos((p) => { const n = { ...p }; delete n[sel.id]; return n; })} className="h-9 rounded-lg px-3 text-sm text-muted hover:text-foreground">
            {t('removePhoto')}
          </button>
        )}
        <span className="text-sm font-medium">{t('crop')}</span>
        {slider(t('zoom'), 'zoom', 1, 3)}
        {slider(t('panX'), 'x', -1, 1)}
        {slider(t('panY'), 'y', -1, 1)}
        <button type="button" onClick={() => ed.setCrop(sel.id, null)} className="h-9 rounded-lg px-3 text-sm text-muted hover:text-foreground">
          {t('resetCrop')}
        </button>
      </div>
    );
  }

  const logo = ed.doc.logos.find((x) => x.id === sel.id);
  return (
    <div className="flex items-center gap-3 px-4">
      <span className="text-sm">{t('logoSelected')}</span>
      {logo && !isInSafeArea(logo, ed.doc.canvas) && <span className="text-xs text-amber-700">{t('outsideSafe')}</span>}
      <button type="button" onClick={ed.removeSelected} className="ml-auto h-9 rounded-lg px-3 text-sm text-rose-700 hover:bg-rose-50">
        {t('delete')}
      </button>
    </div>
  );
}
