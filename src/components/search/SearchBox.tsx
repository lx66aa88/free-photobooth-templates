'use client';

/**
 * 搜索框：输入“粉色 韩式 婚礼”这类组合词，提交时自动拆成筛选条件，跳到列表页。
 * 这样结果页上每个条件都是可单独删除的筛选标签，地址也可以直接分享。
 */
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { useRouter } from '@/i18n/navigation';
import { parseSearch, templatesHref } from '@/lib/query';

export function SearchBox({ size = 'sm', autoFocus = false }: { size?: 'sm' | 'lg'; autoFocus?: boolean }) {
  const t = useTranslations('search');
  const router = useRouter();
  const [text, setText] = useState('');
  const lg = size === 'lg';

  return (
    <form
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        router.push(templatesHref(parseSearch(text)));
      }}
      className={`flex items-center rounded-full border border-border bg-surface transition-shadow transition-[border-color,box-shadow] duration-150 focus-within:border-brand focus-within:shadow-[0_0_0_3px_rgb(217_119_87/0.18)] ${lg ? 'h-14 pl-5 pr-1.5' : 'h-10 pl-4 pr-1'}`}
    >
      <svg aria-hidden viewBox="0 0 20 20" className={`shrink-0 text-muted ${lg ? 'size-5' : 'size-4'}`} fill="none" stroke="currentColor" strokeWidth="1.8">
        <circle cx="9" cy="9" r="6" />
        <path d="m14 14 4 4" strokeLinecap="round" />
      </svg>
      <input
        type="search"
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={t('placeholder')}
        aria-label={t('label')}
        autoFocus={autoFocus}
        className={`min-w-0 flex-1 bg-transparent px-3 outline-none placeholder:text-muted/70 ${lg ? 'text-base' : 'text-sm'}`}
      />
      {lg && (
        <button type="submit" className="btn btn-primary shrink-0">
          {t('submit')}
        </button>
      )}
    </form>
  );
}
