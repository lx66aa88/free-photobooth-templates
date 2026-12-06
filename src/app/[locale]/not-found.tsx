/** 404：页面不存在或模板已下架。给出搜索框、常用入口和场景分类，帮用户重新找到方向。 */
import { getTranslations } from 'next-intl/server';
import { locale as rootLocale } from 'next/root-params';
import { SearchBox } from '@/components/search/SearchBox';
import { Link } from '@/i18n/navigation';
import { taxonomy } from '@/lib/dictionaries';
import { templatesHref } from '@/lib/query';
import { repo } from '@/lib/repo';
import type { Locale } from '@/lib/types/template';

export default async function NotFound() {
  const t = await getTranslations('notFound');
  const locale = (await rootLocale()) as Locale;
  const all = repo.summaries();
  const scenes = taxonomy.categories.filter((c) => all.some((x) => x.category === c.id));

  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-20 text-center">
      <p className="t-eyebrow">404</p>
      <h1 className="t-h1 mt-2">{t('title')}</h1>
      <p className="mx-auto mt-3 max-w-md text-muted">{t('desc')}</p>
      <div className="mx-auto mt-8 max-w-xl text-left">
        <SearchBox size="lg" />
      </div>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link href="/templates" className="btn btn-primary">
          {t('browse')}
        </Link>
        <Link href="/" className="btn btn-secondary">
          {t('home')}
        </Link>
      </div>
      <p className="mt-10 text-sm text-muted">{t('scenes')}</p>
      <ul className="mt-3 flex flex-wrap justify-center gap-2">
        {scenes.map((c) => (
          <li key={c.id}>
            <Link href={templatesHref({ category: [c.id] })} className="chip">
              {c.label[locale]}
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
