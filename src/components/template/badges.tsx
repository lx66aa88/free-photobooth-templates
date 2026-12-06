/** 尺寸说明（服务端和客户端组件都可以用） */
import { useTranslations } from 'next-intl';
import type { TemplateFormat } from '@/lib/types/template';

/** 可用尺寸：2×6 · 3 张 / 4×6 · 2 张（纯文字，不再加边框） */
export function FormatTags({ formats }: { formats: Pick<TemplateFormat, 'size' | 'photos' | 'layoutId'>[] }) {
  const t = useTranslations('common');
  return (
    <ul className="mt-0.5 flex flex-wrap gap-x-2.5 text-xs text-muted">
      {formats.map((f) => (
        <li key={f.layoutId}>
          {f.size.replace('x', '×')} · {t('photoCount', { count: f.photos })}
        </li>
      ))}
    </ul>
  );
}
