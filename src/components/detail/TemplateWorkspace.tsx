'use client';

/**
 * 详情页交互区（设计系统 V2）：
 * - 左：主图（实时预览）。点图或“全屏查看”打开全屏，可缩放、拖动、滑动切换版式；
 *   主图是“列表 → 详情”共享元素过渡的终点（.hero-vt）。
 * - 右：实时编辑面板——名字 / 日期 / 文字、文字颜色、版式，改动立即反映到主图；下载用的也是同一份设置。
 * - 手机：底部常驻“下载”按钮，点一下跳到下载区。
 * 规格表、授权说明、标题区是服务端渲染好的内容，通过 props 传进来放到右栏。
 */
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Link } from '@/i18n/navigation';
import type { RenderOptions } from '@/lib/render/renderer';
import { demoValues, samplePhotosFor } from '@/lib/render/samples';
import { templateVariables, variablesInText } from '@/lib/render/variables';
import type { Layout, Locale, Template, VariableKey, VariableValues } from '@/lib/types/template';
import { DownloadPanel } from './DownloadPanel';
import { Lightbox } from './Lightbox';
import { LivePreview } from './LivePreview';
import { RenameForm } from './RenameForm';

const STUDIO_KEY = 'ptb:studio';
const COVER_ORDER = ['4x6', '5x5', '6x4', '2x6', 'welcome'];

/** 文字颜色：统一改模板里所有文字的颜色（预览和下载一致）；null = 模板原色 */
const TEXT_COLORS = [
  { id: 'ink', hex: '#141413' },
  { id: 'white', hex: '#FFFFFF' },
  { id: 'gold', hex: '#B08D57' },
  { id: 'clay', hex: '#C0603F' },
  { id: 'wine', hex: '#8E3F52' },
  { id: 'forest', hex: '#2F4F3E' },
  { id: 'mist', hex: '#3B5677' },
] as const;

function TextColorPicker({ value, onChange }: { value: string | null; onChange: (hex: string | null) => void }) {
  const t = useTranslations('detail');
  const swatch = 'relative flex size-9 items-center justify-center rounded-full border border-black/10 transition-transform duration-150 hover:scale-110';
  const ring = 'ring-2 ring-brand ring-offset-2 ring-offset-surface';
  return (
    <section aria-labelledby="color-title" className="panel">
      <h2 id="color-title" className="t-h3">
        {t('textColor')}
      </h2>
      <p className="mt-1 text-sm text-muted">{t('textColorDesc')}</p>
      <div role="radiogroup" aria-labelledby="color-title" className="mt-3 flex flex-wrap items-center gap-2.5">
        <button type="button" role="radio" aria-checked={value === null} onClick={() => onChange(null)} className={`${swatch} ${value === null ? ring : ''}`} title={t('colorDefault')}>
          <span className="sr-only">{t('colorDefault')}</span>
          <svg aria-hidden viewBox="0 0 36 36" className="size-full rounded-full">
            <path d="M18 0a18 18 0 0 1 0 36z" fill="#141413" />
            <path d="M18 0a18 18 0 0 0 0 36z" fill="#F0EEE6" />
          </svg>
        </button>
        {TEXT_COLORS.map((c) => (
          <button
            key={c.id}
            type="button"
            role="radio"
            aria-checked={value === c.hex}
            onClick={() => onChange(c.hex)}
            title={t(`color_${c.id}`)}
            className={`${swatch} ${value === c.hex ? ring : ''}`}
            style={{ background: c.hex }}
          >
            <span className="sr-only">{t(`color_${c.id}`)}</span>
          </button>
        ))}
      </div>
    </section>
  );
}

export function TemplateWorkspace({ template, header, specs, license }: { template: Template; header: ReactNode; specs: ReactNode; license: ReactNode }) {
  const t = useTranslations('detail');
  const locale = useLocale() as Locale;
  const initialLayout = [...template.layouts].sort((a, b) => COVER_ORDER.indexOf(a.size) - COVER_ORDER.indexOf(b.size))[0];
  const [layoutId, setLayoutId] = useState(initialLayout.id);
  const layout = template.layouts.find((l) => l.id === layoutId) ?? initialLayout;

  const keys = useMemo(() => templateVariables(template), [template]);
  const samples = useMemo(() => demoValues(template, locale), [template, locale]);
  const [values, setValues] = useState<VariableValues>(samples);
  const [logo, setLogo] = useState<{ url: string; name: string } | null>(null);
  const [showPhotos, setShowPhotos] = useState(true);
  const [guides, setGuides] = useState(false);
  const [overflow, setOverflow] = useState<string[]>([]);
  const [textColor, setTextColor] = useState<string | null>(null);
  const [fullscreen, setFullscreen] = useState(false);
  const [previewSrc, setPreviewSrc] = useState(layout.assets.preview[locale]);

  // 商家名称记在本机：换模板时自动带上（挂载后读取，避免服务端/客户端渲染不一致）
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STUDIO_KEY);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- 挂载时从浏览器存储同步一次
      if (saved) setValues((v) => ({ ...v, studio: saved }));
    } catch {
      // 无法读取本地存储时使用示例值
    }
  }, []);

  // 释放上传 Logo 占用的内存
  useEffect(() => () => {
    if (logo) URL.revokeObjectURL(logo.url);
  }, [logo]);

  const change = (key: VariableKey, value: string) => {
    setValues((v) => ({ ...v, [key]: value }));
    if (key === 'studio') {
      try {
        localStorage.setItem(STUDIO_KEY, value);
      } catch {
        // 忽略
      }
    }
  };

  // 选了文字颜色：所有文字统一换色。预览和下载用的是同一个版式对象，保证所见即所得
  const shown: Layout = useMemo(() => (textColor ? { ...layout, texts: layout.texts.map((x) => ({ ...x, color: textColor })) } : layout), [layout, textColor]);

  const options: RenderOptions = {
    locale,
    values,
    photos: showPhotos ? samplePhotosFor(layout, template.category) : undefined,
    logoUrl: logo?.url ?? null,
    mode: 'design',
    guides,
  };

  // 放不下的文字 → 对应到表单字段，在字段下方提示
  const tooLong = [...new Set(layout.texts.filter((x) => overflow.includes(x.id)).flatMap((x) => variablesInText(x.text)))];
  const name = template.name[locale];

  return (
    <div className="grid gap-8 pb-24 lg:grid-cols-[minmax(0,1fr)_26rem] lg:gap-10 lg:pb-0">
      {/* 左：主图 */}
      <div className="lg:sticky lg:top-[calc(var(--header-h)+24px)] lg:self-start">
        {/* hero-vt：列表卡片放大过来的目标位置（共享元素过渡，见 ui/morph.ts） */}
        <div data-hero={template.slug} className="hero-vt relative rounded-[var(--radius-xl)] bg-sunken p-5 sm:p-8" style={{ height: 'min(76vh, 46rem)' }}>
            <LivePreview layout={shown} options={options} placeholder={layout.assets.preview[locale]} alt={name} onRendered={setOverflow} onImage={setPreviewSrc} />
            {/* 点图片任意位置也能打开全屏（鼠标操作的便捷入口；键盘和读屏用下面的按钮） */}
            <button type="button" tabIndex={-1} aria-hidden onClick={() => setFullscreen(true)} className="absolute inset-0 cursor-zoom-in rounded-[inherit]" />
            <button type="button" onClick={() => setFullscreen(true)} className="btn btn-secondary btn-sm absolute bottom-3 right-3 shadow-[var(--shadow-sm)]">
              <svg aria-hidden viewBox="0 0 20 20" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3.5 7.5v-4h4M16.5 7.5v-4h-4M3.5 12.5v4h4M16.5 12.5v4h-4" />
              </svg>
              {t('fullscreen')}
            </button>
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
          <div role="tablist" aria-label={t('layouts')} className="flex flex-wrap gap-3">
            {template.layouts.map((l) => (
              <button
                key={l.id}
                type="button"
                role="tab"
                aria-selected={l.id === layout.id}
                onClick={() => setLayoutId(l.id)}
                className={`flex items-center gap-2.5 rounded-[var(--radius-md)] border p-1.5 pr-3 text-sm transition-colors duration-150 ${l.id === layout.id ? 'border-brand bg-brand-tint' : 'border-border bg-surface hover:border-foreground/40'}`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- 静态缩略图 */}
                <img src={l.assets.sample[locale]} alt="" className="h-14 w-auto rounded-[6px]" />
                <span className="text-left">
                  <span className="block font-semibold">{l.size.replace('x', '×')}</span>
                  <span className="block text-xs text-muted">{t('photoCount', { count: l.photoSlots.length })}</span>
                </span>
              </button>
            ))}
          </div>
          <div className="flex gap-4 text-sm">
            <label className="flex min-h-9 items-center gap-2">
              <input type="checkbox" checked={showPhotos} onChange={(e) => setShowPhotos(e.target.checked)} className="size-4 accent-[var(--accent)]" />
              {t('showPhotos')}
            </label>
            <label className="flex min-h-9 items-center gap-2">
              <input type="checkbox" checked={guides} onChange={(e) => setGuides(e.target.checked)} className="size-4 accent-[var(--accent)]" />
              {t('guides')}
            </label>
          </div>
        </div>
        {guides && <p className="mt-3 text-xs text-muted">{t('guidesLegend')}</p>}
      </div>

      {/* 右：编辑与操作 */}
      <div className="space-y-4">
        {header}
        <RenameForm
          keys={keys}
          values={values}
          onChange={change}
          onReset={() => setValues(samples)}
          onClear={() => setValues({})}
          logoName={logo?.name ?? null}
          onLogo={(file) => setLogo(file ? { url: URL.createObjectURL(file), name: file.name } : null)}
          tooLong={tooLong}
        />
        <TextColorPicker value={textColor} onChange={setTextColor} />
        <DownloadPanel layout={shown} slug={template.slug} options={options} />
        <div className="grid grid-cols-2 gap-3">
          <Link href={`/editor?t=${template.slug}&size=${layout.size}`} className="btn btn-secondary">
            {t('openEditor')}
          </Link>
          <Link href={`/batch?t=${template.slug}`} className="btn btn-secondary">
            {t('batch')}
          </Link>
        </div>
        {specs}
        {license}
      </div>

      {/* 手机：底部常驻下载入口 */}
      <div data-mobile-bar className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-background/95 p-3 backdrop-blur-md lg:hidden">
        <a href="#download" className="btn btn-primary btn-lg btn-block">
          {t('downloadTitle')}
        </a>
      </div>

      <Lightbox
        open={fullscreen}
        onClose={() => setFullscreen(false)}
        src={previewSrc}
        alt={name}
        items={template.layouts.map((l) => ({ id: l.id, label: l.size.replace('x', '×'), thumb: l.assets.sample[locale] }))}
        activeId={layout.id}
        onSelect={setLayoutId}
      />
    </div>
  );
}
