/** 授权说明：用通俗语言列出“可以 / 不可以”（内容来自 data/licenses.json） */
import { getTranslations } from 'next-intl/server';
import { locale as rootLocale } from 'next/root-params';
import { licenses } from '@/lib/dictionaries';
import { alternates, openGraph } from '@/lib/seo';
import { GITHUB_URL } from '@/lib/site';
import type { Locale } from '@/lib/types/template';

export async function generateMetadata() {
  const t = await getTranslations('license');
  const locale = (await rootLocale()) as Locale;
  return { title: t('title'), description: t('intro'), alternates: alternates(locale, '/license'), openGraph: openGraph(locale, '/license') };
}

export default async function LicensePage() {
  const locale = (await rootLocale()) as Locale;
  const t = await getTranslations('license');
  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-12">
      <h1 className="t-h1">{t('title')}</h1>
      <p className="mt-3 text-muted">{t('intro')}</p>
      <div className="mt-8 grid gap-6">
        {licenses.map((l) => (
          <section key={l.id} className="panel">
            <h2 className="t-h2">{l.name[locale]}</h2>
            <p className="mt-1 text-sm text-muted">{l.summary[locale]}</p>
            <h3 className="mt-5 text-sm font-semibold text-emerald-700">{t('can')}</h3>
            <ul className="mt-2 space-y-2 text-sm">
              {l.can.map((c, i) => (
                <li key={i} className="flex gap-2">
                  <span aria-hidden className="text-emerald-600">✓</span>
                  {c[locale]}
                </li>
              ))}
            </ul>
            <h3 className="mt-5 text-sm font-semibold text-rose-700">{t('cannot')}</h3>
            <ul className="mt-2 space-y-2 text-sm">
              {l.cannot.map((c, i) => (
                <li key={i} className="flex gap-2">
                  <span aria-hidden className="text-rose-600">✕</span>
                  {c[locale]}
                </li>
              ))}
            </ul>
            <p className="mt-5 text-xs text-muted">{l.attributionRequired ? t('attributionYes') : t('attributionNo')}</p>
            <a href={`${GITHUB_URL}/blob/main/LICENSE`} target="_blank" rel="noopener noreferrer" className="link mt-3 inline-block text-sm">
              {t('fullText')} ↗
            </a>
          </section>
        ))}
      </div>
    </main>
  );
}
