/**
 * 分类图标条：全部 + 各场景 + 常用风格，首页和模板列表页共用。
 * 这里在构建时算好有哪些分类（只显示有模板的），展示交给 StripNav。
 * 列表页传 followUrl：选中项根据地址栏里的筛选条件在浏览器里判断。
 */
import { Suspense } from 'react';
import { taxonomy } from '@/lib/dictionaries';
import { templatesHref } from '@/lib/query';
import { repo } from '@/lib/repo';
import type { Locale } from '@/lib/types/template';
import { StripNav, StripNavFromUrl, type StripItem } from './StripNav';

/** 图标条里出现的风格（其余风格在筛选栏里选） */
const STRIP_STYLES = ['chinese-festive', 'minimal', 'vintage', 'cartoon', 'french', 'korean'];

export function CategoryStrip({ locale, allLabel, active = null, followUrl = false, className = '' }: { locale: Locale; allLabel: string; active?: string | null; followUrl?: boolean; className?: string }) {
  const all = repo.summaries();
  const scenes = taxonomy.categories.filter((c) => all.some((x) => x.category === c.id));
  const styles = taxonomy.styles.filter((s) => STRIP_STYLES.includes(s.id) && all.some((x) => x.styleTags.includes(s.id)));
  const items: StripItem[] = [
    { id: 'all', label: allLabel, href: '/templates' },
    ...scenes.map((c) => ({ id: c.id, label: c.label[locale], href: templatesHref({ category: [c.id] }) })),
    ...styles.map((st) => ({ id: st.id, label: st.label[locale], href: templatesHref({ style: [st.id] }) })),
  ];
  if (!followUrl) return <StripNav items={items} allLabel={allLabel} active={active} className={className} />;
  return (
    // 预渲染时没有地址栏参数，先按“全部”高亮；浏览器打开后按实际筛选条件更新
    <Suspense fallback={<StripNav items={items} allLabel={allLabel} active="all" className={className} />}>
      <StripNavFromUrl items={items} allLabel={allLabel} className={className} />
    </Suspense>
  );
}
