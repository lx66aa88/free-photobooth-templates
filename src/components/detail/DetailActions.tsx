'use client';

/**
 * 详情页标题旁的两个按钮：
 * - 收藏：存在浏览器本地（不需要账号）
 * - 分享：手机上调起系统分享面板（微信、KakaoTalk、Instagram……），电脑上复制链接
 * 分享出去的链接带分享卡片（模板预览图），对方点开就是这个模板。
 */
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { useFavorites } from '../template/useFavorites';

/** 复制到剪贴板；老浏览器不支持 Clipboard API 时退回到选中文本复制 */
async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const el = document.createElement('textarea');
    el.value = text;
    el.setAttribute('readonly', '');
    el.style.cssText = 'position:fixed;opacity:0';
    document.body.appendChild(el);
    el.select();
    const ok = document.execCommand('copy');
    el.remove();
    return ok;
  }
}

export function DetailActions({ id, name }: { id: string; name: string }) {
  const t = useTranslations('detail');
  const tc = useTranslations('card');
  const { isFavorite, toggle } = useFavorites();
  const fav = isFavorite(id);
  const [copied, setCopied] = useState(false);

  async function share() {
    const url = window.location.href.split('#')[0];
    const text = t('shareText', { name });
    // 触屏设备用系统分享面板；电脑上直接复制链接（桌面浏览器的分享面板反而不方便）
    if (typeof navigator.share === 'function' && window.matchMedia('(pointer: coarse)').matches) {
      try {
        await navigator.share({ title: name, text, url });
      } catch {
        // 用户取消分享，不用处理
      }
      return;
    }
    if (await copyText(url)) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  }

  return (
    <div className="flex shrink-0 items-center gap-2">
      <button
        type="button"
        onClick={() => toggle(id)}
        aria-pressed={fav}
        aria-label={fav ? tc('unfavorite') : tc('favorite')}
        title={fav ? tc('unfavorite') : tc('favorite')}
        className="btn btn-secondary btn-icon"
      >
        <svg aria-hidden viewBox="0 0 20 20" className="size-5" fill={fav ? 'var(--accent)' : 'none'} stroke={fav ? 'var(--accent)' : 'currentColor'} strokeWidth="1.6" strokeLinejoin="round">
          <path d="M10 16.5s-6-3.6-6-8.1A3.4 3.4 0 0 1 10 6.3a3.4 3.4 0 0 1 6 2.1c0 4.5-6 8.1-6 8.1Z" />
        </svg>
      </button>
      <button type="button" onClick={share} className="btn btn-secondary">
        <svg aria-hidden viewBox="0 0 20 20" className="size-[18px]" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <path d="M10 12.5V3m0 0L6.5 6.5M10 3l3.5 3.5M5 9.5H4.5A1.5 1.5 0 0 0 3 11v4.5A1.5 1.5 0 0 0 4.5 17h11a1.5 1.5 0 0 0 1.5-1.5V11a1.5 1.5 0 0 0-1.5-1.5H15" />
        </svg>
        <span aria-live="polite">{copied ? t('shareCopied') : t('share')}</span>
      </button>
    </div>
  );
}
