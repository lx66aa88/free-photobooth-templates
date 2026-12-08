<div align="center">

# Free Photo Booth Templates

**480 free, print-ready photo booth templates. Swap the names in your browser, batch-generate a whole guest list, and print. No sign-up, no watermark, MIT licensed.**

[**Open the website →**](https://lx66aa88.github.io/free-photobooth-templates/)

English · [简体中文](README.zh-CN.md) · [한국어](README.ko.md)

[![License: MIT](https://img.shields.io/badge/license-MIT-d97757)](LICENSE)
[![Templates](https://img.shields.io/badge/templates-480-141413)](https://lx66aa88.github.io/free-photobooth-templates/en/templates/)
[![Deploy](https://github.com/lx66aa88/free-photobooth-templates/actions/workflows/deploy.yml/badge.svg)](https://github.com/lx66aa88/free-photobooth-templates/actions/workflows/deploy.yml)

<img src="public/og/en.png" alt="Free Photo Booth Templates" width="760">

</div>

## What you get

- **480 templates, 504 layouts**: weddings, birthdays, first birthdays (돌잔치 / 周岁宴), graduations, holidays, corporate events and everyday occasions
- **Every common format**: 2×6 photo strips, 4×6 portrait, 6×4 landscape and welcome screens
- **Swap names in seconds**: groom, bride, name, date and venue are variables. Type once and every text on the template updates, with automatic font fitting
- **Batch generation**: paste a guest list from Excel (or upload CSV / Excel) and download a ZIP with one print file per row
- **Online editor**: move text, change colors, add your logo, drop in photos, undo / redo
- **Print-ready output**: 300 dpi PNG or PDF, optional 3 mm bleed, safe-area guides. "Photo booth software" export keeps the photo slots transparent, ready for DSLRBooth and similar apps
- **Chinese, Korean and English** interface, with Chinese and Korean fonts that render correctly
- **Private by design**: no account, no server, no tracking. Photos and edits stay in your browser; favorites are saved on your device

## Screenshots

| Browse | Template |
|---|---|
| ![Browse templates](docs/screenshots/browse.png) | ![Template page](docs/screenshots/detail.png) |
| **Editor** | **Batch generation** |
| ![Editor](docs/screenshots/editor.png) | ![Batch generation](docs/screenshots/batch.png) |

## Who it's for

- **Photo booth rental businesses**: stop rebuilding the same layout in Photoshop for every event
- **Wedding and event planners**: send couples a few options and export the chosen one with their names
- **DIY couples and families**: print your own strips for a wedding, a birthday or a 돌잔치

## Request a template

Missing a style or an occasion? [Open a template request](https://github.com/lx66aa88/free-photobooth-templates/issues/new/choose). Requests with the most 👍 get made first.

If this saves you time, **a ⭐ on GitHub helps other people find it.**

## Run it yourself

The site is fully static: `npm run build` produces an `out/` folder you can host anywhere (GitHub Pages, Cloudflare Pages, Netlify, any web server). No database, no API keys.

```bash
git clone https://github.com/lx66aa88/free-photobooth-templates.git
cd free-photobooth-templates
npm install
npm run dev        # http://localhost:3000
```

Deploy your own copy: fork the repository, open **Settings → Pages**, set **Source** to **GitHub Actions**, and push to `main`. The included workflow builds and publishes the site at `https://<your-name>.github.io/<repo-name>/`.

| Command | What it does |
|---|---|
| `npm run dev` | Development server |
| `npm run build` | Static export to `out/` |
| `npm run preview` | Serve `out/` locally (build without `NEXT_PUBLIC_BASE_PATH` first) |
| `npm run validate` | Check every template: schema, bounds, safe area, font whitelist, CJK coverage, files |
| `npm run assets` | Render thumbnails and previews with the site's own renderer (needs Chrome) |
| `npm run gen` | Regenerate the 24 code-generated sample templates |
| `npm run typecheck` / `npm run lint` | TypeScript and ESLint |

Environment variables (all optional):

| Variable | Purpose |
|---|---|
| `NEXT_PUBLIC_SITE_URL` | Full site URL, used for canonical links, sitemap and share cards |
| `NEXT_PUBLIC_BASE_PATH` | Sub-path when hosted under one, e.g. `/free-photobooth-templates` |
| `NEXT_PUBLIC_GITHUB_REPO` | `owner/repo` for the GitHub links in the header and footer |

## How it works

- **Next.js 16 (App Router) + React 19 + TypeScript + Tailwind CSS 4**, exported as plain HTML
- **Fabric.js 7** renders templates in the browser, for previews, the editor and 300 dpi export alike
- **next-intl** for the three languages; template names and tags are translated in the data
- Every template is one JSON file in `data/templates/`, with its images in `public/templates/<slug>/`

```
data/
  templates/*.json   one file per template (layouts, photo slots, text boxes, fonts)
  taxonomy.json      occasions, styles and colors with translated labels and search synonyms
  fonts.json         font whitelist (all SIL OFL, self-hosted)
  variables.json     template variables ({{groom}}, {{date|dot}} ...) and sample values
src/lib/render/      rendering core: variables, CJK font fallback, auto-fit, export
src/lib/sizes.ts     the single source of truth for formats (pixels, DPI, bleed, safe area)
src/app/[locale]/    pages
```

Coordinates are in pixels at 300 dpi, with the origin at the top-left trim line (bleed has negative coordinates). Bleed is 36 px (3 mm) and the safe area is 60 px (5 mm) inside the trim. Layers are always: background → photos → overlay → logo → text.

## Contributing

Templates, translations and bug fixes are all welcome. See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE) covers the code and every template in this repository (`data/templates/`, `public/templates/`): free for personal and commercial use, including printing for paying customers. Credit is appreciated but not required. Fonts are not bundled here; they are installed from npm and keep their own SIL Open Font License (see `data/fonts.json`).
