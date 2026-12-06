/**
 * 常见问题：按主题分组的问答（原生 <details> 折叠，不依赖脚本）。
 * 答案里的模板数量从模板库实时统计；页面带 FAQPage 结构化数据，便于搜索引擎展示问答。
 */
import { getTranslations } from 'next-intl/server';
import { locale as rootLocale } from 'next/root-params';
import { Link } from '@/i18n/navigation';
import { repo } from '@/lib/repo';
import { alternates, openGraph } from '@/lib/seo';
import { GITHUB_URL, ISSUES_NEW_URL } from '@/lib/site';
import type { Locale } from '@/lib/types/template';

interface FaqItem {
  q: string;
  a: string;
  link?: { href: string; label: string };
}
interface FaqGroup {
  title: string;
  items: FaqItem[];
}

export async function generateMetadata() {
  const t = await getTranslations('faq');
  const locale = (await rootLocale()) as Locale;
  return { title: t('title'), description: t('intro'), alternates: alternates(locale, '/faq'), openGraph: openGraph(locale, '/faq') };
}

export default async function FaqPage() {
  const t = await getTranslations('faq');
  const all = repo.summaries();
  // 文案里的 {total} 换成模板数量；链接里的 {github} / {issues} 换成开源仓库地址
  const vars: Record<string, string> = { total: String(all.length), github: GITHUB_URL, issues: ISSUES_NEW_URL };
  const fill = (s: string) => s.replace(/\{(total|github|issues)\}/g, (_, k: string) => vars[k]);
  const groups = (t.raw('groups') as FaqGroup[]).map((g) => ({
    ...g,
    items: g.items.map((it) => ({ ...it, a: fill(it.a), link: it.link && { ...it.link, href: fill(it.link.href) } })),
  }));

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: groups.flatMap((g) => g.items.map((it) => ({ '@type': 'Question', name: it.q, acceptedAnswer: { '@type': 'Answer', text: it.a } }))),
  };

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-12">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
      <h1 className="t-h1">{t('title')}</h1>
      <p className="mt-2 text-muted">{t('intro')}</p>

      <div className="mt-10 space-y-10">
        {groups.map((g, gi) => (
          <section key={g.title} aria-labelledby={`faq-g${gi}`}>
            <h2 id={`faq-g${gi}`} className="t-h2">
              {g.title}
            </h2>
            <div className="mt-4 space-y-2">
              {g.items.map((it) => (
                <details key={it.q} className="group rounded-[var(--radius-lg)] bg-surface">
                  <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 rounded-[var(--radius-lg)] px-5 py-3 font-semibold transition-colors duration-150 hover:bg-sunken/60 [&::-webkit-details-marker]:hidden">
                    {it.q}
                    <svg aria-hidden viewBox="0 0 20 20" className="size-4 shrink-0 text-muted transition-transform duration-200 group-open:rotate-180" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                      <path d="m5 7.5 5 5 5-5" />
                    </svg>
                  </summary>
                  <div className="px-5 pb-5 leading-relaxed text-foreground/85">
                    <p>{it.a}</p>
                    {it.link &&
                      (it.link.href.startsWith('http') ? (
                        <a href={it.link.href} target="_blank" rel="noopener noreferrer" className="link mt-2 inline-block text-sm">
                          {it.link.label} ↗
                        </a>
                      ) : (
                        <Link href={it.link.href} className="link mt-2 inline-block text-sm">
                          {it.link.label} →
                        </Link>
                      ))}
                  </div>
                </details>
              ))}
            </div>
          </section>
        ))}
      </div>

      <section className="mt-14 rounded-[var(--radius-xl)] bg-sunken p-8 text-center">
        <h2 className="t-h2">{t('more.title')}</h2>
        <p className="mx-auto mt-2 max-w-md text-muted">{t('more.desc')}</p>
        <Link href="/guides" className="btn btn-primary mt-5">
          {t('more.button')}
        </Link>
      </section>
    </main>
  );
}
