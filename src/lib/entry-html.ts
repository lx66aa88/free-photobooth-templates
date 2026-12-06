/**
 * 两个不经过 React 的小页面（纯静态网站没有服务器，只能靠浏览器里的一小段脚本）：
 * - 入口页 out/index.html：访问网站根地址时，按访客的系统语言跳到 /zh/、/ko/ 或 /en/
 * - 404 页 out/404.html：GitHub Pages 找不到文件时显示它。地址缺了语言前缀（如 /templates/xxx/）
 *   就自动补上再跳过去；其他情况用访客的语言提示“页面找不到了”
 * 两页都带三种语言的链接，关闭 JavaScript 的访客和搜索引擎也能用。
 */
import en from '../../messages/en.json';
import ko from '../../messages/ko.json';
import zh from '../../messages/zh.json';
import { BASE_PATH } from './base-path';
import { HREFLANG, languageUrls, pageUrl, SITE_URL, X_DEFAULT_LOCALE } from './seo';
import type { Locale } from './types/template';

const MESSAGES = { zh, ko, en } satisfies Record<Locale, unknown>;
const LOCALES = Object.keys(MESSAGES) as Locale[];
const LABELS: Record<Locale, string> = { zh: '中文', ko: '한국어', en: 'English' };

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

/** 浏览器里判断访客语言：系统语言列表里第一个能匹配的，都不匹配用英文 */
const DETECT = `function detect() {
  var langs = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || ''];
  for (var i = 0; i < langs.length; i++) {
    var l = String(langs[i]).toLowerCase();
    if (l.indexOf('zh') === 0) return 'zh';
    if (l.indexOf('ko') === 0) return 'ko';
    if (l.indexOf('en') === 0) return 'en';
  }
  return 'en';
}`;

const STYLE = `body{font:16px/1.6 system-ui,-apple-system,"PingFang SC","Apple SD Gothic Neo",sans-serif;max-width:34rem;margin:14vh auto;padding:0 1.25rem;color:#2b2326;background:#fdfaf8}
h1{font-size:1.6rem;line-height:1.3;margin:.2rem 0 .6rem}p{color:#6b5f63;margin:0 0 1.2rem}
a{color:#b4466b}ul{list-style:none;padding:0;display:flex;flex-wrap:wrap;gap:.5rem}
li a{display:inline-block;padding:.45rem .9rem;border:1px solid #ead9df;border-radius:999px;text-decoration:none;background:#fff}
.eyebrow{font-size:.8rem;letter-spacing:.12em;color:#b4466b;margin:0}`;

function page(head: string, body: string, lang = 'en') {
  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
${head}
<link rel="icon" href="${BASE_PATH}/favicon.ico">
<style>${STYLE}</style>
</head>
<body>
${body}
</body>
</html>
`;
}

function homeLinks() {
  return `<ul>\n${LOCALES.map(
    (l) => `<li><a href="${BASE_PATH}/${l}/" lang="${HREFLANG[l]}">${esc(MESSAGES[l].site.name)} · ${LABELS[l]}</a></li>`,
  ).join('\n')}\n</ul>`;
}

/** 网站根地址的入口页 */
export function indexHtml() {
  const title = `${en.site.name} · ${zh.site.name} · ${ko.site.name}`;
  const desc = en.site.tagline;
  // hreflang（含 x-default → /en/）与各页面里 alternates() 输出的一致；canonical、og:url 都指向 x-default 那一版
  const canonical = pageUrl(X_DEFAULT_LOCALE, '/');
  const head = `<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${canonical}">
${Object.entries(languageUrls('/'))
  .map(([lang, href]) => `<link rel="alternate" hreflang="${lang}" href="${href}">`)
  .join('\n')}
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${canonical}">
<meta property="og:image" content="${SITE_URL}/og/en.png">
<meta name="twitter:card" content="summary_large_image">
<script>
(function () {
  ${DETECT}
  location.replace('${BASE_PATH}/' + detect() + '/' + location.search + location.hash);
})();
</script>`;
  return page(head, `<h1>${esc(en.site.name)}</h1>\n<p>${esc(desc)}</p>\n${homeLinks()}`);
}

/** GitHub Pages 的 404 页 */
export function notFoundHtml() {
  const texts = Object.fromEntries(LOCALES.map((l) => [l, { title: MESSAGES[l].notFound.title, desc: MESSAGES[l].notFound.desc, home: MESSAGES[l].notFound.home }]));
  const head = `<title>404 · ${esc(en.site.name)}</title>
<meta name="robots" content="noindex">
<script>
(function () {
  ${DETECT}
  var base = ${JSON.stringify(BASE_PATH)};
  var path = location.pathname;
  if (base && path.indexOf(base) === 0) path = path.slice(base.length);
  var m = /^\\/(zh|ko|en)(\\/|$)/.exec(path);
  // 缺了语言前缀：补上访客的语言再跳过去（/templates/xxx/ → /zh/templates/xxx/）
  if (!m && path !== '/' && path !== '/404.html') {
    location.replace(base + '/' + detect() + path + location.search + location.hash);
    return;
  }
  var lang = m ? m[1] : detect();
  var t = ${JSON.stringify(texts)}[lang];
  document.documentElement.lang = lang === 'zh' ? 'zh-Hans' : lang;
  document.addEventListener('DOMContentLoaded', function () {
    document.getElementById('t').textContent = t.title;
    document.getElementById('d').textContent = t.desc;
    var home = document.getElementById('h');
    home.textContent = t.home;
    home.href = base + '/' + lang + '/';
  });
})();
</script>`;
  const body = `<p class="eyebrow">404</p>
<h1 id="t">${esc(en.notFound.title)}</h1>
<p id="d">${esc(en.notFound.desc)}</p>
<p><a id="h" href="${BASE_PATH}/en/">${esc(en.notFound.home)}</a></p>
${homeLinks()}`;
  return page(head, body);
}
