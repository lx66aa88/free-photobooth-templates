/**
 * 首页（设计系统 V2）：
 * 宋体标语 + 分段搜索（场合 | 尺寸 | 风格）→ 分类图标条 → 热门婚礼 / 生日周岁节日 / 最新上架三排模板
 * → 三个卖点 → 按版式 → 按颜色 → 开源引导（GitHub Star / 提模板需求）。全部数据来自本地模板库，页面可以静态预渲染。
 */
import { getTranslations } from 'next-intl/server';
import { locale as rootLocale } from 'next/root-params';
import { CategoryStrip } from '@/components/layout/CategoryStrip';
import { SegmentedSearch } from '@/components/search/SegmentedSearch';
import { TemplateCard } from '@/components/template/TemplateCard';
import { Link } from '@/i18n/navigation';
import { taxonomy } from '@/lib/dictionaries';
import { parseSearch, sortTemplates, templatesHref } from '@/lib/query';
import { repo } from '@/lib/repo';
import { SIZES } from '@/lib/sizes';
import { alternates, openGraph } from '@/lib/seo';
import { GITHUB_URL, ISSUES_NEW_URL } from '@/lib/site';
import { GithubIcon } from '@/components/layout/GithubLink';
import type { Metadata } from 'next';
import type { Locale, SizeId, TemplateSummary } from '@/lib/types/template';

/** 版式入口的小示意图：按真实比例画出纸张轮廓 */
function SizeGlyph({ size }: { size: SizeId }) {
  const s = SIZES[size];
  const scale = 44 / Math.max(s.width, s.height);
  const w = s.width * scale;
  const h = s.height * scale;
  return (
    <svg aria-hidden viewBox="0 0 52 52" className="size-12 shrink-0">
      <rect x={(52 - w) / 2} y={(52 - h) / 2} width={w} height={h} rx="2.5" fill="var(--surface)" stroke="var(--foreground)" strokeWidth="1.5" />
    </svg>
  );
}

/** 大屏一排显示的卡片数（与下面的 lg:grid-cols-6 一致） */
const FIRST_LINE = 6;

/**
 * 一排模板：标题 + “查看全部” + 6 张卡片。
 * priority：只给页面最上面这一排打开，它第一行的卡片图片立即加载（eager，React 也会为它们加 preload），
 * 其余各排保持懒加载，避免首页一次预加载太多图片。
 */
function Row({ title, href, more, items, priority = false }: { title: string; href: string; more: string; items: TemplateSummary[]; priority?: boolean }) {
  if (!items.length) return null;
  return (
    <section className="mx-auto max-w-7xl px-4 pt-12">
      <div className="flex items-end justify-between gap-4">
        <h2 className="t-h2">{title}</h2>
        <Link href={href} className="link shrink-0 text-sm">
          {more} →
        </Link>
      </div>
      <ul className="mt-5 grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 md:gap-x-6 md:gap-y-8 lg:grid-cols-6">
        {items.map((x, i) => (
          <li key={x.id}>
            <TemplateCard template={x} priority={priority && i < FIRST_LINE} />
          </li>
        ))}
      </ul>
    </section>
  );
}

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('home');
  const locale = (await rootLocale()) as Locale;
  // 首页标题用专门的短文案：主关键词放最前面，长度控制在搜索结果能完整显示的范围内（不追加站名）
  return { title: { absolute: t('metaTitle') }, alternates: alternates(locale, '/'), openGraph: openGraph(locale, '/') };
}

export default async function HomePage() {
  const locale = (await rootLocale()) as Locale;
  const t = await getTranslations('home');
  const ts = await getTranslations('sizes');
  const tc = await getTranslations('common');
  const tsearch = await getTranslations('search');
  const all = repo.summaries();
  // 推荐排序（按系列轮流出场，新老模板交替），每排取前 6 个
  const recommended = sortTemplates(all, 'recommended');
  const weddings = recommended.filter((x) => x.category === 'wedding');
  const party = recommended.filter((x) => ['birthday', 'first-birthday', 'holiday', 'graduation', 'general'].includes(x.category));
  const newest = sortTemplates(all, 'newest');
  const examples = t.raw('examples') as string[];
  const count = (pred: (x: TemplateSummary) => boolean) => all.filter(pred).length;

  const rows = [weddings.slice(0, 6), party.slice(0, 6), newest.slice(0, 6)];

  const SIZE_ORDER: SizeId[] = ['2x6', '4x6', '6x4', '5x5', 'welcome'];
  const sizes = SIZE_ORDER.map((size) => ({ size, label: ts(size), count: count((x) => x.sizes.includes(size)) })).filter((e) => e.count > 0);
  const scenes = taxonomy.categories.map((c) => ({ id: c.id, label: c.label[locale], count: count((x) => x.category === c.id) })).filter((c) => c.count > 0);

  return (
    <main>
      {/* 首屏：标语 + 分段搜索 */}
      <section className="px-4 pb-2 pt-12 text-center sm:pt-14">
        <p className="t-eyebrow">{t('eyebrow', { count: all.length })}</p>
        <h1 className="t-display mx-auto mt-2 max-w-3xl text-balance">{t('heroTitle')}</h1>
        <p className="mx-auto mt-3 max-w-2xl text-pretty text-muted">{t('heroSubtitle')}</p>
        <div className="mt-8">
          <SegmentedSearch
            options={{
              category: scenes.map((c) => ({ id: c.id, label: c.label })),
              size: sizes.map((s) => ({ id: s.size, label: s.label })),
              style: taxonomy.styles.map((s) => ({ id: s.id, label: s.label[locale] })),
            }}
            labels={{
              segment: { category: t('segScene'), size: t('segSize'), style: t('segStyle') },
              pick: { category: t('pickScene'), size: t('pickSize'), style: t('pickStyle') },
              any: t('any'),
              submit: tsearch('submit'),
            }}
          />
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-sm">
          <span className="text-muted">{t('try')}</span>
          {examples.map((ex) => (
            <Link key={ex} href={templatesHref(parseSearch(ex))} className="chip">
              {ex}
            </Link>
          ))}
        </div>
      </section>

      {/* 分类图标条 */}
      <CategoryStrip locale={locale} allLabel={t('all')} className="mt-8" />

      <Row title={t('rowWedding')} href={templatesHref({ category: ['wedding'] })} more={t('viewAllCount', { count: weddings.length })} items={rows[0]} priority />
      <Row title={t('rowParty')} href="/templates" more={t('viewAll')} items={rows[1]} />
      <Row title={t('newest')} href={templatesHref({ sort: 'newest' })} more={t('viewAll')} items={rows[2]} />

      <div className="mx-auto max-w-7xl px-4">
        {/* 三个卖点 */}
        <section className="mt-16 grid gap-10 border-t border-border pt-12 md:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div key={i}>
              <p className="t-eyebrow">0{i + 1}</p>
              <h3 className="mt-1 font-serif text-[19px] font-semibold">{t(`feature${i}Title`)}</h3>
              <p className="mt-1.5 leading-relaxed text-muted">{t(`feature${i}Desc`)}</p>
            </div>
          ))}
        </section>

        {/* 按版式 */}
        <section className="pt-16">
          <h2 className="t-h2">{t('byLayout')}</h2>
          <div className="mt-5 grid grid-cols-2 gap-4 md:grid-cols-4">
            {sizes.map(({ size, label, count: n }) => (
              <Link key={size} href={templatesHref({ size: [size] })} className="flex items-center gap-4 rounded-[var(--radius-lg)] bg-surface p-4 transition duration-300 ease-[var(--ease-out)] hover:-translate-y-1 hover:shadow-[var(--shadow-md)]">
                <SizeGlyph size={size} />
                <div>
                  <p className="font-semibold">{label}</p>
                  <p className="text-sm text-muted">{tc('templateCount', { count: n })}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* 按颜色 */}
        <section className="pt-16">
          <h2 className="t-h2">{t('byColor')}</h2>
          <ul className="mt-5 flex flex-wrap gap-3">
            {taxonomy.colors.map((c) => {
              const n = count((x) => x.colors.includes(c.id));
              if (!n) return null;
              return (
                <li key={c.id}>
                  <Link href={templatesHref({ color: [c.id] })} className="chip min-h-10 gap-2.5 pl-1.5 pr-4">
                    <span className="size-7 rounded-full border border-black/10" style={{ background: c.hex }} />
                    {c.label[locale]}
                    <span className="text-xs text-muted">{n}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>

        {/* 开源引导：去 GitHub 点 Star、提模板需求 */}
        <section className="py-16">
          <div className="flex flex-wrap items-center justify-between gap-8 overflow-hidden rounded-[var(--radius-xl)] bg-sunken p-8 sm:p-14">
            <div className="max-w-xl">
              <h2 className="t-h1">{t('ctaTitle')}</h2>
              <p className="mt-3 text-muted">{t('ctaDesc')}</p>
              <div className="mt-6 flex flex-wrap gap-3">
                <a href={GITHUB_URL} target="_blank" rel="noopener noreferrer" className="btn btn-primary btn-lg gap-2">
                  <GithubIcon />
                  {t('ctaButton')}
                </a>
                <a href={ISSUES_NEW_URL} target="_blank" rel="noopener noreferrer" className="btn btn-secondary btn-lg">
                  {t('ctaRequest')}
                </a>
              </div>
            </div>
            <div aria-hidden className="relative hidden h-60 w-[420px] shrink-0 md:block">
              {weddings.filter((x) => x.cover.size === '4x6').slice(6, 9).map((x, i) => (
                // eslint-disable-next-line @next/next/no-img-element -- 静态效果图
                <img
                  key={x.id}
                  src={x.cover.sample[locale]}
                  alt=""
                  loading="lazy"
                  className={`absolute h-[210px] w-[140px] rounded-[var(--radius-md)] bg-surface object-contain shadow-[var(--shadow-md)] ${i === 0 ? 'left-5 top-8 -rotate-[8deg]' : i === 1 ? 'left-[140px] top-0' : 'left-[260px] top-8 rotate-[8deg]'}`}
                />
              ))}
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
