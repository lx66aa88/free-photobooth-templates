/**
 * 示例照片：代码绘制的扁平插画（原创），用于“已填入示例名字”的效果图。
 * 不使用任何真人照片或图库素材。尺寸 1200×900（4:3，与照相亭相机常见比例一致）。
 */
import { seeded, n } from './kit';

const W = 1200;
const H = 900;

interface Person {
  x: number;
  scale: number;
  skin: string;
  hair: string;
  outfit: string;
  longHair?: boolean;
  hat?: 'grad' | 'party' | 'veil';
  child?: boolean;
}

function person(p: Person): string {
  const s = p.scale * (p.child ? 0.68 : 1);
  const ground = 860;
  const headR = 62 * s;
  const bodyH = 330 * s;
  const bodyW = 230 * s;
  const headY = ground - bodyH - headR * 0.9;
  const x = p.x;
  let out = '';
  // 绘制顺序：头纱 → 长发 → 身体 → 脖子/头。头纱和长发在身体后面，只从两侧露出来
  if (p.hat === 'veil') out += `<path d="M${n(x - headR * 0.9)},${n(headY - headR * 0.6)} Q${n(x - headR * 2.4)},${n(headY + headR * 3)} ${n(x - headR * 1.6)},${n(ground - 40)} L${n(x + headR * 1.6)},${n(ground - 40)} Q${n(x + headR * 2.4)},${n(headY + headR * 3)} ${n(x + headR * 0.9)},${n(headY - headR * 0.6)} Z" fill="#FFFFFF" opacity="0.6"/>`;
  if (p.longHair) out += `<path d="M${n(x - headR * 1.05)},${n(headY)} Q${n(x - headR * 1.3)},${n(headY + headR * 2.2)} ${n(x - headR * 0.4)},${n(headY + headR * 2.1)} L${n(x + headR * 0.4)},${n(headY + headR * 2.1)} Q${n(x + headR * 1.3)},${n(headY + headR * 2.2)} ${n(x + headR * 1.05)},${n(headY)} Z" fill="${p.hair}"/>`;
  // 身体（圆角梯形）
  out += `<path d="M${n(x - bodyW / 2)},${ground} C${n(x - bodyW / 2)},${n(ground - bodyH * 0.7)} ${n(x - bodyW * 0.32)},${n(ground - bodyH)} ${x},${n(ground - bodyH)} C${n(x + bodyW * 0.32)},${n(ground - bodyH)} ${n(x + bodyW / 2)},${n(ground - bodyH * 0.7)} ${n(x + bodyW / 2)},${ground} Z" fill="${p.outfit}"/>`;
  // 脖子 + 头
  out += `<rect x="${n(x - headR * 0.32)}" y="${n(headY + headR * 0.6)}" width="${n(headR * 0.64)}" height="${n(headR * 0.7)}" fill="${p.skin}"/>`;
  out += `<circle cx="${x}" cy="${n(headY)}" r="${n(headR)}" fill="${p.skin}"/>`;
  // 刘海 / 短发
  out += `<path d="M${n(x - headR)},${n(headY)} A${n(headR)},${n(headR)} 0 0 1 ${n(x + headR)},${n(headY)} Q${x},${n(headY - headR * 0.45)} ${n(x - headR)},${n(headY)} Z" fill="${p.hair}"/>`;
  // 五官：眼睛 + 微笑
  out += `<circle cx="${n(x - headR * 0.35)}" cy="${n(headY + headR * 0.15)}" r="${n(headR * 0.08)}" fill="#3B2B25"/><circle cx="${n(x + headR * 0.35)}" cy="${n(headY + headR * 0.15)}" r="${n(headR * 0.08)}" fill="#3B2B25"/>`;
  out += `<path d="M${n(x - headR * 0.3)},${n(headY + headR * 0.42)} Q${x},${n(headY + headR * 0.68)} ${n(x + headR * 0.3)},${n(headY + headR * 0.42)}" fill="none" stroke="#3B2B25" stroke-width="${n(headR * 0.07)}" stroke-linecap="round"/>`;
  out += `<circle cx="${n(x - headR * 0.55)}" cy="${n(headY + headR * 0.4)}" r="${n(headR * 0.13)}" fill="#E88F8F" opacity="0.45"/><circle cx="${n(x + headR * 0.55)}" cy="${n(headY + headR * 0.4)}" r="${n(headR * 0.13)}" fill="#E88F8F" opacity="0.45"/>`;
  // 帽子
  if (p.hat === 'grad') out += `<path d="M${n(x - headR * 1.25)},${n(headY - headR * 0.75)} L${x},${n(headY - headR * 1.25)} L${n(x + headR * 1.25)},${n(headY - headR * 0.75)} L${x},${n(headY - headR * 0.3)} Z" fill="#262626"/><path d="M${n(x + headR * 0.9)},${n(headY - headR * 0.8)} v${n(headR * 0.9)}" stroke="#E8B64B" stroke-width="${n(headR * 0.08)}"/>`;
  if (p.hat === 'party') out += `<path d="M${n(x - headR * 0.45)},${n(headY - headR * 0.8)} L${n(x + headR * 0.1)},${n(headY - headR * 2)} L${n(x + headR * 0.6)},${n(headY - headR * 0.75)} Z" fill="#F2B84B"/><circle cx="${n(x + headR * 0.1)}" cy="${n(headY - headR * 2)}" r="${n(headR * 0.16)}" fill="#E07A8A"/>`;
  return out;
}

interface Scene {
  id: string;
  sky: [string, string];
  floor: string;
  people: Person[];
  confetti?: boolean;
}

const SKIN = ['#F2C9A8', '#E5B08C', '#C98E66', '#F6D5BC'];

function sceneSvg(sc: Scene): string {
  const rand = seeded(sc.id);
  let bokeh = '';
  for (let i = 0; i < 14; i++) {
    bokeh += `<circle cx="${n(rand() * W)}" cy="${n(rand() * H * 0.6)}" r="${n(20 + rand() * 60)}" fill="#FFFFFF" opacity="${n(0.08 + rand() * 0.18)}"/>`;
  }
  let confetti = '';
  if (sc.confetti) {
    const cs = ['#F2B84B', '#E07A8A', '#7FB3CC', '#8FBF8A'];
    for (let i = 0; i < 40; i++) {
      const cx = n(rand() * W);
      const cy = n(rand() * H * 0.7);
      confetti += `<rect x="${cx - 7}" y="${cy - 4}" width="14" height="8" rx="2" fill="${cs[i % 4]}" transform="rotate(${n(rand() * 180)} ${cx} ${cy})" opacity="0.85"/>`;
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sc.sky[0]}"/><stop offset="1" stop-color="${sc.sky[1]}"/></linearGradient></defs><rect width="${W}" height="${H}" fill="url(#sky)"/>${bokeh}<rect y="760" width="${W}" height="140" fill="${sc.floor}"/>${confetti}${sc.people.map(person).join('')}</svg>`;
}

/** 示例照片场景定义：按模板场景分组 */
const SCENES: Record<string, Scene[]> = {
  wedding: [
    { id: 'wedding-1', sky: ['#F6E3D4', '#E9C9B4'], floor: '#D9B79E', people: [{ x: 470, scale: 1, skin: SKIN[0], hair: '#3A2A22', outfit: '#2F3A4A' }, { x: 730, scale: 0.95, skin: SKIN[3], hair: '#5A3A2A', outfit: '#FFFFFF', longHair: true, hat: 'veil' }] },
    { id: 'wedding-2', sky: ['#E3ECE4', '#C9D9CC'], floor: '#AFC3B2', people: [{ x: 500, scale: 1.05, skin: SKIN[1], hair: '#2B211C', outfit: '#3C3C3C' }, { x: 720, scale: 0.98, skin: SKIN[0], hair: '#2B211C', outfit: '#F7F1EA', longHair: true }] },
    { id: 'wedding-3', sky: ['#F2DCE0', '#E2BCC4'], floor: '#CFA3AC', people: [{ x: 360, scale: 0.85, skin: SKIN[2], hair: '#2B211C', outfit: '#7A2E3A', longHair: true }, { x: 600, scale: 1, skin: SKIN[0], hair: '#3A2A22', outfit: '#2F3A4A' }, { x: 840, scale: 0.95, skin: SKIN[3], hair: '#6B4A32', outfit: '#FFFFFF', longHair: true, hat: 'veil' }] },
  ],
  party: [
    { id: 'party-1', sky: ['#FBE7C6', '#F4CFA0'], floor: '#E5B57E', confetti: true, people: [{ x: 420, scale: 0.95, skin: SKIN[0], hair: '#3A2A22', outfit: '#E07A8A', hat: 'party' }, { x: 760, scale: 1, skin: SKIN[2], hair: '#2B211C', outfit: '#5E9FB3', longHair: true, hat: 'party' }] },
    { id: 'party-2', sky: ['#E6E1F4', '#CFC6EA'], floor: '#B3A8D6', confetti: true, people: [{ x: 320, scale: 0.9, skin: SKIN[3], hair: '#5A3A2A', outfit: '#F2B84B', longHair: true }, { x: 600, scale: 1, skin: SKIN[1], hair: '#2B211C', outfit: '#3C5A7A', hat: 'party' }, { x: 880, scale: 0.92, skin: SKIN[0], hair: '#3A2A22', outfit: '#8FBF8A' }] },
  ],
  baby: [
    { id: 'baby-1', sky: ['#FCEFE6', '#F6D9C6'], floor: '#EBC3A8', confetti: true, people: [{ x: 420, scale: 1, skin: SKIN[0], hair: '#3A2A22', outfit: '#C9DED4', longHair: true }, { x: 680, scale: 1, skin: SKIN[3], hair: '#3A2A22', outfit: '#F4C7CF', child: true, hat: 'party' }, { x: 900, scale: 1, skin: SKIN[0], hair: '#2B211C', outfit: '#6E8790' }] },
    { id: 'baby-2', sky: ['#E8F1F6', '#CDE0EA'], floor: '#AFCBDA', people: [{ x: 600, scale: 1.2, skin: SKIN[3], hair: '#5A3A2A', outfit: '#F2C46B', child: true }] },
  ],
  grad: [
    { id: 'grad-1', sky: ['#E3ECF4', '#C3D6E6'], floor: '#9DB8CF', confetti: true, people: [{ x: 460, scale: 1, skin: SKIN[1], hair: '#2B211C', outfit: '#262626', hat: 'grad' }, { x: 740, scale: 0.97, skin: SKIN[0], hair: '#3A2A22', outfit: '#262626', longHair: true, hat: 'grad' }] },
    { id: 'grad-2', sky: ['#F4EEDF', '#E4D6B8'], floor: '#CDB88C', people: [{ x: 600, scale: 1.1, skin: SKIN[2], hair: '#2B211C', outfit: '#262626', hat: 'grad' }] },
  ],
  group: [
    { id: 'group-1', sky: ['#EDEBE6', '#D6D2C9'], floor: '#B9B3A6', people: [{ x: 250, scale: 0.9, skin: SKIN[0], hair: '#2B211C', outfit: '#2F3A4A' }, { x: 480, scale: 0.95, skin: SKIN[2], hair: '#3A2A22', outfit: '#7D8486', longHair: true }, { x: 720, scale: 0.92, skin: SKIN[1], hair: '#2B211C', outfit: '#262A2B' }, { x: 950, scale: 0.9, skin: SKIN[3], hair: '#5A3A2A', outfit: '#B08D57', longHair: true }] },
    { id: 'group-2', sky: ['#F7E0D6', '#ECC2B0'], floor: '#D9A189', confetti: true, people: [{ x: 330, scale: 0.95, skin: SKIN[1], hair: '#2B211C', outfit: '#B8322C' }, { x: 600, scale: 0.85, skin: SKIN[3], hair: '#3A2A22', outfit: '#E3BF76', child: true }, { x: 870, scale: 0.95, skin: SKIN[0], hair: '#2B211C', outfit: '#A81F26', longHair: true }] },
  ],
};

/** 模板场景 → 示例照片组 */
const BY_CATEGORY: Record<string, string> = {
  wedding: 'wedding',
  birthday: 'party',
  'first-birthday': 'baby',
  graduation: 'grad',
  corporate: 'group',
  holiday: 'group',
  general: 'group',
};

/** 生成全部示例照片，返回 { 文件名: SVG } 和 { 场景: URL 列表 } */
export function buildSamplePhotos(): { files: Record<string, string>; byCategory: Record<string, string[]> } {
  const files: Record<string, string> = {};
  for (const list of Object.values(SCENES)) for (const sc of list) files[`${sc.id}.svg`] = sceneSvg(sc);
  const byCategory: Record<string, string[]> = {};
  for (const [cat, group] of Object.entries(BY_CATEGORY)) byCategory[cat] = SCENES[group].map((s) => `/samples/photos/${s.id}.svg`);
  return { files, byCategory };
}
