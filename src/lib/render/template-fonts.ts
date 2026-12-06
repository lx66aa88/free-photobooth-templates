/**
 * 模板字体的 @font-face 声明：按需加载。
 * 渲染核心用到哪个字体、哪个字重，才动态加载对应的 CSS（再由 unicode-range 只下载实际用到的字形分片）。
 * 这样详情页、编辑器的首屏 CSS 不再包含全部 20 多份字体声明，页面更快显示。
 *
 * ⚠ 这里的字体与字重必须与 data/fonts.json 保持一致（校验脚本会检查模板用到的字重）。
 */
type Loader = () => Promise<unknown>;

const CSS: Record<string, Record<number, Loader>> = {
  'Cormorant Garamond': { 400: () => import('@fontsource/cormorant-garamond/400.css'), 600: () => import('@fontsource/cormorant-garamond/600.css') },
  'Playfair Display': { 400: () => import('@fontsource/playfair-display/400.css'), 700: () => import('@fontsource/playfair-display/700.css') },
  'Great Vibes': { 400: () => import('@fontsource/great-vibes/400.css') },
  Caveat: { 600: () => import('@fontsource/caveat/600.css') },
  Montserrat: { 300: () => import('@fontsource/montserrat/300.css'), 500: () => import('@fontsource/montserrat/500.css') },
  'Courier Prime': { 400: () => import('@fontsource/courier-prime/400.css'), 700: () => import('@fontsource/courier-prime/700.css') },
  'Noto Serif SC': { 400: () => import('@fontsource/noto-serif-sc/400.css'), 600: () => import('@fontsource/noto-serif-sc/600.css'), 900: () => import('@fontsource/noto-serif-sc/900.css') },
  'Noto Sans SC': { 300: () => import('@fontsource/noto-sans-sc/300.css'), 500: () => import('@fontsource/noto-sans-sc/500.css') },
  'Noto Serif KR': { 400: () => import('@fontsource/noto-serif-kr/400.css'), 600: () => import('@fontsource/noto-serif-kr/600.css') },
  'Noto Sans KR': { 300: () => import('@fontsource/noto-sans-kr/300.css'), 500: () => import('@fontsource/noto-sans-kr/500.css') },
  'Gowun Batang': { 400: () => import('@fontsource/gowun-batang/400.css'), 700: () => import('@fontsource/gowun-batang/700.css') },
  'Nanum Pen Script': { 400: () => import('@fontsource/nanum-pen-script/400.css') },
  'Ma Shan Zheng': { 400: () => import('@fontsource/ma-shan-zheng/400.css') },
  'ZCOOL KuaiLe': { 400: () => import('@fontsource/zcool-kuaile/400.css') },
};

const loaded = new Map<string, Promise<unknown>>();

/** 确保某字体某字重的 @font-face 已声明（取已登记字重中最接近的一个） */
export function ensureFontCss(family: string, weight: number): Promise<unknown> {
  const weights = CSS[family];
  if (!weights) return Promise.resolve();
  const w = Object.keys(weights)
    .map(Number)
    .reduce((best, x) => (Math.abs(x - weight) < Math.abs(best - weight) ? x : best));
  const key = `${family}:${w}`;
  if (!loaded.has(key)) loaded.set(key, weights[w]().catch(() => undefined));
  return loaded.get(key)!;
}
