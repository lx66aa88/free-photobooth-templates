# Contributing · 参与贡献 · 기여하기

Thanks for helping! Everything here is MIT licensed, so anything you contribute is shared under MIT too.
感谢参与！仓库里的一切都是 MIT 授权，你贡献的内容也会以 MIT 授权共享。
참여해 주셔서 감사해요! 이 저장소의 모든 내용은 MIT 라이선스이고, 기여해 주신 내용도 MIT로 공유됩니다.

## Ways to help

| You can… | How |
|---|---|
| Ask for a template | [Open a template request](https://github.com/lx66aa88/free-photobooth-templates/issues/new/choose) and 👍 the ones you want |
| Report a bug | [Open a bug report](https://github.com/lx66aa88/free-photobooth-templates/issues/new/choose) with the link and a screenshot |
| Fix a translation | Edit `messages/{zh,ko,en}.json` (interface) or `data/taxonomy.json` (occasions, styles, colors) |
| Add a template | See below |
| Improve the code | Fork, branch, open a pull request |

## Adding a template

1. **Design rules**
   - Your own original work (or public domain). No brand logos, cartoon characters, celebrity photos, or real customers' names, dates or photos.
   - Fonts must be in `data/fonts.json` (all SIL OFL). Want another OFL font? Add it there in the same pull request.
   - Keep important text inside the safe area: 60 px (5 mm) inside the trim line.
2. **Files**
   - `data/templates/<slug>.json`: copy a similar template and change it. `licenseId` is `"mit"`; `id` is a new UUID.
   - `public/templates/<slug>/<size>/background.webp` (or `.png` / `.svg`): the background at full size including 36 px bleed on every side.

     | Size | Canvas (trim) | Background (with bleed) |
     |---|---|---|
     | 2x6 | 600 × 1800 | 672 × 1872 |
     | 4x6 | 1200 × 1800 | 1272 × 1872 |
     | 6x4 | 1800 × 1200 | 1872 × 1272 |
     | welcome | 1920 × 1080 | 1920 × 1080 (no bleed) |

   - Text uses variables so people can swap names: `{{groom}}`, `{{bride}}`, `{{name}}`, `{{title}}`, `{{venue}}`, `{{date|dot}}`, `{{date|long}}`, `{{date|year}}`, `{{groom|initial}}`… (full list in `data/variables.json`).
3. **Check and render**
   ```bash
   npm run validate                # must report 0 errors
   npm run assets -- "<slug>"      # renders thumbnails and previews (needs Chrome)
   npm run dev                     # open http://localhost:3000/en/templates/<slug>/
   ```
4. Open a pull request with a screenshot of the template page.

Not comfortable with JSON? Open a template request and attach your design (PNG / PSD / AI), and say that you agree to share it under MIT.

## Code changes

```bash
npm install
npm run dev
npm run typecheck && npm run lint && npm run validate   # before opening a pull request
```

- The site must stay fully static (`output: 'export'`): no server, no database, no API routes that need a runtime.
- Text shown in the browser goes in `messages/*.json` in all three languages. If a client component uses a new message group, add it to `CLIENT_NAMESPACES` in `src/app/[locale]/layout.tsx`.
- Image paths inside template data are plain strings: wrap them with `withBase()` (`src/lib/base-path.ts`) so the site works under a sub-path.

---

## 中文简要说明

- **想要模板 / 报告问题**：在 [Issues](https://github.com/lx66aa88/free-photobooth-templates/issues/new/choose) 里选对应的表单。
- **贡献模板**：必须是你自己的原创设计（或公共领域素材），不能有品牌 Logo、卡通形象、真实客户的姓名、日期和照片；字体只能用 `data/fonts.json` 里的；文字放在安全区内。按上面的表格准备 `data/templates/<slug>.json` 和背景图，运行 `npm run validate`（0 个错误）和 `npm run assets -- "<slug>"`，然后提交 Pull Request。
- **不会写 JSON**：直接提一个模板需求，附上设计稿（PNG / PSD / AI），并注明同意以 MIT 授权共享，我们来整理。

## 한국어 요약

- **템플릿 요청 / 버그 신고**: [Issues](https://github.com/lx66aa88/free-photobooth-templates/issues/new/choose)에서 맞는 양식을 골라 주세요.
- **템플릿 기여**: 직접 만든 디자인(또는 퍼블릭 도메인)만 가능하고, 브랜드 로고·캐릭터·실제 고객의 이름·날짜·사진은 넣을 수 없어요. 폰트는 `data/fonts.json`에 있는 것만, 글자는 안전 영역 안에 배치해 주세요. 위 표대로 `data/templates/<slug>.json`과 배경 이미지를 준비하고 `npm run validate`(오류 0개), `npm run assets -- "<slug>"`를 실행한 뒤 Pull Request를 보내 주세요.
- **JSON이 어렵다면**: 템플릿 요청을 남기면서 디자인 파일(PNG / PSD / AI)을 첨부하고 MIT로 공유하는 데 동의한다고 적어 주세요. 정리는 저희가 할게요.
