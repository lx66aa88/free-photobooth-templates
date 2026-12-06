/**
 * 简约（minimal）：大量留白 + 双细线边框 + 菱形分隔符。场景：婚礼、企业活动。
 */
import { F, fullRect, n, photo, sceneCopy, svgDoc, tx, type DesignCtx, type DesignOut, type StyleDef } from '../kit';

/** 菱形分隔符：中间一个小菱形，两侧细线 */
function divider(cx: number, cy: number, half: number, color: string) {
  const d = 9;
  return `<g stroke="${color}" fill="none" stroke-width="1.6"><line x1="${n(cx - half)}" y1="${cy}" x2="${n(cx - d * 2)}" y2="${cy}"/><line x1="${n(cx + d * 2)}" y1="${cy}" x2="${n(cx + half)}" y2="${cy}"/><path d="M${cx},${cy - d} L${cx + d},${cy} L${cx},${cy + d} L${cx - d},${cy} Z" fill="${color}"/></g>`;
}

function design(ctx: DesignCtx): DesignOut {
  const { w, h, p, scene, size } = ctx;
  const corp = scene === 'corporate';
  const copy = sceneCopy(scene);
  const border =
    `<rect x="22" y="22" width="${w - 44}" height="${h - 44}" fill="none" stroke="${p.accent}" stroke-width="2"/>` +
    `<rect x="32" y="32" width="${w - 64}" height="${h - 64}" fill="none" stroke="${p.accent}" stroke-width="1" opacity="0.55"/>`;

  if (size === '2x6') {
    const photos = [70, 450, 830].map((y) => photo(60, y, 480, 360));
    const divY = corp ? 1525 : 1450;
    const texts = corp
      ? [
          tx({ role: 'title', text: copy.main, x: 70, y: 1360, w: 460, h: 140, font: F.serif(600), size: 54, color: p.text, maxLines: 2, lineHeight: 1.1 }),
          tx({ role: 'date', text: '{{date|dot}}', x: 70, y: 1550, w: 460, h: 50, font: F.sans(300), size: 28, color: p.text, letterSpacing: 300 }),
          tx({ role: 'message', text: copy.line, x: 70, y: 1610, w: 460, h: 50, font: F.sans(300), size: 22, color: p.muted }),
        ]
      : [
          tx({ role: 'names', text: copy.main, x: 70, y: 1250, w: 460, h: 170, font: F.serif(600), size: 66, color: p.text, maxLines: 2, lineHeight: 1.1 }),
          tx({ role: 'date', text: '{{date|dot}}', x: 70, y: 1480, w: 460, h: 50, font: F.sans(300), size: 30, color: p.text, letterSpacing: 300 }),
          tx({ role: 'message', text: copy.line, x: 70, y: 1545, w: 460, h: 90, font: F.serif(400), size: 32, color: p.muted, maxLines: 2 }),
          tx({ role: 'studio', text: '{{studio}}', x: 70, y: 1670, w: 460, h: 40, font: F.sans(300), size: 20, color: p.muted, letterSpacing: 200, uppercase: true }),
        ];
    return {
      background: svgDoc(ctx, fullRect(ctx, p.bg) + border + divider(w / 2, divY, 120, p.accent)),
      photos,
      texts,
      logos: corp ? [{ x: 210, y: 1240, w: 180, h: 100, rotation: 0, fit: 'contain' }] : [],
    };
  }

  // 4x6：一张大方图
  const photos = [photo(60, 60, 1080, 1080)];
  const divY = corp ? 1525 : 1410;
  const texts = corp
    ? [
        tx({ role: 'title', text: copy.main, x: 100, y: 1335, w: 1000, h: 160, font: F.serif(600), size: 76, color: p.text, maxLines: 2, lineHeight: 1.1 }),
        tx({ role: 'date', text: '{{date|dot}}', x: 100, y: 1550, w: 1000, h: 56, font: F.sans(300), size: 36, color: p.text, letterSpacing: 300 }),
        tx({ role: 'message', text: copy.line, x: 100, y: 1620, w: 1000, h: 56, font: F.sans(300), size: 30, color: p.muted }),
      ]
    : [
        tx({ role: 'names', text: copy.main, x: 100, y: 1200, w: 1000, h: 170, font: F.serif(600), size: 104, color: p.text, maxLines: 2, lineHeight: 1.05 }),
        tx({ role: 'date', text: '{{date|dot}}', x: 100, y: 1440, w: 1000, h: 60, font: F.sans(300), size: 40, color: p.text, letterSpacing: 300 }),
        tx({ role: 'message', text: copy.line, x: 100, y: 1520, w: 1000, h: 70, font: F.serif(400), size: 44, color: p.muted }),
        tx({ role: 'studio', text: '{{studio}}', x: 100, y: 1670, w: 1000, h: 40, font: F.sans(300), size: 24, color: p.muted, letterSpacing: 200, uppercase: true }),
      ];
  return {
    background: svgDoc(ctx, fullRect(ctx, p.bg) + border + divider(w / 2, divY, 200, p.accent)),
    photos,
    texts,
    logos: corp ? [{ x: 470, y: 1190, w: 260, h: 130, rotation: 0, fit: 'contain' }] : [],
  };
}

export const minimal: StyleDef = {
  id: 'minimal',
  scenes: ['wedding', 'corporate'],
  palettes: [
    { id: 'ivory', name: { zh: '素笺金线', ko: '아이보리 라인', en: 'Ivory Line' }, colors: ['cream', 'gold'], bg: '#F7F3EC', bg2: '#EFE8DC', accent: '#B08D57', text: '#3A332B', muted: '#8C8273', frame: '#B08D57' },
    { id: 'mist', name: { zh: '雾灰极简', ko: '미스트 그레이', en: 'Mist Grey' }, colors: ['gray', 'black'], bg: '#ECEEEE', bg2: '#E1E4E4', accent: '#2E3233', text: '#262A2B', muted: '#7D8486', frame: '#2E3233' },
  ],
  design,
};
