/**
 * 使用教程：六篇分步骤教程（上手、导入照相亭软件、打印、批量生成、编辑器、品牌设置）。
 * 桌面端左侧目录吸附；手机端目录横排可滑动。每一步都对应网站上真实的按钮和选项。
 */
import { getTranslations } from 'next-intl/server';
import { locale as rootLocale } from 'next/root-params';
import { alternates, openGraph } from '@/lib/seo';
import type { Locale } from '@/lib/types/template';

interface Guide {
  id: string;
  title: string;
  steps: string[];
  tip?: string;
}

export async function generateMetadata() {
  const t = await getTranslations('guides');
  const locale = (await rootLocale()) as Locale;
  return { title: t('title'), description: t('intro'), alternates: alternates(locale, '/guides'), openGraph: openGraph(locale, '/guides') };
}

export default async function GuidesPage() {
  const t = await getTranslations('guides');
  const guides = t.raw('items') as Guide[];

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-12">
      <h1 className="t-h1">{t('title')}</h1>
      <p className="mt-2 max-w-2xl text-muted">{t('intro')}</p>

      <div className="mt-10 grid gap-10 lg:grid-cols-[14rem_minmax(0,1fr)]">
        <nav aria-label={t('toc')} className="lg:sticky lg:top-[calc(var(--header-h)+24px)] lg:self-start">
          <p className="mb-2 hidden text-[13px] font-semibold tracking-wide text-muted lg:block">{t('toc')}</p>
          <ol className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 lg:mx-0 lg:flex-col lg:gap-0.5 lg:px-0">
            {guides.map((g, i) => (
              <li key={g.id} className="shrink-0">
                <a href={`#${g.id}`} className="chip lg:min-h-10 lg:w-full lg:justify-start lg:rounded-[var(--radius-sm)] lg:border-0 lg:bg-transparent lg:px-2.5 lg:hover:bg-sunken">
                  <span className="text-xs tabular-nums text-muted">0{i + 1}</span>
                  {g.title}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <div className="space-y-6">
          {guides.map((g, i) => (
            <article key={g.id} id={g.id} className="panel scroll-mt-[calc(var(--header-h)+24px)] sm:p-8">
              <p className="t-eyebrow">0{i + 1}</p>
              <h2 className="t-h2 mt-1">{g.title}</h2>
              <ol className="mt-5 space-y-4">
                {g.steps.map((s, n) => (
                  <li key={n} className="flex gap-3.5">
                    <span aria-hidden className="flex size-7 shrink-0 items-center justify-center rounded-full bg-sunken text-sm font-semibold tabular-nums">
                      {n + 1}
                    </span>
                    <p className="pt-0.5 leading-relaxed">{s}</p>
                  </li>
                ))}
              </ol>
              {g.tip && (
                <p className="mt-6 rounded-[var(--radius-md)] bg-sunken px-4 py-3 text-sm leading-relaxed">
                  <span className="mr-2 font-semibold text-brand-strong">{t('tipLabel')}</span>
                  {g.tip}
                </p>
              )}
            </article>
          ))}
        </div>
      </div>
    </main>
  );
}
