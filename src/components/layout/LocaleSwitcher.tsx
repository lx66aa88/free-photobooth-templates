'use client';

/** 语言切换：保留当前页面和筛选参数，只换语言前缀 */
import { useLocale, useTranslations } from 'next-intl';
import { useSearchParams } from 'next/navigation';
import { Link, usePathname } from '@/i18n/navigation';
import { LOCALES } from '@/lib/types/template';

import { LOCALE_NAMES } from '@/lib/locales';

export function LocaleSwitcher({ compact = false }: { compact?: boolean }) {
  const t = useTranslations('nav');
  const locale = useLocale();
  const pathname = usePathname();
  const search = useSearchParams().toString();
  const href = search ? `${pathname}?${search}` : pathname;

  return (
    <div className="group relative">
      <button type="button" aria-label={t('language')} className="flex h-10 items-center gap-1.5 rounded-full px-3 text-sm text-muted transition-colors duration-150 hover:bg-foreground/5 hover:text-foreground">
        <svg aria-hidden viewBox="0 0 20 20" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.6">
          <circle cx="10" cy="10" r="7.5" />
          <path d="M2.5 10h15M10 2.5c2.2 2.3 2.2 12.7 0 15M10 2.5c-2.2 2.3-2.2 12.7 0 15" />
        </svg>
        {!compact && LOCALE_NAMES[locale as keyof typeof LOCALE_NAMES]}
      </button>
      <ul className="popover invisible absolute right-0 top-full z-50 mt-1 w-32 opacity-0 transition duration-200 group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100">
        {LOCALES.map((l) => (
          <li key={l}>
            <Link
              href={href}
              locale={l}
              aria-current={l === locale ? 'true' : undefined}
              className={`popover-item ${l === locale ? 'font-semibold text-brand-strong' : ''}`}
            >
              {LOCALE_NAMES[l]}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
