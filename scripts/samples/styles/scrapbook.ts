/**
 * 手账（scrapbook）：方格/点阵纸 + 拍立得白边 + 照片投影 + 手绘涂鸦；
 * 和纸胶带放在前景层（overlay），盖在照片上方，更像真的贴上去。场景：周岁宴、毕业。
 */
import { F, blurFilter, fullRect, n, photo, photoShadow, sceneCopy, svgDoc, tx, type DesignCtx, type DesignOut, type PhotoDraft, type StyleDef } from '../kit';

/** 五角星（描边） */
function star(cx: number, cy: number, r: number, color: string, rot = 0) {
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const rr = i % 2 === 0 ? r : r * 0.45;
    const a = (Math.PI / 5) * i - Math.PI / 2;
    pts.push(`${n(cx + rr * Math.cos(a))},${n(cy + rr * Math.sin(a))}`);
  }
  return `<polygon points="${pts.join(' ')}" fill="none" stroke="${color}" stroke-width="3.5" stroke-linejoin="round" transform="rotate(${rot} ${cx} ${cy})"/>`;
}
/** 爱心（填充） */
const heart = (cx: number, cy: number, s: number, color: string) =>
  `<path d="M${cx},${n(cy + s * 0.9)} C${n(cx - s * 1.4)},${n(cy)} ${n(cx - s * 0.7)},${n(cy - s * 1.1)} ${cx},${n(cy - s * 0.35)} C${n(cx + s * 0.7)},${n(cy - s * 1.1)} ${n(cx + s * 1.4)},${n(cy)} ${cx},${n(cy + s * 0.9)} Z" fill="${color}"/>`;
/** 波浪线 */
function squiggle(x: number, y: number, len: number, color: string) {
  let d = `M${x},${y}`;
  for (let i = 0; i < len / 30; i++) d += ` q15,${i % 2 ? 14 : -14} 30,0`;
  return `<path d="${d}" fill="none" stroke="${color}" stroke-width="4" stroke-linecap="round"/>`;
}
/** 和纸胶带：两端锯齿的半透明长条 */
function tape(cx: number, cy: number, len: number, rot: number, color: string) {
  const hw = len / 2;
  const hh = 18;
  let d = `M${-hw},${-hh} L${hw},${-hh}`;
  for (let i = 0; i < 6; i++) d += ` L${hw + (i % 2 ? 0 : 6)},${n(-hh + ((i + 1) * hh * 2) / 6)}`;
  d += ` L${-hw},${hh}`;
  for (let i = 0; i < 6; i++) d += ` L${-hw - (i % 2 ? 0 : 6)},${n(hh - ((i + 1) * hh * 2) / 6)}`;
  return `<path d="${d} Z" fill="${color}" opacity="0.78" transform="translate(${n(cx)} ${n(cy)}) rotate(${rot})"/>`;
}

function paper(ctx: DesignCtx) {
  const { p } = ctx;
  const dotted = ctx.p.id === 'mint';
  const pat = dotted
    ? `<pattern id="paper" width="36" height="36" patternUnits="userSpaceOnUse"><circle cx="18" cy="18" r="2.6" fill="${p.bg2}"/></pattern>`
    : `<pattern id="paper" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M40,0 L0,0 0,40" fill="none" stroke="${p.bg2}" stroke-width="1.5"/></pattern>`;
  return { defs: pat + blurFilter('soft', 9), body: fullRect(ctx, p.bg) + fullRect(ctx, 'url(#paper)') };
}

/** 每张照片顶部中间贴一条胶带 */
const tapesFor = (photos: PhotoDraft[], ctx: DesignCtx, len: number) =>
  photos
    .map((s, i) => {
      const a = (s.rotation * Math.PI) / 180;
      const cx = s.x + s.w / 2 + Math.sin(a) * (s.h / 2 + 8);
      const cy = s.y + s.h / 2 - Math.cos(a) * (s.h / 2 + 8);
      return tape(cx, cy, len, s.rotation + (i % 2 ? 5 : -6), i % 2 ? ctx.p.frame : ctx.p.accent);
    })
    .join('');

function design(ctx: DesignCtx): DesignOut {
  const { w, p, scene, size } = ctx;
  const copy = sceneCopy(scene);
  const frame = { color: '#FFFFFF', width: 16, radius: 2 };
  const { defs, body } = paper(ctx);

  if (size === '2x6') {
    const photos = [
      photo(80, 80, 440, 320, -3, frame),
      photo(80, 470, 440, 320, 2.5, frame),
      photo(80, 860, 440, 320, -2, frame),
    ];
    const doodles =
      star(110, 1265, 22, p.accent, 10) + star(500, 1600, 18, p.frame, -8) + heart(495, 1255, 16, p.accent) +
      heart(100, 1610, 13, p.frame) + squiggle(200, 1650, 200, p.accent);
    return {
      background: svgDoc(ctx, body + photos.map((s) => photoShadow(s, 16, 'soft')).join('') + doodles, defs),
      overlay: svgDoc(ctx, tapesFor(photos, ctx, 130)),
      photos,
      texts: [
        tx({ role: 'names', text: copy.main, x: 70, y: 1270, w: 460, h: 140, font: F.hand(), size: 96, color: p.text, maxLines: 2, lineHeight: 0.95 }),
        tx({ role: 'message', text: copy.line, x: 70, y: 1420, w: 460, h: 110, font: F.hand(), size: 50, color: p.accent, maxLines: 2, lineHeight: 1 }),
        tx({ role: 'date', text: '{{date|dot}}', x: 70, y: 1540, w: 460, h: 56, font: F.hand(), size: 40, color: p.muted }),
      ],
      logos: [],
    };
  }

  const photos = [
    photo(100, 90, 1000, 600, -1.5, frame),
    photo(100, 770, 480, 360, 2.5, frame),
    photo(620, 790, 480, 360, -2, frame),
  ];
  const doodles =
    star(150, 1250, 30, p.accent, 12) + star(1060, 1560, 26, p.frame, -10) + heart(1050, 1240, 22, p.accent) +
    heart(140, 1580, 18, p.frame) + squiggle(w / 2 - 150, 1630, 300, p.accent);
  return {
    background: svgDoc(ctx, body + photos.map((s) => photoShadow(s, 16, 'soft')).join('') + doodles, defs),
    overlay: svgDoc(ctx, tapesFor(photos, ctx, 170)),
    photos,
    texts: [
      tx({ role: 'names', text: copy.main, x: 200, y: 1200, w: 800, h: 160, font: F.hand(), size: 130, color: p.text, maxLines: 2, lineHeight: 0.95 }),
      tx({ role: 'message', text: copy.line, x: 100, y: 1370, w: 1000, h: 120, font: F.hand(), size: 64, color: p.accent, maxLines: 2, lineHeight: 1 }),
      tx({ role: 'date', text: '{{date|dot}}', x: 100, y: 1500, w: 1000, h: 60, font: F.hand(), size: 48, color: p.muted }),
      tx({ role: 'studio', text: '{{studio}}', x: 100, y: 1680, w: 1000, h: 40, font: F.sans(300), size: 22, color: p.muted, letterSpacing: 150, uppercase: true }),
    ],
    logos: [],
  };
}

export const scrapbook: StyleDef = {
  id: 'scrapbook',
  scenes: ['first-birthday', 'graduation'],
  palettes: [
    { id: 'pink', name: { zh: '粉色手账', ko: '핑크 다꾸', en: 'Pink Scrapbook' }, colors: ['cream', 'pink'], bg: '#FBF5EA', bg2: '#EBDDC6', accent: '#E07A8A', text: '#4B3A34', muted: '#8D766C', frame: '#F2C46B' },
    { id: 'mint', name: { zh: '薄荷手账', ko: '민트 다꾸', en: 'Mint Scrapbook' }, colors: ['green', 'blue'], bg: '#EEF6F2', bg2: '#C9DED4', accent: '#5E9FB3', text: '#2E4752', muted: '#6E8790', frame: '#F2B84B' },
  ],
  design,
};
