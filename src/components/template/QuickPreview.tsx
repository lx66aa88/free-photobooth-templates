'use client';

/** 快速预览弹窗：大图（已填示例名字）+ 版式切换 + 规格 + 进入详情。基于公共 Dialog。 */
import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import { Link } from '@/i18n/navigation';
import { pxToMm, SIZES } from '@/lib/sizes';
import type { Locale, TemplateSummary } from '@/lib/types/template';
import { CloseButton, Dialog } from '../ui/Dialog';
import { FormatTags } from './badges';

export function QuickPreview({ template, onClose }: { template: TemplateSummary; onClose: () => void }) {
  const t = useTranslations('preview');
  const locale = useLocale() as Locale;
  const [active, setActive] = useState(template.cover.layoutId);
  const format = template.formats.find((f) => f.layoutId === active) ?? template.cover;
  const spec = SIZES[format.size];

  const row = (label: string, value: string) => (
    <div className="flex justify-between gap-4 border-b border-border py-2 text-sm last:border-0">
      <dt className="text-muted">{label}</dt>
      <dd className="text-right font-medium">{value}</dd>
    </div>
  );

  return (
    <Dialog open onClose={onClose} label={template.name[locale]}>
      <div className="grid gap-6 p-5 md:grid-cols-[1fr_20rem] md:p-6">
        <div className="flex min-h-0 flex-col items-center gap-3">
          <div className="flex w-full items-center justify-center rounded-[var(--radius-lg)] bg-sunken p-4" style={{ height: 'min(62dvh, 34rem)' }}>
            {/* eslint-disable-next-line @next/next/no-img-element -- 静态 WebP，已按尺寸生成 */}
            <img src={format.preview[locale]} alt={template.name[locale]} className="h-full w-auto object-contain shadow-[var(--shadow-md)]" style={{ aspectRatio: String(format.aspect) }} />
          </div>
          {template.formats.length > 1 && (
            <div className="flex gap-2">
              {template.formats.map((f) => (
                <button key={f.layoutId} type="button" aria-pressed={f.layoutId === active} onClick={() => setActive(f.layoutId)} className="chip">
                  {f.size.replace('x', '×')}
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="flex flex-col">
          <div className="flex items-start justify-between gap-3">
            <h2 className="t-h2">{template.name[locale]}</h2>
            <CloseButton label={t('close')} onClick={onClose} className="-mr-2 -mt-1" />
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <FormatTags formats={template.formats} />
          </div>
          <h3 className="t-h3 mt-5">{t('specs', { size: format.size.replace('x', '×') })}</h3>
          <dl className="mt-1">
            {row(t('finished'), spec.inches ? `${spec.inches.w} × ${spec.inches.h} in` : t('screen'))}
            {row(t('pixels'), `${spec.width} × ${spec.height} px`)}
            {row(t('dpi'), `${spec.dpi} dpi`)}
            {row(t('bleed'), spec.bleed ? `${spec.bleed} px · ${pxToMm(spec.bleed, spec.dpi).toFixed(1)} mm` : t('none'))}
            {row(t('safe'), `${spec.safeArea} px · ${pxToMm(spec.safeArea, spec.dpi).toFixed(1)} mm`)}
            {row(t('photos'), t('photoCount', { count: format.photos }))}
          </dl>
          <Link href={`/templates/${template.slug}`} onNavigate={onClose} className="btn btn-primary btn-lg mt-auto md:mt-6">
            {t('useTemplate')}
          </Link>
        </div>
      </div>
    </Dialog>
  );
}
