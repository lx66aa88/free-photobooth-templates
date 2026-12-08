<div align="center">

# 免费照相亭模板库

**480 套免费、可直接打印的照相亭模板。在浏览器里换名字、按名单批量生成、导出就能打印。无需注册、没有水印、MIT 开源。**

[**打开网站 →**](https://lx66aa88.github.io/free-photobooth-templates/zh/)

[English](README.md) · 简体中文 · [한국어](README.ko.md)

[![License: MIT](https://img.shields.io/badge/license-MIT-d97757)](LICENSE)
[![Templates](https://img.shields.io/badge/模板-480-141413)](https://lx66aa88.github.io/free-photobooth-templates/zh/templates/)

<img src="public/og/zh.png" alt="免费照相亭模板库" width="760">

</div>

## 有什么

- **480 套模板、504 个版式**：婚礼、生日、周岁宴、毕业、节日、企业活动、通用
- **常用规格都有**：2×6 条状、4×6 竖版、6×4 横版、欢迎屏
- **几秒换好名字**：新郎、新娘、主角名字、日期、场地都是变量，填一次整张模板自动更新，文字太长会自动缩小
- **批量生成**：从 Excel 直接粘贴名单（或上传 CSV / Excel），一键下载 ZIP，每行一张打印文件
- **在线编辑器**：拖动文字、改颜色、加商家 Logo、放照片、撤销 / 重做
- **导出即可打印**：300dpi PNG 或 PDF，可选 3mm 出血，带安全区参考线；“照相亭软件用”导出的照片位是透明的，可以直接放进 DSLRBooth 等照相亭软件
- **中文 / 한국어 / English** 三种界面，中文和韩文字体都能正确显示
- **不收集任何数据**：没有账号、没有服务器、没有统计代码。照片和修改只在你的浏览器里，收藏保存在你自己的设备上

## 截图

| 浏览模板 | 模板详情 |
|---|---|
| ![浏览模板](docs/screenshots/browse.png) | ![模板详情](docs/screenshots/detail.png) |
| **编辑器** | **批量生成** |
| ![编辑器](docs/screenshots/editor.png) | ![批量生成](docs/screenshots/batch.png) |

## 适合谁

- **照相亭租赁商**：不用每场活动都在 PS 里重新排一遍
- **婚庆 / 活动策划**：发几套给新人挑，选好直接填名字导出
- **自己办婚礼、生日、周岁宴的人**：自己打印照相条

## 想要新模板？

缺某种风格或场景？[提一个模板需求](https://github.com/lx66aa88/free-photobooth-templates/issues/new/choose)，点 👍 多的优先做。

如果帮你省了时间，**在 GitHub 上点个 ⭐，能让更多人找到它。**

## 自己部署

整个网站是纯静态的：`npm run build` 生成 `out/` 文件夹，放到任何地方都能用（GitHub Pages、Cloudflare Pages、Netlify、任意网页服务器），不需要数据库和任何密钥。

```bash
git clone https://github.com/lx66aa88/free-photobooth-templates.git
cd free-photobooth-templates
npm install
npm run dev        # http://localhost:3000
```

部署一份自己的：Fork 这个仓库 → 打开 **Settings → Pages** → **Source** 选 **GitHub Actions** → 推送到 `main`。自带的工作流会自动构建并发布到 `https://你的用户名.github.io/仓库名/`。

| 命令 | 作用 |
|---|---|
| `npm run dev` | 本地开发 |
| `npm run build` | 导出静态网站到 `out/` |
| `npm run preview` | 本地预览 `out/`（构建时不要设置 `NEXT_PUBLIC_BASE_PATH`） |
| `npm run validate` | 校验全部模板：结构、越界、安全区、字体白名单、中韩字体覆盖、文件是否存在 |
| `npm run assets` | 用网站自己的渲染核心生成缩略图和预览图（需要本机装有 Chrome） |
| `npm run gen` | 重新生成 24 套代码生成的示例模板 |
| `npm run typecheck` / `npm run lint` | TypeScript 检查 / ESLint |

环境变量（都可以不设）：

| 变量 | 作用 |
|---|---|
| `NEXT_PUBLIC_SITE_URL` | 网站完整地址，用于 canonical、站点地图、分享卡片 |
| `NEXT_PUBLIC_BASE_PATH` | 部署在子路径时的前缀，例如 `/free-photobooth-templates` |
| `NEXT_PUBLIC_GITHUB_REPO` | 页头页脚 GitHub 链接指向的仓库（`用户名/仓库名`） |

## 技术说明

- **Next.js 16（App Router）+ React 19 + TypeScript + Tailwind CSS 4**，导出为纯 HTML
- **Fabric.js 7** 在浏览器里渲染模板：预览、编辑器、300dpi 导出用的是同一套代码
- **next-intl** 负责三种语言；模板名称和标签在数据里就有三语翻译
- 每个模板是 `data/templates/` 里的一个 JSON 文件，图片在 `public/templates/<slug>/`

坐标单位是 300dpi 下的像素，原点在成品裁切线左上角（出血区坐标为负数）。出血 36px（3mm），安全区距裁切线 60px（5mm）。图层顺序固定：背景 → 照片 → 前景层 → Logo → 文字。

## 参与贡献

欢迎贡献模板、翻译和修复问题，见 [CONTRIBUTING.md](CONTRIBUTING.md)。

## 授权

[MIT](LICENSE) 适用于本仓库的代码和全部模板（`data/templates/`、`public/templates/`）：个人和商业用途都免费，包括给付费客户打印。署名欢迎但不强制。字体不在仓库里，通过 npm 安装，各自遵循 SIL Open Font License（见 `data/fonts.json`）。
