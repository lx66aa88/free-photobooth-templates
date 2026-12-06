/**
 * SEO：站点地址、各语言 hreflang、canonical。
 * 部署时在环境变量 NEXT_PUBLIC_SITE_URL 里设置完整站点地址（含子路径，例如 https://用户名.github.io/仓库名）。
 * canonical 等写相对路径即可，Next 会拼在站点地址后面（包括子路径）。
 */
import type { Metadata } from 'next';
import { LOCALES, type Locale } from './types/template';

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000').replace(/\/$/, '');

/** HTML lang / hreflang 代码：中文明确为简体，浏览器会按中文字形渲染汉字 */
export const HREFLANG: Record<Locale, string> = { zh: 'zh-Hans', ko: 'ko', en: 'en' };
export const OG_LOCALE: Record<Locale, string> = { zh: 'zh_CN', ko: 'ko_KR', en: 'en_US' };

/** 某页面（不含语言前缀的路径，如 /templates/xxx）的 canonical 与各语言版本 */
export function alternates(locale: Locale, path: string): Metadata['alternates'] {
  const p = path === '/' ? '' : path;
  return {
    canonical: `/${locale}${p}`,
    languages: { ...Object.fromEntries(LOCALES.map((l) => [HREFLANG[l], `/${l}${p}`])), 'x-default': `/en${p}` },
  };
}

/** 工具类页面（编辑器、批量、开发页）不需要被搜索引擎收录 */
export const NO_INDEX: Metadata['robots'] = { index: false, follow: true };
