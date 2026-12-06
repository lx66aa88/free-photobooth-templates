/**
 * 导航菜单数据（大菜单、手机抽屉、页脚共用）。在服务端算好数量后传给组件。
 */
import { taxonomy } from '@/lib/dictionaries';
import { templatesHref } from '@/lib/query';
import { repo } from '@/lib/repo';
import { SIZE_IDS, type Locale, type SizeId } from '@/lib/types/template';

export interface MenuItem {
  href: string;
  label: string;
  count: number;
  /** 颜色项的色值 */
  hex?: string;
}

export interface MenuData {
  scenes: MenuItem[];
  layouts: MenuItem[];
  styles: MenuItem[];
  colors: MenuItem[];
}

export function buildMenu(locale: Locale, sizeLabel: (s: SizeId) => string): MenuData {
  const all = repo.summaries();
  const count = (pred: (t: (typeof all)[number]) => boolean) => all.filter(pred).length;
  return {
    scenes: taxonomy.categories.map((c) => ({ href: templatesHref({ category: [c.id] }), label: c.label[locale], count: count((t) => t.category === c.id) })),
    layouts: SIZE_IDS.map((s) => ({ href: templatesHref({ size: [s] }), label: sizeLabel(s), count: count((t) => t.sizes.includes(s)) })),
    styles: taxonomy.styles.map((s) => ({ href: templatesHref({ style: [s.id] }), label: s.label[locale], count: count((t) => t.styleTags.includes(s.id)) })),
    colors: taxonomy.colors.map((c) => ({ href: templatesHref({ color: [c.id] }), label: c.label[locale], count: count((t) => t.colors.includes(c.id)), hex: c.hex })),
  };
}
