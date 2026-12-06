'use client';

/**
 * 筛选栏：场景、版式尺寸、照片格数、风格、颜色、免费/会员。
 * 每项后面显示“选上之后的结果数”；结果为 0 且未选中的项置灰。
 */
import { useLocale, useTranslations } from 'next-intl';
import { taxonomy } from '@/lib/dictionaries';
import { PHOTO_COUNTS, toggleValue, type ListKey, type TemplateQuery } from '@/lib/query';
import { SIZE_IDS, type Locale } from '@/lib/types/template';
import { useQueryNav } from './QueryNav';

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="border-b border-border py-4 first:pt-0 last:border-0">
      <legend className="mb-2.5 text-[13px] font-semibold tracking-wide text-muted">{title}</legend>
      {children}
    </fieldset>
  );
}

export function FilterPanel() {
  const t = useTranslations('filters');
  const ts = useTranslations('sizes');
  const tc = useTranslations('common');
  const locale = useLocale() as Locale;
  const { query, facets, navigate } = useQueryNav();

  const option = <K extends ListKey>(key: K, value: TemplateQuery[K][number], label: string) => {
    const selected = (query[key] as (string | number)[]).includes(value);
    const count = facets[key][String(value)] ?? 0;
    const disabled = !selected && count === 0;
    return (
      <li key={String(value)}>
        <button
          type="button"
          role="checkbox"
          aria-checked={selected}
          disabled={disabled}
          onClick={() => navigate(toggleValue(query, key, value))}
          className="flex min-h-9 w-full items-center gap-2.5 rounded-[var(--radius-sm)] px-1.5 text-left text-sm transition-colors duration-150 hover:bg-sunken disabled:cursor-default disabled:opacity-40 disabled:hover:bg-transparent"
        >
          <span className={`flex size-4 shrink-0 items-center justify-center rounded border ${selected ? 'border-brand bg-brand text-foreground' : 'border-foreground/25 bg-surface'}`}>
            {selected && (
              <svg aria-hidden viewBox="0 0 12 12" className="size-3" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="m2.5 6 2.5 2.5 4.5-5" />
              </svg>
            )}
          </span>
          <span className="flex-1">{label}</span>
          <span className="text-xs tabular-nums text-muted">{count}</span>
        </button>
      </li>
    );
  };

  return (
    <div>
      <Section title={t('category')}>
        <ul>{taxonomy.categories.map((c) => option('category', c.id, c.label[locale]))}</ul>
      </Section>
      <Section title={t('size')}>
        <ul>{SIZE_IDS.map((s) => option('size', s, ts(s)))}</ul>
      </Section>
      <Section title={t('photos')}>
        <ul className="grid grid-cols-2">{PHOTO_COUNTS.map((n) => option('photos', n, tc('photoCount', { count: n })))}</ul>
      </Section>
      <Section title={t('style')}>
        <ul>{taxonomy.styles.map((s) => option('style', s.id, s.label[locale]))}</ul>
      </Section>
      <Section title={t('color')}>
        <ul className="flex flex-wrap gap-2">
          {taxonomy.colors.map((c) => {
            const selected = query.color.includes(c.id);
            const count = facets.color[c.id] ?? 0;
            return (
              <li key={c.id}>
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={selected}
                  aria-label={`${c.label[locale]} (${count})`}
                  title={`${c.label[locale]} · ${count}`}
                  disabled={!selected && count === 0}
                  onClick={() => navigate(toggleValue(query, 'color', c.id))}
                  className={`flex size-8 items-center justify-center rounded-full border border-black/10 transition duration-150 disabled:opacity-25 ${selected ? 'ring-2 ring-brand ring-offset-2 ring-offset-background' : 'hover:scale-110'}`}
                  style={{ background: c.hex }}
                >
                  {selected && (
                    <svg aria-hidden viewBox="0 0 12 12" className={`size-3.5 ${['white', 'cream', 'gold', 'pink'].includes(c.id) ? 'text-black/70' : 'text-white'}`} fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="m2.5 6 2.5 2.5 4.5-5" />
                    </svg>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      </Section>
    </div>
  );
}
