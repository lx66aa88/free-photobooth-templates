/**
 * 多语言路由：/zh/...、/ko/...、/en/...
 * 网站是纯静态的：访问根地址时由 src/app/index.html 入口页在浏览器里按系统语言跳转；
 * 三种语言都不匹配时用英文。
 */
import { defineRouting } from 'next-intl/routing';
import { LOCALES } from '@/lib/types/template';

export const routing = defineRouting({
  locales: LOCALES,
  defaultLocale: 'en',
  localePrefix: 'always',
});
