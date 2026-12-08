<div align="center">

# 무료 포토부스 템플릿

**바로 인쇄할 수 있는 무료 포토부스 템플릿 480종. 브라우저에서 이름을 바꾸고, 명단으로 한 번에 만들고, 그대로 인쇄하세요. 회원가입 없음, 워터마크 없음, MIT 오픈소스.**

[**웹사이트 열기 →**](https://lx66aa88.github.io/free-photobooth-templates/ko/)

[English](README.md) · [简体中文](README.zh-CN.md) · 한국어

[![License: MIT](https://img.shields.io/badge/license-MIT-d97757)](LICENSE)
[![Templates](https://img.shields.io/badge/템플릿-480-141413)](https://lx66aa88.github.io/free-photobooth-templates/ko/templates/)

<img src="public/og/ko.png" alt="무료 포토부스 템플릿" width="760">

</div>

## 주요 기능

- **템플릿 480종, 레이아웃 504개**: 웨딩, 생일, 돌잔치, 졸업, 명절·시즌, 기업 행사, 일상
- **자주 쓰는 규격 모두 지원**: 2×6 스트립, 4×6 세로, 6×4 가로, 웰컴 스크린
- **이름은 몇 초면 끝**: 신랑, 신부, 주인공 이름, 날짜, 장소가 모두 변수라서 한 번 입력하면 템플릿 전체가 바뀌고, 글자가 길면 자동으로 줄어듭니다
- **일괄 생성**: 엑셀에서 명단을 그대로 붙여 넣거나 CSV / 엑셀 파일을 올리면, 한 줄에 한 장씩 ZIP으로 내려받을 수 있어요
- **온라인 편집기**: 글자 이동, 색 바꾸기, 업체 로고 넣기, 사진 넣기, 실행 취소 / 다시 실행
- **바로 인쇄 가능한 파일**: 300dpi PNG 또는 PDF, 재단 여백(3mm) 선택, 안전 영역 가이드. "포토부스 프로그램용"으로 내보내면 사진 칸이 투명해서 DSLRBooth 같은 프로그램에 바로 넣을 수 있어요
- **한국어 / 中文 / English** 화면 지원, 한글·중국어 폰트도 깨지지 않아요
- **데이터 수집 없음**: 계정도, 서버도, 통계 코드도 없어요. 사진과 수정 내용은 내 브라우저에만 남고, 즐겨찾기는 내 기기에 저장돼요

## 스크린샷

| 템플릿 둘러보기 | 템플릿 상세 |
|---|---|
| ![템플릿 둘러보기](docs/screenshots/browse.png) | ![템플릿 상세](docs/screenshots/detail.png) |
| **편집기** | **일괄 생성** |
| ![편집기](docs/screenshots/editor.png) | ![일괄 생성](docs/screenshots/batch.png) |

## 이런 분께 추천해요

- **포토부스 대여 업체**: 행사마다 포토샵으로 다시 작업할 필요가 없어요
- **웨딩·행사 플래너**: 몇 가지 시안을 보내고, 고른 템플릿에 이름만 넣어 내보내면 끝
- **직접 준비하는 신랑신부와 가족**: 결혼식, 생일, 돌잔치 포토 스트립을 직접 인쇄해 보세요

## 원하는 템플릿이 없나요?

필요한 스타일이나 행사가 없다면 [템플릿 요청하기](https://github.com/lx66aa88/free-photobooth-templates/issues/new/choose)를 남겨 주세요. 👍가 많은 요청부터 만들어요.

도움이 됐다면 **GitHub에서 ⭐를 눌러 주세요. 더 많은 분들이 찾을 수 있어요.**

## 직접 배포하기

사이트 전체가 정적 파일이에요. `npm run build`를 실행하면 `out/` 폴더가 만들어지고, 어디에 올려도 동작합니다(GitHub Pages, Cloudflare Pages, Netlify, 일반 웹 서버). 데이터베이스나 API 키가 필요 없어요.

```bash
git clone https://github.com/lx66aa88/free-photobooth-templates.git
cd free-photobooth-templates
npm install
npm run dev        # http://localhost:3000
```

내 사이트로 배포하기: 저장소를 Fork → **Settings → Pages** → **Source**를 **GitHub Actions**로 선택 → `main`에 push. 포함된 워크플로가 자동으로 빌드해서 `https://내아이디.github.io/저장소이름/`에 올려 줍니다.

| 명령어 | 설명 |
|---|---|
| `npm run dev` | 로컬 개발 서버 |
| `npm run build` | `out/`으로 정적 사이트 내보내기 |
| `npm run preview` | `out/`을 로컬에서 미리 보기(빌드할 때 `NEXT_PUBLIC_BASE_PATH`는 비워 두세요) |
| `npm run validate` | 모든 템플릿 검사: 구조, 영역 초과, 안전 영역, 폰트 허용 목록, 한중 글자 지원, 파일 존재 여부 |
| `npm run assets` | 사이트의 렌더러로 썸네일과 미리보기 이미지 생성(Chrome 필요) |
| `npm run gen` | 코드로 만든 샘플 템플릿 24종 다시 생성 |
| `npm run typecheck` / `npm run lint` | TypeScript 검사 / ESLint |

환경 변수(모두 선택 사항):

| 변수 | 용도 |
|---|---|
| `NEXT_PUBLIC_SITE_URL` | 사이트 전체 주소. canonical, 사이트맵, 공유 카드에 사용 |
| `NEXT_PUBLIC_BASE_PATH` | 하위 경로에 배포할 때의 접두사. 예: `/free-photobooth-templates` |
| `NEXT_PUBLIC_GITHUB_REPO` | 헤더와 푸터의 GitHub 링크가 가리킬 저장소(`아이디/저장소`) |

## 기술 구성

- **Next.js 16(App Router) + React 19 + TypeScript + Tailwind CSS 4**, 순수 HTML로 내보내기
- **Fabric.js 7**로 브라우저에서 템플릿을 렌더링해요. 미리보기, 편집기, 300dpi 내보내기가 모두 같은 코드를 씁니다
- **next-intl**로 세 가지 언어 지원, 템플릿 이름과 태그는 데이터에 번역이 들어 있어요
- 템플릿 하나는 `data/templates/`의 JSON 파일 하나, 이미지는 `public/templates/<slug>/`에 있어요

좌표 단위는 300dpi 기준 픽셀이고, 원점은 재단선의 왼쪽 위예요(재단 여백 영역은 음수 좌표). 재단 여백은 36px(3mm), 안전 영역은 재단선 안쪽 60px(5mm)입니다. 레이어 순서는 항상 배경 → 사진 → 오버레이 → 로고 → 글자예요.

## 기여하기

템플릿, 번역, 버그 수정 모두 환영해요. [CONTRIBUTING.md](CONTRIBUTING.md)를 참고하세요.

## 라이선스

[MIT](LICENSE)는 이 저장소의 코드와 모든 템플릿(`data/templates/`, `public/templates/`)에 적용돼요. 개인·상업적 용도 모두 무료이고, 유료 고객에게 인쇄해 주는 것도 괜찮아요. 출처 표시는 감사하지만 필수는 아니에요. 폰트는 저장소에 포함되지 않고 npm으로 설치되며, 각자의 SIL Open Font License를 따릅니다(`data/fonts.json` 참고).
