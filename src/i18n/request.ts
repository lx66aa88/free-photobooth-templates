/**
 * next-intl 每个请求的配置：确定当前语言并加载对应文案。
 * 语言来自根参数 [locale]（next/root-params），无效值回退到默认语言。
 */
import { hasLocale } from 'next-intl';
import { getRequestConfig } from 'next-intl/server';
import { locale as rootLocale } from 'next/root-params';
import { routing } from './routing';

export default getRequestConfig(async ({ locale }) => {
  // 显式传入的 locale（如 getTranslations({locale})）优先，否则读取 URL 里的 [locale]
  const candidate = locale ?? (await rootLocale());
  const resolved = hasLocale(routing.locales, candidate) ? candidate : routing.defaultLocale;
  return {
    locale: resolved,
    messages: (await import(`../../messages/${resolved}.json`)).default,
  };
});
