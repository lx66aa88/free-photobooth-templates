'use client';

/** 手机 / 平板导航：汉堡按钮 + 左侧抽屉（含搜索和分类入口），基于公共 Dialog */
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { Link } from '@/i18n/navigation';
import { GITHUB_URL } from '@/lib/site';
import { SearchBox } from '../search/SearchBox';
import { CloseButton, Dialog } from '../ui/Dialog';
import type { MenuData, MenuItem } from './menu';

function Group({ title, items }: { title: string; items: MenuItem[] }) {
  const shown = items.filter((i) => i.count > 0);
  if (!shown.length) return null;
  return (
    <details className="group border-b border-border py-1">
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between font-semibold">
        {title}
        <svg aria-hidden viewBox="0 0 12 12" className="size-3 transition-transform duration-200 group-open:rotate-180" fill="none" stroke="currentColor" strokeWidth="1.6">
          <path d="m3 4.5 3 3 3-3" />
        </svg>
      </summary>
      <ul className="grid grid-cols-2 gap-1 pb-2">
        {shown.map((i) => (
          <li key={i.href}>
            <Link href={i.href} className="flex min-h-10 items-center gap-2 rounded-[var(--radius-sm)] px-2 text-sm transition-colors duration-150 hover:bg-sunken">
              {i.hex && <span className="size-3.5 rounded-full border border-black/10" style={{ background: i.hex }} />}
              {i.label}
              <span className="ml-auto text-xs text-muted">{i.count}</span>
            </Link>
          </li>
        ))}
      </ul>
    </details>
  );
}

export function MobileNav({ menu }: { menu: MenuData }) {
  const t = useTranslations('nav');
  const [open, setOpen] = useState(false);
  const row = 'flex min-h-12 items-center border-b border-border font-semibold';

  return (
    <div className="lg:hidden">
      <button type="button" onClick={() => setOpen(true)} aria-label={t('menu')} aria-expanded={open} className="btn btn-ghost btn-icon">
        <svg aria-hidden viewBox="0 0 20 20" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
          <path d="M3 5.5h14M3 10h14M3 14.5h14" />
        </svg>
      </button>
      <Dialog open={open} onClose={() => setOpen(false)} label={t('menu')} variant="drawer">
        {/* 点任何链接后自动关闭抽屉 */}
        <div onClick={(e) => (e.target as HTMLElement).closest('a') && setOpen(false)}>
          <div className="mb-3 flex items-center justify-between">
            <span className="font-serif text-lg font-semibold">{t('brand')}</span>
            <CloseButton label={t('close')} onClick={() => setOpen(false)} className="-mr-2" />
          </div>
          <div onSubmit={() => setOpen(false)}>
            <SearchBox />
          </div>
          <nav className="mt-3">
            <Link href="/templates" className={row}>
              {t('allTemplates')}
            </Link>
            <Link href="/favorites" className={row}>
              {t('favorites')}
            </Link>
            <Group title={t('byScene')} items={menu.scenes} />
            <Group title={t('byLayout')} items={menu.layouts} />
            <Group title={t('byStyle')} items={menu.styles} />
            <Group title={t('byColor')} items={menu.colors} />
            <Link href="/guides" className={row}>
              {t('guides')}
            </Link>
            <Link href="/faq" className={row}>
              {t('faq')}
            </Link>
            <a href={GITHUB_URL} target="_blank" rel="noopener noreferrer" className={`${row} border-0`}>
              {t('github')} ↗
            </a>
          </nav>
        </div>
      </Dialog>
    </div>
  );
}
