import type { Metadata } from 'next';
import { NextIntlClientProvider, hasLocale } from 'next-intl';
import { getMessages, getTranslations } from 'next-intl/server';
import { Inter, Lora } from 'next/font/google';
import { notFound } from 'next/navigation';
import { locale as rootLocale } from 'next/root-params';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { routing } from '@/i18n/routing';
import { HREFLANG, OG_LOCALE, SITE_URL } from '@/lib/seo';
import type { Locale } from '@/lib/types/template';
/*
 * 字体全部自托管，随网站一起发布，访客浏览器不会去请求 Google（中国大陆也能正常显示）：
 * - 中文标题 Noto Serif SC、韩文标题 Noto Serif KR、中文正文 Noto Sans SC：用 npm 里的字体包，
 *   按 unicode-range 分片，浏览器只下载页面实际用到的字
 * - 韩文正文 Pretendard（按需分片）
 * - 英文标题 Lora、英文正文 Inter：构建时由 next/font 下载
 */
import '@fontsource/noto-serif-sc/600.css';
import '@fontsource/noto-serif-kr/600.css';
import '@fontsource/noto-sans-sc/400.css';
import '@fontsource/noto-sans-sc/600.css';
import 'pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css';
import '../globals.css';

const lora = Lora({ subsets: ['latin'], display: 'swap', variable: '--font-lora' });
/**
 * 浏览器端组件用到的文字分组。只把这些发给浏览器（首页、FAQ、教程等长文只在构建时渲染成 HTML），
 * 每个页面能小十几 KB。新增浏览器端组件用到别的分组时，记得加到这里。
 */
const CLIENT_NAMESPACES = [
  'nav', 'search', 'sizes', 'common', 'card', 'preview', 'filters', 'detail',
  'editor', 'batch', 'favorites', 'notFound', 'errorPage', 'dev',
] as const;

const inter = Inter({ subsets: ['latin'], display: 'swap', variable: '--font-inter' });

/** 三种语言都预渲染（静态导出：每种语言各生成一份页面） */
export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('site');
  const locale = (await rootLocale()) as Locale;
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: t('name'), template: `%s · ${t('name')}` },
    description: t('tagline'),
    // 分享卡片：链接发到微信、KakaoTalk、X 时显示的图（public/og/<语言>.png）；模板详情页会换成模板自己的预览图
    openGraph: {
      siteName: t('name'),
      locale: OG_LOCALE[locale],
      type: 'website',
      images: [{ url: `/og/${locale}.png`, width: 1200, height: 630, alt: t('name') }],
    },
    twitter: { card: 'summary_large_image' },
  };
}

export default async function LocaleLayout({ children }: LayoutProps<'/[locale]'>) {
  const locale = await rootLocale();
  if (!hasLocale(routing.locales, locale)) notFound();
  const all = await getMessages();
  const messages = Object.fromEntries(CLIENT_NAMESPACES.map((k) => [k, all[k]]));

  return (
    <html lang={HREFLANG[locale]} className={`h-full antialiased ${lora.variable} ${inter.variable}`}>
      <body className="min-h-full flex flex-col">
        <NextIntlClientProvider messages={messages}>
          <SiteHeader />
          <div className="flex-1">{children}</div>
          <SiteFooter />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
