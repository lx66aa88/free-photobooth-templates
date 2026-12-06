/**
 * 韩式（korean）：柔和底色 + 模糊色块 + 线描小花 + 圆角照片 + 点线分隔。场景：婚礼、周岁宴（돌잔치）。
 */
import { F, blurFilter, fullRect, n, photo, sceneCopy, svgDoc, tx, type DesignCtx, type DesignOut, type StyleDef } from '../kit';

/** 线描五瓣小花 */
function flower(cx: number, cy: number, r: number, color: string, rot = 0) {
  let petals = '';
  for (let i = 0; i < 5; i++) {
    const a = rot + i * 72;
    petals += `<ellipse cx="0" cy="${-r}" rx="${n(r * 0.55)}" ry="${r}" transform="rotate(${a})"/>`;
  }
  return `<g transform="translate(${cx} ${cy})" fill="none" stroke="${color}" stroke-width="2.2">${petals}<circle r="${n(r * 0.3)}" fill="${color}" stroke="none"/></g>`;
}
/** 点线分隔 */
function dots(cx: number, cy: number, half: number, color: string) {
  let s = '';
  for (let x = cx - half; x <= cx + half; x += 14) s += `<circle cx="${x}" cy="${cy}" r="2.4" fill="${color}"/>`;
  return s;
}

function design(ctx: DesignCtx): DesignOut {
  const { w, h, p, scene, size } = ctx;
  const copy = sceneCopy(scene);
  const baby = scene === 'first-birthday';
  const blobs =
    `<g filter="url(#blur)" opacity="0.9"><ellipse cx="${w * 0.15}" cy="${h * 0.08}" rx="${w * 0.45}" ry="${w * 0.35}" fill="${p.bg2}"/>` +
    `<ellipse cx="${w * 0.95}" cy="${h * 0.62}" rx="${w * 0.4}" ry="${w * 0.45}" fill="${p.bg2}"/>` +
    `<ellipse cx="${w * 0.1}" cy="${h * 0.95}" rx="${w * 0.35}" ry="${w * 0.25}" fill="${p.bg2}"/></g>`;
  const defs = blurFilter('blur', w * 0.08);

  if (size === '2x6') {
    const rr = { color: '#FFFFFF', width: 0, radius: 22 };
    const photos = [60, 400, 740, 1080].map((y) => photo(60, y, 480, 320, 0, rr));
    const deco = flower(95, 1460, 16, p.accent, 10) + flower(505, 1470, 12, p.accent, 30) + dots(w / 2, 1600, 120, p.accent);
    const texts = baby
      ? [
          tx({ role: 'message', text: copy.line, x: 70, y: 1430, w: 460, h: 60, font: F.kserif(400), size: 28, color: p.accent }),
          tx({ role: 'names', text: copy.main, x: 70, y: 1495, w: 460, h: 95, font: F.kserif(700), size: 64, color: p.text }),
          tx({ role: 'date', text: '{{date|dot}}', x: 70, y: 1620, w: 460, h: 46, font: F.kserif(400), size: 28, color: p.text, letterSpacing: 150 }),
          tx({ role: 'studio', text: '{{studio}}', x: 70, y: 1680, w: 460, h: 36, font: F.kserif(400), size: 20, color: p.muted }),
        ]
      : [
          tx({ role: 'names', text: copy.main, x: 110, y: 1440, w: 380, h: 140, font: F.kserif(700), size: 56, color: p.text, maxLines: 2, lineHeight: 1.15 }),
          tx({ role: 'date', text: '{{date|dot}}', x: 70, y: 1620, w: 460, h: 46, font: F.kserif(400), size: 28, color: p.text, letterSpacing: 150 }),
          tx({ role: 'studio', text: '{{studio}}', x: 70, y: 1680, w: 460, h: 36, font: F.kserif(400), size: 20, color: p.muted }),
        ];
    return { background: svgDoc(ctx, fullRect(ctx, p.bg) + blobs + deco, defs), photos, texts, logos: [] };
  }

  const rr = { color: '#FFFFFF', width: 0, radius: 28 };
  const photos = [100, 760].map((y) => photo(100, y, 1000, 620, 0, rr));
  const deco = flower(150, 1480, 22, p.accent, 10) + flower(1050, 1490, 18, p.accent, 30) + dots(w / 2, 1600, 220, p.accent);
  const texts = baby
    ? [
        tx({ role: 'message', text: copy.line, x: 100, y: 1405, w: 1000, h: 60, font: F.kserif(400), size: 38, color: p.accent }),
        tx({ role: 'names', text: copy.main, x: 200, y: 1470, w: 800, h: 110, font: F.kserif(700), size: 88, color: p.text }),
        tx({ role: 'date', text: '{{date|dot}}', x: 100, y: 1620, w: 1000, h: 50, font: F.kserif(400), size: 36, color: p.text, letterSpacing: 150 }),
        tx({ role: 'studio', text: '{{studio}}', x: 100, y: 1685, w: 1000, h: 40, font: F.kserif(400), size: 24, color: p.muted }),
      ]
    : [
        tx({ role: 'names', text: copy.main, x: 200, y: 1415, w: 800, h: 160, font: F.kserif(700), size: 84, color: p.text, maxLines: 2, lineHeight: 1.1 }),
        tx({ role: 'date', text: '{{date|dot}}', x: 100, y: 1620, w: 1000, h: 50, font: F.kserif(400), size: 36, color: p.text, letterSpacing: 150 }),
        tx({ role: 'studio', text: '{{studio}}', x: 100, y: 1685, w: 1000, h: 40, font: F.kserif(400), size: 24, color: p.muted }),
      ];
  return { background: svgDoc(ctx, fullRect(ctx, p.bg) + blobs + deco, defs), photos, texts, logos: [] };
}

export const korean: StyleDef = {
  id: 'korean',
  scenes: ['wedding', 'first-birthday'],
  palettes: [
    { id: 'blush', name: { zh: '樱粉韩式', ko: '블러시 핑크', en: 'Soft Blush' }, colors: ['pink'], bg: '#F7E9E7', bg2: '#F0D3CF', accent: '#D58C8C', text: '#5A3B3B', muted: '#A88480', frame: '#FFFFFF' },
    { id: 'sage', name: { zh: '鼠尾草韩式', ko: '세이지 그린', en: 'Sage Garden' }, colors: ['green'], bg: '#E9EEE6', bg2: '#D3DFCC', accent: '#7F9B7B', text: '#3D4A3B', muted: '#86947F', frame: '#FFFFFF' },
  ],
  design,
};
