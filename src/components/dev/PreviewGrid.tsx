'use client';

/**
 * 开发预览：用渲染核心把全部模板画出来，方便肉眼检查。
 * 可切换示例语言、示例照片、参考线、超长名字（验证 autoFit）。
 */
import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { renderToDataURL } from '@/lib/render/renderer';
import { demoValues, samplePhotosFor } from '@/lib/render/samples';
import { fullBleedSize } from '@/lib/sizes';
import { LOCALES, type Locale, type Template } from '@/lib/types/template';

type Rendered = { url: string; overflow: string[] };
const DISPLAY_H = 560;

export function PreviewGrid({ templates }: { templates: Template[] }) {
  const t = useTranslations('dev');
  const [locale, setLocale] = useState<Locale>('zh');
  const [withPhotos, setWithPhotos] = useState(true);
  const [guides, setGuides] = useState(false);
  const [long, setLong] = useState(false);
  const [rendered, setRendered] = useState<Record<string, Rendered>>({});
  // 选项组合作为缓存键：切换选项时旧结果自然失效，切回来不用重画
  const optsKey = `${locale}|${withPhotos}|${guides}|${long}`;
  const latest = useRef(optsKey);

  useEffect(() => {
    latest.current = optsKey;
    let cancelled = false;
    (async () => {
      // 逐个渲染，避免同时创建几十张 300dpi 大画布占满内存
      for (const tpl of templates) {
        for (const layout of tpl.layouts) {
          const key = `${optsKey}|${layout.id}`;
          if (cancelled || latest.current !== optsKey) return;
          const size = guides ? fullBleedSize(layout.canvas) : layout.canvas;
          const { dataUrl, overflowTextIds } = await renderToDataURL(
            layout,
            {
              locale,
              values: demoValues(tpl, locale, long),
              photos: withPhotos ? samplePhotosFor(layout, tpl.category) : undefined,
              mode: 'design',
              guides,
            },
            { width: Math.round((DISPLAY_H * size.width) / size.height), format: 'webp', quality: 0.85, includeBleed: guides },
          );
          if (cancelled) return;
          setRendered((m) => ({ ...m, [key]: { url: dataUrl, overflow: overflowTextIds } }));
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [templates, optsKey, locale, withPhotos, guides, long]);

  const toggle = (label: string, value: boolean, set: (v: boolean) => void) => (
    <label className="flex items-center gap-2 text-sm">
      <input type="checkbox" checked={value} onChange={(e) => set(e.target.checked)} />
      {label}
    </label>
  );

  return (
    <div>
      <div className="sticky top-0 z-10 mb-6 flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-border bg-background/95 py-3 backdrop-blur">
        <label className="flex items-center gap-2 text-sm">
          {t('locale')}
          <select className="rounded border border-border bg-surface px-2 py-1" value={locale} onChange={(e) => setLocale(e.target.value as Locale)}>
            {LOCALES.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
        </label>
        {toggle(t('photos'), withPhotos, setWithPhotos)}
        {toggle(t('guides'), guides, setGuides)}
        {toggle(t('longNames'), long, setLong)}
      </div>

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {templates.map((tpl) => (
          <section key={tpl.id} className="rounded-2xl border border-border bg-surface p-4 shadow-sm">
            <header className="mb-3 flex items-start justify-between gap-2">
              <div>
                <h2 className="font-medium">{tpl.name[locale]}</h2>
                <p className="text-xs text-muted">
                  {tpl.slug} · {tpl.category} · {tpl.styleTags.join(', ')}
                </p>
              </div>
            </header>
            <div className="flex items-end justify-center gap-3">
              {tpl.layouts.map((layout) => {
                const r = rendered[`${optsKey}|${layout.id}`];
                return (
                  <figure key={layout.id} className="text-center">
                    <div
                      className="flex items-center justify-center bg-background text-xs text-muted"
                      style={{ height: 280, aspectRatio: `${layout.canvas.width} / ${layout.canvas.height}` }}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element -- dataURL 预览图，无需 next/image 优化 */}
                      {r ? <img src={r.url} alt={layout.id} className="h-full w-auto shadow" /> : t('rendering')}
                    </div>
                    <figcaption className="mt-1 text-xs text-muted">
                      {layout.size} · {layout.photoSlots.length}P
                      {r && r.overflow.length > 0 && <span className="ml-1 text-red-600">{t('overflow')}: {r.overflow.join(', ')}</span>}
                    </figcaption>
                  </figure>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
