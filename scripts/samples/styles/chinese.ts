/**
 * 中式喜庆（chinese-festive）：回字纹边 + 祥云 + 圆形纹章 + 可编辑的“囍 / 福”装饰字。场景：婚礼、节日（春节）。
 * “囍 / 福”用文字（deco 角色）而不是画在背景里，商家可以在编辑器里改字或换字体。
 */
import { F, fullRect, n, photo, sceneCopy, svgDoc, tx, type DesignCtx, type DesignOut, type StyleDef } from '../kit';

/** 一排“回”字纹：外框 + 内框的小方块 */
function huiRow(x0: number, x1: number, y: number, u: number, color: string) {
  let s = '';
  for (let x = x0; x + u <= x1; x += u + 8) {
    const i = u * 0.28;
    s += `<rect x="${n(x)}" y="${y}" width="${u}" height="${u}"/><rect x="${n(x + i)}" y="${n(y + i)}" width="${n(u - 2 * i)}" height="${n(u - 2 * i)}"/>`;
  }
  return `<g fill="none" stroke="${color}" stroke-width="2.2">${s}</g>`;
}
/** 祥云：三个弧形云头 + 左端卷尾（sx = -1 时左右镜像） */
function cloud(cx: number, cy: number, s: number, color: string, sx = 1) {
  const d =
    `M${-1.3 * s},0 a${0.6 * s},${0.6 * s} 0 0 1 ${1.2 * s},0 a${0.45 * s},${0.45 * s} 0 0 1 ${0.9 * s},0 a${0.35 * s},${0.35 * s} 0 0 1 ${0.7 * s},0 ` +
    `M${-1.3 * s},0 a${0.28 * s},${0.28 * s} 0 1 0 ${0.3 * s},${-0.3 * s} M${-1.3 * s},0 h${-0.7 * s}`;
  return `<path d="${d}" transform="translate(${cx} ${cy}) scale(${sx} 1)" fill="none" stroke="${color}" stroke-width="${n(s * 0.09)}" stroke-linecap="round"/>`;
}
/** 圆形纹章：双圈 */
const medallion = (cx: number, cy: number, r: number, color: string) =>
  `<g fill="none" stroke="${color}"><circle cx="${cx}" cy="${cy}" r="${r}" stroke-width="3"/><circle cx="${cx}" cy="${cy}" r="${r - 10}" stroke-width="1.5"/></g>`;

function design(ctx: DesignCtx): DesignOut {
  const { w, h, p, scene, size } = ctx;
  const copy = sceneCopy(scene);
  const holiday = scene === 'holiday';
  const decoChar = holiday ? '福' : '囍';
  const defs = `<radialGradient id="glow" cx="50%" cy="40%" r="80%"><stop offset="50%" stop-color="${p.bg}"/><stop offset="100%" stop-color="${p.bg2}"/></radialGradient>`;
  const frame = { color: p.frame, width: 6, radius: 0 };
  const border =
    `<rect x="24" y="24" width="${w - 48}" height="${h - 48}" fill="none" stroke="${p.accent}" stroke-width="3"/>` +
    huiRow(48, w - 48, 42, 22, p.accent) + huiRow(48, w - 48, h - 64, 22, p.accent);

  if (size === '2x6') {
    const photos = [110, 460, 810].map((y) => photo(80, y, 440, 320, 0, frame));
    const art = medallion(300, 1260, 95, p.accent) + cloud(110, 1280, 34, p.accent) + cloud(490, 1280, 34, p.accent, -1);
    const texts = [
      tx({ role: 'deco', text: decoChar, x: 220, y: 1180, w: 160, h: 160, font: F.cn(900), size: 130, color: p.accent, autoFit: false }),
      holiday
        ? tx({ role: 'message', text: copy.main, x: 70, y: 1370, w: 460, h: 120, font: F.brush(), size: 66, color: p.text, maxLines: 2, lineHeight: 1.05 })
        : tx({ role: 'names', text: copy.main, x: 70, y: 1370, w: 460, h: 120, font: F.cn(600), size: 50, color: p.text, maxLines: 2, lineHeight: 1.15 }),
      tx({ role: holiday ? 'title' : 'message', text: copy.line, x: 70, y: 1500, w: 460, h: 50, font: F.cn(400), size: 28, color: p.muted }),
      tx({ role: 'date', text: '{{date|long}}', x: 70, y: 1560, w: 460, h: 50, font: F.cn(400), size: 30, color: p.text }),
      tx({ role: 'studio', text: '{{studio}}', x: 70, y: 1640, w: 460, h: 36, font: F.cn(400), size: 20, color: p.muted }),
    ];
    return { background: svgDoc(ctx, fullRect(ctx, 'url(#glow)') + border + art, defs), photos, texts, logos: [] };
  }

  const photos = [photo(110, 350, 980, 760, 0, frame)];
  const art = medallion(600, 195, 125, p.accent) + cloud(330, 210, 60, p.accent) + cloud(870, 210, 60, p.accent, -1);
  const texts = [
    tx({ role: 'deco', text: decoChar, x: 490, y: 85, w: 220, h: 220, font: F.cn(900), size: 170, color: p.accent, autoFit: false }),
    holiday
      ? tx({ role: 'message', text: copy.main, x: 100, y: 1160, w: 1000, h: 160, font: F.brush(), size: 110, color: p.text, maxLines: 2, lineHeight: 1 })
      : tx({ role: 'names', text: copy.main, x: 100, y: 1165, w: 1000, h: 150, font: F.cn(600), size: 80, color: p.text, maxLines: 2, lineHeight: 1.1 }),
    tx({ role: holiday ? 'title' : 'message', text: copy.line, x: 100, y: 1335, w: 1000, h: 60, font: F.cn(400), size: 38, color: p.muted }),
    tx({ role: 'date', text: '{{date|long}}', x: 100, y: 1410, w: 1000, h: 60, font: F.cn(400), size: 40, color: p.text }),
    tx({ role: 'studio', text: '{{studio}}', x: 100, y: 1640, w: 1000, h: 40, font: F.cn(400), size: 24, color: p.muted }),
  ];
  return {
    background: svgDoc(ctx, fullRect(ctx, 'url(#glow)') + border + art, defs),
    photos,
    texts,
    logos: holiday ? [] : [{ x: 510, y: 1500, w: 180, h: 110, rotation: 0, fit: 'contain' }],
  };
}

export const chinese: StyleDef = {
  id: 'chinese-festive',
  scenes: ['wedding', 'holiday'],
  palettes: [
    { id: 'crimson', name: { zh: '朱红鸿禧', ko: '크림슨 경사', en: 'Crimson Joy' }, colors: ['red', 'gold'], bg: '#A81F26', bg2: '#7A1117', accent: '#E3BF76', text: '#F8E6BF', muted: '#E9CC9C', frame: '#E3BF76' },
    { id: 'cream', name: { zh: '米金喜韵', ko: '크림 레드', en: 'Cream & Cinnabar' }, colors: ['cream', 'red'], bg: '#F6EBD9', bg2: '#E8D3B2', accent: '#B8322C', text: '#8E1E1A', muted: '#A0574A', frame: '#C59A45' },
  ],
  design,
};
