import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

/**
 * 纯静态网站：next build 之后生成 out/ 文件夹，可以直接放到 GitHub Pages、Cloudflare Pages 等任何静态托管，
 * 不需要服务器和数据库。
 * - 部署在子路径（GitHub Pages 项目站点 https://用户名.github.io/仓库名/）时，设置环境变量 NEXT_PUBLIC_BASE_PATH=/仓库名
 * - 地址统一以 / 结尾（/zh/templates/ → out/zh/templates/index.html），任何静态托管都能直接访问
 */
const basePath = (process.env.NEXT_PUBLIC_BASE_PATH ?? "").replace(/\/$/, "");

const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  ...(basePath ? { basePath } : {}),
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

// 多语言插件：指向语言配置（语言来自路径里的 [locale]，构建时为每种语言各生成一份页面）
const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

export default withNextIntl(nextConfig);
