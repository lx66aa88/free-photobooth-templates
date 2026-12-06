/**
 * 顶部导航：Logo、模板浏览（悬停展开大菜单）、教程、常见问题、搜索、语言、收藏、GitHub。
 * 手机端收进抽屉菜单。
 */
import { getLocale, getTranslations } from 'next-intl/server';
import { Suspense } from 'react';
import { Link } from '@/i18n/navigation';
import type { Locale, SizeId } from '@/lib/types/template';
import { SearchBox } from '../search/SearchBox';
import { FavoritesLink } from '../favorites/FavoritesLink';
import { GithubLink } from './GithubLink';
import { LocaleSwitcher } from './LocaleSwitcher';
import { buildMenu, type MenuItem } from './menu';
import { MobileNav } from './MobileNav';

export function BrandMark({ name }: { name: string }) {
  return (
    <span className="flex min-w-0 items-center gap-2">
      {/* Logo：三格照片条的简化图形 */}
      <svg aria-hidden viewBox="0 0 24 24" className="size-7 shrink-0">
        <rect x="6" y="1.5" width="12" height="21" rx="2.5" fill="var(--clay)" />
        <rect x="8.2" y="3.8" width="7.6" height="4.6" rx="1" fill="var(--background)" />
        <rect x="8.2" y="9.7" width="7.6" height="4.6" rx="1" fill="var(--background)" />
        <rect x="8.2" y="15.6" width="7.6" height="2.4" rx="1" fill="var(--background)" opacity="0.7" />
      </svg>
      {/* 手机上字号略小，375 宽也能完整显示站名 */}
      <span className="truncate font-serif text-[17px] font-semibold tracking-[0.02em] sm:text-[19px] sm:tracking-[0.04em]">{name}</span>
    </span>
  );
}

function MenuColumn({ title, items, allHref, allLabel }: { title: string; items: MenuItem[]; allHref?: string; allLabel?: string }) {
  return (
    <div>
      <h3 className="mb-3 text-[13px] font-semibold tracking-wide text-muted">{title}</h3>
      <ul className="space-y-0.5">
        {items.map((it) => (
          <li key={it.href}>
            {it.count > 0 ? (
              <Link href={it.href} className="flex items-center justify-between rounded-[var(--radius-sm)] px-2 py-1.5 text-sm transition-colors duration-150 hover:bg-sunken">
                <span className="flex items-center gap-2">
                  {it.hex && <span className="size-3.5 rounded-full border border-black/10" style={{ background: it.hex }} />}
                  {it.label}
                </span>
                <span className="text-xs text-muted">{it.count}</span>
              </Link>
            ) : (
              <span className="flex items-center justify-between px-2 py-1.5 text-sm text-muted/60">
                <span className="flex items-center gap-2">
                  {it.hex && <span className="size-3.5 rounded-full border border-black/10 opacity-50" style={{ background: it.hex }} />}
                  {it.label}
                </span>
                <span className="text-xs">0</span>
              </span>
            )}
          </li>
        ))}
      </ul>
      {allHref && (
        <Link href={allHref} className="mt-2 inline-block px-2 text-sm font-medium text-brand-strong hover:underline">
          {allLabel} →
        </Link>
      )}
    </div>
  );
}

export async function SiteHeader() {
  const locale = (await getLocale()) as Locale;
  const t = await getTranslations('nav');
  const ts = await getTranslations('sizes');
  const menu = buildMenu(locale, (s: SizeId) => ts(s));
  const navLink = 'inline-flex min-h-10 items-center rounded-full px-3 text-sm text-foreground/80 transition-colors duration-150 hover:bg-foreground/5 hover:text-foreground';

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/92 backdrop-blur-md">
      <div className="mx-auto flex h-[var(--header-h)] max-w-7xl items-center gap-2 px-4">
        <MobileNav menu={menu} />
        {/* 站名在很窄的屏幕上允许截断，避免顶栏撑出横向滚动 */}
        <Link href="/" className="mr-2 min-w-0">
          <BrandMark name={t('brand')} />
        </Link>

        <nav aria-label={t('main')} className="hidden items-center lg:flex">
          {/* 大菜单：悬停或键盘聚焦时展开 */}
          <div className="group static">
            <Link href="/templates" className={`${navLink} flex items-center gap-1`}>
              {t('browse')}
              <svg aria-hidden viewBox="0 0 12 12" className="size-3 transition-transform group-hover:rotate-180" fill="none" stroke="currentColor" strokeWidth="1.6">
                <path d="m3 4.5 3 3 3-3" />
              </svg>
            </Link>
            <div className="invisible absolute inset-x-0 top-full border-b border-border bg-surface opacity-0 shadow-[var(--shadow-lg)] transition duration-200 group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100">
              <div className="mx-auto grid max-w-7xl grid-cols-4 gap-8 px-4 py-6">
                <MenuColumn title={t('byScene')} items={menu.scenes} allHref="/templates" allLabel={t('viewAll')} />
                <MenuColumn title={t('byLayout')} items={menu.layouts} />
                <MenuColumn title={t('byStyle')} items={menu.styles} />
                <div>
                  <h3 className="mb-3 text-[13px] font-semibold tracking-wide text-muted">{t('byColor')}</h3>
                  <div className="grid grid-cols-6 gap-2">
                    {menu.colors.map((c) =>
                      c.count > 0 ? (
                        <Link key={c.href} href={c.href} title={`${c.label} (${c.count})`} className="size-8 rounded-full border border-black/10 transition-transform hover:scale-110" style={{ background: c.hex }}>
                          <span className="sr-only">{c.label}</span>
                        </Link>
                      ) : (
                        <span key={c.href} title={c.label} className="size-8 rounded-full border border-black/10 opacity-30" style={{ background: c.hex }} />
                      ),
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
          <Link href="/guides" className={navLink}>
            {t('guides')}
          </Link>
          <Link href="/faq" className={navLink}>
            {t('faq')}
          </Link>
        </nav>

        <div className="ml-auto hidden w-full min-w-0 max-w-xs md:block">
          <SearchBox />
        </div>
        <div className="ml-auto flex shrink-0 items-center gap-1 md:ml-2">
          <Suspense fallback={<span className="h-10 w-16" />}>
            <LocaleSwitcher compact />
          </Suspense>
          <FavoritesLink />
          {/* 手机上 GitHub 入口在抽屉菜单里，顶栏只在 sm 以上显示 */}
          <GithubLink label={t('github')} className="hidden sm:inline-flex" />
        </div>
      </div>
    </header>
  );
}
