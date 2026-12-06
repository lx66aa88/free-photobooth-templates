/** 页脚：分类链接、版式、资源（教程 / FAQ / 授权说明 / GitHub / 提需求）、语言 */
import { getLocale, getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import type { Locale, SizeId } from '@/lib/types/template';
import { LOCALE_NAMES } from '@/lib/locales';
import { GITHUB_URL, ISSUES_NEW_URL } from '@/lib/site';
import { buildMenu } from './menu';
import { BrandMark } from './SiteHeader';

export async function SiteFooter() {
  const locale = (await getLocale()) as Locale;
  const t = await getTranslations('footer');
  const tn = await getTranslations('nav');
  const ts = await getTranslations('sizes');
  const menu = buildMenu(locale, (s: SizeId) => ts(s));
  const col = 'space-y-2 text-sm text-muted';
  const link = 'hover:text-foreground';

  return (
    <footer className="site-footer mt-24 border-t border-border bg-sunken">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:grid-cols-2 lg:grid-cols-5">
        <div className="lg:col-span-1">
          <BrandMark name={tn('brand')} />
          <p className="mt-3 text-sm text-muted">{t('tagline')}</p>
        </div>
        <div>
          <h3 className="mb-3 font-serif text-[15px] font-semibold">{tn('byScene')}</h3>
          <ul className={col}>
            {menu.scenes.filter((s) => s.count > 0).map((s) => (
              <li key={s.href}>
                <Link href={s.href} className={link}>
                  {s.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h3 className="mb-3 font-serif text-[15px] font-semibold">{tn('byLayout')}</h3>
          <ul className={col}>
            {menu.layouts.filter((s) => s.count > 0).map((s) => (
              <li key={s.href}>
                <Link href={s.href} className={link}>
                  {s.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h3 className="mb-3 font-serif text-[15px] font-semibold">{t('resources')}</h3>
          <ul className={col}>
            <li><Link href="/guides" className={link}>{tn('guides')}</Link></li>
            <li><Link href="/faq" className={link}>{t('faq')}</Link></li>
            <li><Link href="/license" className={link}>{t('license')}</Link></li>
            <li><a href={GITHUB_URL} target="_blank" rel="noopener noreferrer" className={link}>{t('source')} ↗</a></li>
            <li><a href={ISSUES_NEW_URL} target="_blank" rel="noopener noreferrer" className={link}>{t('request')} ↗</a></li>
          </ul>
        </div>
        <div>
          <h3 className="mb-3 font-serif text-[15px] font-semibold">{tn('language')}</h3>
          <ul className={col}>
            {(Object.keys(LOCALE_NAMES) as Locale[]).map((l) => (
              <li key={l}>
                <Link href="/" locale={l} className={`${link} ${l === locale ? 'font-medium text-foreground' : ''}`}>
                  {LOCALE_NAMES[l]}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="border-t border-border">
        <p className="mx-auto max-w-7xl px-4 py-5 text-xs text-muted">{t('copyright', { year: 2026 })}</p>
      </div>
    </footer>
  );
}
