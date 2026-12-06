'use client';

/**
 * “列表 → 详情”的共享元素过渡（条件允许时才做）：
 * 点卡片时，用浏览器的 View Transitions API 把卡片图片平滑放大成详情页大图。
 * - 只给被点的那张卡片临时起名字（tpl-hero），详情页大图用 .hero-vt 固定这个名字，保证页面里名字唯一
 * - 等详情页大图真正显示出来再开始动画（最多等 900ms，等不到就照常切换）
 * - 浏览器不支持、用户开启了“减少动态效果”、按着 Cmd/Ctrl/Shift 点击（新标签页）时，按普通链接处理
 */
import type { MouseEvent } from 'react';
import { useRouter } from '@/i18n/navigation';

const NAME = 'tpl-hero';
const MAX_WAIT = 900;

/** 当前可见、已经带着同名的元素（例如在详情页点“相关模板”时的当前大图）：临时去掉名字 */
function stripVisibleHeroes(): HTMLElement[] {
  const els = [...document.querySelectorAll<HTMLElement>('.hero-vt')].filter((el) => el.offsetParent !== null);
  els.forEach((el) => el.style.setProperty('view-transition-name', 'none'));
  return els;
}

export function useMorphNavigation() {
  const router = useRouter();
  return (e: MouseEvent<HTMLAnchorElement>, href: string, source: HTMLElement | null) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (!source || typeof document.startViewTransition !== 'function') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    e.preventDefault();

    const slug = href.split('/').pop() ?? '';
    const stripped = stripVisibleHeroes();
    source.style.setProperty('view-transition-name', NAME);

    const vt = document.startViewTransition(
      () =>
        new Promise<void>((resolve) => {
          router.push(href);
          const start = performance.now();
          const check = () => {
            const hero = document.querySelector<HTMLElement>(`.hero-vt[data-hero="${CSS.escape(slug)}"]`);
            if ((hero && hero.offsetParent !== null) || performance.now() - start > MAX_WAIT) resolve();
            else setTimeout(check, 16);
          };
          // 过渡进行中浏览器会暂停绘制，requestAnimationFrame 不会执行，所以用 setTimeout 轮询
          setTimeout(check, 16);
        }),
    );
    vt.finished.finally(() => {
      source.style.removeProperty('view-transition-name');
      stripped.forEach((el) => el.style.removeProperty('view-transition-name'));
    });
  };
}
