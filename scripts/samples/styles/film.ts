/**
 * 胶片（film）：片孔 + 片边标记（三角箭头、短线）+ 打字机字体。场景：生日、毕业。
 * 注意：背景 SVG 里不放文字（SVG 作为图片绘制时无法使用网页字体），片边标记全部用图形表示。
 */
import { F, fullRect, photo, sceneCopy, svgDoc, tx, type DesignCtx, type DesignOut, type PhotoDraft, type StyleDef } from '../kit';

/** 一列竖向片孔 */
function holesCol(cx: number, from: number, to: number, color: string) {
  let s = '';
  for (let y = from; y < to; y += 56) s += `<rect x="${cx - 10}" y="${y}" width="20" height="28" rx="4" fill="${color}"/>`;
  return s;
}
/** 一行横向片孔 */
function holesRow(cy: number, from: number, to: number, color: string) {
  let s = '';
  for (let x = from; x < to; x += 56) s += `<rect x="${x}" y="${cy - 10}" width="28" height="20" rx="4" fill="${color}"/>`;
  return s;
}
/** 片边标记：每格照片旁边一个小三角 + 两条短线 */
function edgeMarks(slots: PhotoDraft[], color: string, vertical: boolean) {
  return slots
    .map((s) => {
      if (vertical) {
        const x = s.x + s.w + 22;
        const y = s.y + 24;
        return `<path d="M${x - 7},${y} l14,9 l-14,9 Z" fill="${color}"/><rect x="${x - 3}" y="${y + 34}" width="6" height="40" fill="${color}" opacity="0.7"/><rect x="${x - 3}" y="${y + 84}" width="6" height="16" fill="${color}" opacity="0.7"/>`;
      }
      const x = s.x + 18;
      const y = s.y - 30;
      return `<path d="M${x},${y - 7} l9,7 l-9,7 Z" fill="${color}"/><rect x="${x + 24}" y="${y - 3}" width="44" height="6" fill="${color}" opacity="0.7"/><rect x="${x + 76}" y="${y - 3}" width="16" height="6" fill="${color}" opacity="0.7"/>`;
    })
    .join('');
}

function design(ctx: DesignCtx): DesignOut {
  const { w, h, bleed, p, scene, size } = ctx;
  const copy = sceneCopy(scene);
  const r = { color: p.bg, width: 0, radius: 6 };

  if (size === '2x6') {
    const photos = [70, 400, 730, 1060].map((y) => photo(80, y, 440, 310, 0, r));
    const body =
      fullRect(ctx, p.bg) +
      holesCol(22, -bleed - 10, h + bleed, p.frame) + holesCol(w - 22, -bleed - 10, h + bleed, p.frame) +
      edgeMarks(photos, p.accent, true) +
      `<rect x="80" y="1395" width="440" height="2" fill="${p.accent}" opacity="0.6"/>`;
    return {
      background: svgDoc(ctx, body),
      photos,
      texts: [
        tx({ role: 'names', text: copy.main, x: 80, y: 1410, w: 440, h: 130, font: F.mono(700), size: 60, color: p.text, maxLines: 2, lineHeight: 1.05 }),
        tx({ role: 'message', text: copy.line, x: 80, y: 1550, w: 440, h: 90, font: F.mono(400), size: 30, color: p.accent, maxLines: 2 }),
        tx({ role: 'date', text: '{{date|dot}}', x: 80, y: 1650, w: 440, h: 44, font: F.mono(400), size: 26, color: p.muted, letterSpacing: 100 }),
      ],
      logos: [],
    };
  }

  // 4x6：两条横向胶片，每条两格（印样 contact sheet 风格）
  const photos = [
    photo(80, 120, 500, 370, 0, r), photo(620, 120, 500, 370, 0, r),
    photo(80, 640, 500, 370, 0, r), photo(620, 640, 500, 370, 0, r),
  ];
  const grad = scene === 'graduation';
  const body =
    fullRect(ctx, p.bg) +
    [60, 580, 1070].map((cy) => holesRow(cy, -bleed - 10, w + bleed, p.frame)).join('') +
    edgeMarks(photos, p.accent, false) +
    `<rect x="90" y="1130" width="1020" height="2" fill="${p.accent}" opacity="0.6"/>`;
  return {
    background: svgDoc(ctx, body),
    photos,
    texts: [
      tx({ role: 'names', text: copy.main, x: 90, y: 1160, w: 1020, h: 150, font: F.mono(700), size: 84, color: p.text, maxLines: 2, lineHeight: 1.05 }),
      tx({ role: 'message', text: copy.line, x: 90, y: 1320, w: 1020, h: 110, font: F.mono(400), size: 44, color: p.accent, maxLines: 2 }),
      tx({ role: 'date', text: '{{date|dot}}', x: 90, y: 1440, w: 1020, h: 56, font: F.mono(400), size: 34, color: p.muted, letterSpacing: 100 }),
      tx({ role: 'studio', text: '{{studio}}', x: 90, y: 1670, w: 1020, h: 40, font: F.mono(400), size: 22, color: p.muted, letterSpacing: 150, uppercase: true }),
    ],
    logos: grad ? [{ x: 500, y: 1530, w: 200, h: 110, rotation: 0, fit: 'contain' }] : [],
  };
}

export const film: StyleDef = {
  id: 'film',
  scenes: ['birthday', 'graduation'],
  palettes: [
    { id: 'amber', name: { zh: '琥珀胶片', ko: '앰버 필름', en: 'Amber Film' }, colors: ['black', 'gold'], bg: '#171614', bg2: '#0E0D0C', accent: '#E9A93A', text: '#F3EBDD', muted: '#A89F92', frame: '#EDE6DA' },
    { id: 'kraft', name: { zh: '牛皮纸胶片', ko: '크라프트 필름', en: 'Kraft Film' }, colors: ['brown'], bg: '#CBAA80', bg2: '#B8966B', accent: '#3A2A1E', text: '#2E2016', muted: '#5C4532', frame: '#F6EEE2' },
  ],
  design,
};

