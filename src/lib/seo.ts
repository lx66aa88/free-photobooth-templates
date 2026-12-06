/**
 * SEO：站点地址、各语言 hreflang、canonical、Open Graph（分享卡片）。
 * 部署时在环境变量 NEXT_PUBLIC_SITE_URL 里设置完整站点地址（含子路径，例如 https://用户名.github.io/仓库名）。
 * canonical 等写相对路径即可，Next 会拼在站点地址后面（包括子路径）。
 */
import type { Metadata } from 'next';
import en from '../../messages/en.json';
import ko from '../../messages/ko.json';
import zh from '../../messages/zh.json';
import { withoutBase } from './base-path';
import { LOCALES, type Locale } from './types/template';

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000').replace(/\/$/, '');

/** HTML lang / hreflang 代码：中文明确为简体，浏览器会按中文字形渲染汉字 */
export const HREFLANG: Record<Locale, string> = { zh: 'zh-Hans', ko: 'ko', en: 'en' };
export const OG_LOCALE: Record<Locale, string> = { zh: 'zh_CN', ko: 'ko_KR', en: 'en_US' };
/** hreflang="x-default" 指向的语言版本（与 src/i18n/routing.ts 的 defaultLocale 一致） */
export const X_DEFAULT_LOCALE: Locale = 'en';

/** 各语言的站名（分享卡片的 og:site_name、默认分享图的 alt） */
const SITE_NAME: Record<Locale, string> = { zh: zh.site.name, ko: ko.site.name, en: en.site.name };

/**
 * 不含语言前缀的页面路径（'/'、'/templates/xxx'，末尾的 / 可有可无）→ 带语言前缀的路径。
 * 末尾不带 /：Next 输出 canonical、og:url 时会按 trailingSlash 设置自动补上。
 */
function localePath(locale: Locale, path: string): string {
  return `/${locale}${path.replace(/\/+$/, '')}`;
}

/** 页面的完整地址，与 Next 输出的 canonical 完全一致（站点地址 + 语言前缀 + 路径 + 末尾 /）。站点地图、结构化数据等需要绝对地址的地方用 */
export function pageUrl(locale: Locale, path: string): string {
  return `${SITE_URL}${localePath(locale, path)}/`;
}

/** 站内静态文件（如模板预览图，可以已带部署子路径前缀）的完整地址 */
export function assetUrl(path: string): string {
  return /^https?:\/\//.test(path) ? path : `${SITE_URL}${withoutBase(path)}`;
}

/** 某页面（不含语言前缀的路径，如 /templates/xxx）的 canonical 与各语言版本 */
export function alternates(locale: Locale, path: string): Metadata['alternates'] {
  return {
    canonical: localePath(locale, path),
    languages: { ...Object.fromEntries(LOCALES.map((l) => [HREFLANG[l], localePath(l, path)])), 'x-default': localePath(X_DEFAULT_LOCALE, path) },
  };
}

/** 各语言版本 + x-default 的完整地址（站点地图、根地址入口页用，与 alternates() 输出的 hreflang 一致） */
export function languageUrls(path: string): Record<string, string> {
  return { ...Object.fromEntries(LOCALES.map((l) => [HREFLANG[l], pageUrl(l, path)])), 'x-default': pageUrl(X_DEFAULT_LOCALE, path) };
}

export interface OgImage {
  /** 站内路径（不带部署子路径前缀，Next 会拼上站点地址）或完整地址 */
  url: string;
  /** 宽高拿不准时不写 */
  width?: number;
  height?: number;
  alt: string;
}

/**
 * 完整的 Open Graph 信息：站名、语言（及其他语言版本）、类型、页面地址、分享图。
 * Next 合并各层 metadata 是浅合并：页面只要写了 openGraph，就会整个替换 layout 里的 openGraph，
 * 所以 layout 和每个页面都用这个函数生成完整的一份，字段不会丢。
 * og:title、og:description 不用写：Next 会自动沿用页面最终的 title 和 description。
 *
 * @param path 不含语言前缀的页面路径（与 alternates() 相同），og:url 等于该页 canonical；
 *             省略时不输出 og:url（只有 layout 这样用，给没有自己 metadata 的页面兜底）
 * @param images 分享图；省略时用站点默认图 public/og/<语言>.png（1200×630）
 */
export function openGraph(locale: Locale, path?: string, images?: OgImage[]): NonNullable<Metadata['openGraph']> {
  return {
    type: 'website',
    siteName: SITE_NAME[locale],
    locale: OG_LOCALE[locale],
    alternateLocale: LOCALES.filter((l) => l !== locale).map((l) => OG_LOCALE[l]),
    url: path === undefined ? undefined : localePath(locale, path),
    images: images ?? [{ url: `/og/${locale}.png`, width: 1200, height: 630, alt: SITE_NAME[locale] }],
  };
}

/** 工具类页面（编辑器、批量、开发页）不需要被搜索引擎收录 */
export const NO_INDEX: Metadata['robots'] = { index: false, follow: true };
