/**
 * 部署在子路径时的前缀（例如 GitHub Pages 项目站点是 https://用户名.github.io/仓库名/，前缀就是 /仓库名）。
 * 由环境变量 NEXT_PUBLIC_BASE_PATH 提供，本地开发为空。
 *
 * Next 会自动给页面链接、JS/CSS 加前缀，但模板数据里的图片地址（/templates/...、/samples/...）
 * 是普通字符串，需要用 withBase 手动加上。
 */
export const BASE_PATH = (process.env.NEXT_PUBLIC_BASE_PATH ?? '').replace(/\/$/, '');

/** 站内静态文件地址加上前缀（已加过、外部地址、data: 地址保持不变） */
export function withBase(path: string): string {
  if (!BASE_PATH || !path.startsWith('/') || path.startsWith('//') || path.startsWith(`${BASE_PATH}/`)) return path;
  return `${BASE_PATH}${path}`;
}

/** 去掉前缀：写进页面元数据（canonical、og:image）时用，Next 会再拼上站点地址 */
export function withoutBase(path: string): string {
  return BASE_PATH && path.startsWith(`${BASE_PATH}/`) ? path.slice(BASE_PATH.length) : path;
}
