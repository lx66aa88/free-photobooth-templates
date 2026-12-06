/**
 * 模板详情页：/[locale]/templates/[slug]
 * 左：大预览 + 版式切换；右：名称/标签、一键换名、下载 PNG、规格表、授权说明；下：同场景相关推荐。
 * 每个模板在构建时预渲染（静态 HTML），换名与导出在浏览器里完成。
 */
import { getTranslations } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { locale as rootLocale } from 'next/root-params';
import { DetailActions } from '@/components/detail/DetailActions';
import { TemplateWorkspace } from '@/components/detail/TemplateWorkspace';
import { FormatTags } from '@/components/template/badges';
import { TemplateCard } from '@/components/template/TemplateCard';
import { Link } from '@/i18n/navigation';
import { licenseById, taxonomy } from '@/lib/dictionaries';
import { templatesHref } from '@/lib/query';
import { repo, toSummary } from '@/lib/repo';
import { withoutBase } from '@/lib/base-path';
import { alternates } from '@/lib/seo';
import { fullBleedSize, pxToMm, SIZES } from '@/lib/sizes';
import type { Locale, Template } from '@/lib/types/template';

export function generateStaticParams() {
  return repo.all().map((t) => ({ slug: t.slug }));
}

export async function generateMetadata({ params }: PageProps<'/[locale]/templates/[slug]'>) {
  const { slug } = await params;
  const tpl = repo.getBySlug(slug);
  const locale = (await rootLocale()) as Locale;
  if (!tpl) return {};
  const t = await getTranslations('detail');
  const category = taxonomy.categories.find((c) => c.id === tpl.category)?.label[locale] ?? '';
  const sizes = tpl.layouts.map((l) => l.size.replace('x', '×')).join(' / ');
  const cover = toSummary(tpl).cover;
  return {
    title: tpl.name[locale],
    description: t('metaDescription', { name: tpl.name[locale], category, sizes }),
    alternates: alternates(locale, `/templates/${tpl.slug}`),
    openGraph: { images: [{ url: withoutBase(cover.preview[locale]), width: Math.round(1400 * cover.aspect), height: 1400 }] },
  };
}

/** 标题区：名称、收藏与分享、场景与风格标签、配色、可用尺寸 */
async function Header({ tpl, locale }: { tpl: Template; locale: Locale }) {
  const category = taxonomy.categories.find((c) => c.id === tpl.category);
  const chip = 'chip';
  return (
    <div>
      <div className="flex items-start justify-between gap-3">
        <h1 className="t-h1 text-balance">{tpl.name[locale]}</h1>
        <DetailActions id={tpl.id} name={tpl.name[locale]} />
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        {category && (
          <Link href={templatesHref({ category: [category.id] })} className={chip}>
            {category.label[locale]}
          </Link>
        )}
        {tpl.styleTags.map((s) => {
          const st = taxonomy.styles.find((x) => x.id === s);
          return st ? (
            <Link key={s} href={templatesHref({ style: [s] })} className={chip}>
              {st.label[locale]}
            </Link>
          ) : null;
        })}
        {tpl.colors.map((c) => {
          const col = taxonomy.colors.find((x) => x.id === c);
          return col ? (
            <Link key={c} href={templatesHref({ color: [c] })} title={col.label[locale]} className="size-8 rounded-full border border-black/10 transition-transform duration-150 hover:scale-110" style={{ background: col.hex }}>
              <span className="sr-only">{col.label[locale]}</span>
            </Link>
          ) : null;
        })}
      </div>
      <div className="mt-3">
        <FormatTags formats={toSummary(tpl).formats} />
      </div>
    </div>
  );
}

/** 规格表：每个版式一列，所有数字都来自 sizes.ts（与导出、校验同一来源） */
async function SpecTable({ tpl }: { tpl: Template }) {
  const t = await getTranslations('detail');
  const ts = await getTranslations('sizes');
  const mm = (px: number, dpi: number) => `${pxToMm(px, dpi).toFixed(1)} mm`;
  const rows: { label: string; cell: (l: Template['layouts'][number]) => string }[] = [
    { label: t('specFinished'), cell: (l) => (SIZES[l.size].inches ? `${SIZES[l.size].inches!.w} × ${SIZES[l.size].inches!.h} in` : t('specScreen')) },
    { label: t('specPixels'), cell: (l) => `${l.canvas.width} × ${l.canvas.height}` },
    { label: t('specPixelsBleed'), cell: (l) => { const f = fullBleedSize(l.canvas); return `${f.width} × ${f.height}`; } },
    { label: t('specDpi'), cell: (l) => `${l.canvas.dpi} dpi` },
    { label: t('specBleed'), cell: (l) => (l.canvas.bleed ? `${l.canvas.bleed} px · ${mm(l.canvas.bleed, l.canvas.dpi)}` : t('none')) },
    { label: t('specSafe'), cell: (l) => `${l.canvas.safeArea} px · ${mm(l.canvas.safeArea, l.canvas.dpi)}` },
    { label: t('specPhotos'), cell: (l) => t('photoCount', { count: l.photoSlots.length }) },
    { label: t('specFormat'), cell: () => t('specFormatValue') },
  ];
  return (
    <section aria-labelledby="specs-title" className="panel">
      <h2 id="specs-title" className="t-h3">
        {t('specsTitle')}
      </h2>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border text-left">
              <th scope="col" className="py-2 pr-3 font-normal text-muted" />
              {tpl.layouts.map((l) => (
                <th key={l.id} scope="col" className="py-2 pr-3 font-semibold">
                  {ts(l.size)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.label} className="border-b border-border last:border-0">
                <th scope="row" className="py-2 pr-3 text-left font-normal text-muted">
                  {r.label}
                </th>
                {tpl.layouts.map((l) => (
                  <td key={l.id} className="py-2 pr-3 tabular-nums">
                    {r.cell(l)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

/** 授权说明（通俗版） */
async function LicenseBox({ tpl, locale }: { tpl: Template; locale: Locale }) {
  const t = await getTranslations('detail');
  const lic = licenseById(tpl.licenseId);
  if (!lic) return null;
  return (
    <section aria-labelledby="license-title" className="panel">
      <h2 id="license-title" className="t-h3">
        {t('licenseTitle')} · {lic.name[locale]}
      </h2>
      <p className="mt-1 text-sm text-muted">{lic.summary[locale]}</p>
      <ul className="mt-3 space-y-1.5 text-sm">
        {lic.can.map((c, i) => (
          <li key={`c${i}`} className="flex gap-2">
            <span aria-hidden className="text-emerald-600">✓</span>
            {c[locale]}
          </li>
        ))}
        {lic.cannot.map((c, i) => (
          <li key={`n${i}`} className="flex gap-2">
            <span aria-hidden className="text-rose-600">✕</span>
            {c[locale]}
          </li>
        ))}
      </ul>
      <Link href="/license" className="mt-3 inline-block text-sm font-medium text-brand-strong hover:underline">
        {t('licenseMore')} →
      </Link>
    </section>
  );
}

export default async function TemplateDetailPage({ params }: PageProps<'/[locale]/templates/[slug]'>) {
  const { slug } = await params;
  const tpl = repo.getBySlug(slug);
  if (!tpl) notFound();
  const locale = (await rootLocale()) as Locale;
  const t = await getTranslations('detail');
  const category = taxonomy.categories.find((c) => c.id === tpl.category);
  const related = repo.related(tpl, 8);
  const siblings = repo.siblings(tpl);

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-6">
      <nav aria-label={t('breadcrumbLabel')} className="mb-5 text-sm text-muted">
        <Link href="/templates" className="hover:text-foreground">
          {t('breadcrumb')}
        </Link>
        {category && (
          <>
            <span className="mx-2">/</span>
            <Link href={templatesHref({ category: [category.id] })} className="hover:text-foreground">
              {category.label[locale]}
            </Link>
          </>
        )}
      </nav>

      <TemplateWorkspace template={tpl} header={<Header tpl={tpl} locale={locale} />} specs={<SpecTable tpl={tpl} />} license={<LicenseBox tpl={tpl} locale={locale} />} />

      {siblings.length > 0 && (
        <section className="mt-16">
          <h2 className="t-h2">{t('series')}</h2>
          <p className="mt-1 text-sm text-muted">{t('seriesHint')}</p>
          <ul className="mt-5 grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 md:gap-x-6 md:gap-y-8 lg:grid-cols-4">
            {siblings.map((x) => (
              <li key={x.id}>
                <TemplateCard template={x} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {related.length > 0 && (
        <section className="mt-16">
          <h2 className="t-h2">{t('related', { category: category?.label[locale] ?? '' })}</h2>
          <ul className="mt-5 grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 md:gap-x-6 md:gap-y-8 lg:grid-cols-4">
            {related.map((x) => (
              <li key={x.id}>
                <TemplateCard template={x} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
