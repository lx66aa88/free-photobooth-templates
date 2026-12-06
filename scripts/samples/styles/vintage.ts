/**
 * 复古（vintage）：纸张颗粒 + 暗角 + 双线边框 + 卷草角花 + 金色相框。场景：婚礼、生日。
 */
import { F, fullRect, grainFilter, photo, sceneCopy, svgDoc, tx, type DesignCtx, type DesignOut, type StyleDef } from '../kit';

/** 卷草角花（局部坐标：角点在 0,0，向 +x/+y 展开；用 scale 镜像到四个角） */
function flourish(x: number, y: number, sx: number, sy: number, color: string) {
  const d = [
    'M0,70 C0,30 30,0 70,0',
    'M16,100 C16,46 46,16 100,16',
    'M70,0 C92,0 100,16 89,25 C80,32 69,23 76,14',
    'M0,70 C0,92 16,100 25,89 C32,80 23,69 14,76',
    'M100,16 C120,16 128,8 140,8',
    'M16,100 C16,120 8,128 8,140',
  ].join(' ');
  return `<g transform="translate(${x} ${y}) scale(${sx} ${sy})" fill="none" stroke="${color}" stroke-width="2.4" stroke-linecap="round"><path d="${d}"/><circle cx="34" cy="34" r="5" fill="${color}" stroke="none"/></g>`;
}

/** 装饰分隔线：中心圆点 + 两侧渐细线 + 末端小卷 */
function ornament(cx: number, cy: number, half: number, color: string) {
  const side = (dir: 1 | -1) => {
    const x1 = cx + dir * 16;
    const x2 = cx + dir * half;
    return `<path d="M${x1},${cy} L${x2},${cy - 1.5} L${x2},${cy + 1.5} Z" fill="${color}"/><path d="M${x2},${cy} c${dir * 14},0 ${dir * 18},-14 ${dir * 6},-16 c${dir * -8},-1 ${dir * -10},8 ${dir * -3},10" fill="none" stroke="${color}" stroke-width="2"/>`;
  };
  return `<g>${side(-1)}${side(1)}<circle cx="${cx}" cy="${cy}" r="6" fill="${color}"/><circle cx="${cx}" cy="${cy}" r="11" fill="none" stroke="${color}" stroke-width="1.5"/></g>`;
}

function design(ctx: DesignCtx): DesignOut {
  const { w, h, p, scene, size } = ctx;
  const copy = sceneCopy(scene);
  const birthday = scene === 'birthday';
  const defs =
    grainFilter('grain', p.bg === '#1F3529' ? 0.1 : 0.07) +
    `<radialGradient id="vig" cx="50%" cy="45%" r="75%"><stop offset="55%" stop-color="${p.bg}"/><stop offset="100%" stop-color="${p.bg2}"/></radialGradient>`;
  const frame = { color: p.frame, width: 6, radius: 0 };
  const corners =
    flourish(40, 40, 1, 1, p.frame) + flourish(w - 40, 40, -1, 1, p.frame) +
    flourish(40, h - 40, 1, -1, p.frame) + flourish(w - 40, h - 40, -1, -1, p.frame);
  const base = (divY: number, half: number) =>
    svgDoc(
      ctx,
      fullRect(ctx, 'url(#vig)') + fullRect(ctx, '#ffffff', 'filter="url(#grain)"') +
        `<rect x="26" y="26" width="${w - 52}" height="${h - 52}" fill="none" stroke="${p.accent}" stroke-width="3"/>` +
        `<rect x="38" y="38" width="${w - 76}" height="${h - 76}" fill="none" stroke="${p.frame}" stroke-width="1.5"/>` +
        corners + ornament(w / 2, divY, half, p.frame),
      defs,
    );

  if (size === '2x6') {
    const photos = [100, 460, 820].map((y) => photo(80, y, 440, 330, 0, frame));
    const texts = birthday
      ? [
          tx({ role: 'title', text: copy.line, x: 70, y: 1200, w: 460, h: 70, font: F.display(700), size: 40, color: p.accent, letterSpacing: 150, uppercase: true, maxLines: 2, lineHeight: 1.05 }),
          tx({ role: 'names', text: copy.main, x: 70, y: 1280, w: 460, h: 170, font: F.script(), size: 110, color: p.text, maxLines: 2, lineHeight: 1 }),
          tx({ role: 'date', text: '{{date|dot}}', x: 70, y: 1510, w: 460, h: 50, font: F.display(400), size: 28, color: p.text, letterSpacing: 250 }),
        ]
      : [
          tx({ role: 'names', text: copy.main, x: 70, y: 1210, w: 460, h: 200, font: F.script(), size: 92, color: p.text, maxLines: 2, lineHeight: 1 }),
          tx({ role: 'date', text: '{{date|dot}}', x: 70, y: 1470, w: 460, h: 50, font: F.display(400), size: 28, color: p.text, letterSpacing: 250 }),
          tx({ role: 'message', text: copy.line, x: 70, y: 1540, w: 460, h: 90, font: F.display(400), size: 30, color: p.muted, maxLines: 2 }),
        ];
    return { background: base(birthday ? 1480 : 1440, 150), photos, texts, logos: [] };
  }

  const photos = [110, 760].map((y) => photo(110, y, 980, 600, 0, frame));
  const texts = birthday
    ? [
        tx({ role: 'title', text: copy.line, x: 110, y: 1390, w: 980, h: 70, font: F.display(700), size: 44, color: p.accent, letterSpacing: 200, uppercase: true, maxLines: 2, lineHeight: 1.05 }),
        tx({ role: 'names', text: copy.main, x: 110, y: 1460, w: 980, h: 150, font: F.script(), size: 120, color: p.text, lineHeight: 1 }),
        tx({ role: 'date', text: '{{date|dot}}', x: 110, y: 1655, w: 980, h: 50, font: F.display(400), size: 30, color: p.text, letterSpacing: 250 }),
      ]
    : [
        tx({ role: 'names', text: copy.main, x: 110, y: 1400, w: 980, h: 180, font: F.script(), size: 130, color: p.text, maxLines: 2, lineHeight: 1 }),
        tx({ role: 'date', text: '{{date|dot}}', x: 110, y: 1630, w: 980, h: 50, font: F.display(400), size: 32, color: p.text, letterSpacing: 250 }),
      ];
  return { background: base(birthday ? 1630 : 1600, 260), photos, texts, logos: [] };
}

export const vintage: StyleDef = {
  id: 'vintage',
  scenes: ['wedding', 'birthday'],
  palettes: [
    { id: 'burgundy', name: { zh: '酒红旧时光', ko: '버건디 빈티지', en: 'Burgundy Heirloom' }, colors: ['red', 'cream', 'gold'], bg: '#F2E8D8', bg2: '#DCC8A8', accent: '#7A2E3A', text: '#5A2330', muted: '#8A6A5A', frame: '#B39058' },
    { id: 'forest', name: { zh: '墨绿典藏', ko: '포레스트 골드', en: 'Forest Gold' }, colors: ['green', 'gold'], bg: '#1F3529', bg2: '#12221A', accent: '#C8A55A', text: '#F1E6D2', muted: '#BFAF8E', frame: '#C8A55A' },
  ],
  design,
};
