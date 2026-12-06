'use client';

/**
 * 一键换名：根据模板实际用到的变量自动生成表单（婚礼是新郎/新娘，生日是主角名字……），
 * 输入即实时更新左侧预览。商家名称会记在本机，换别的模板时自动带上。
 */
import { useLocale, useTranslations } from 'next-intl';
import { variableDefs } from '@/lib/dictionaries';
import type { Locale, VariableKey, VariableValues } from '@/lib/types/template';

export function RenameForm({
  keys,
  values,
  onChange,
  onReset,
  onClear,
  logoName,
  onLogo,
  tooLong,
}: {
  keys: VariableKey[];
  values: VariableValues;
  onChange: (key: VariableKey, value: string) => void;
  onReset: () => void;
  onClear: () => void;
  logoName: string | null;
  onLogo: (file: File | null) => void;
  /** 缩到最小字号仍放不下的字段 */
  tooLong: VariableKey[];
}) {
  const t = useTranslations('detail');
  const locale = useLocale() as Locale;
  const defs = keys.map((k) => variableDefs.find((d) => d.key === k)!).filter(Boolean);
  const input = 'field';

  return (
    <section aria-labelledby="rename-title" className="panel">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="rename-title" className="t-h3">
          {t('renameTitle')}
        </h2>
        <div className="flex gap-3 text-sm">
          <button type="button" onClick={onReset} className="link">
            {t('reset')}
          </button>
          <button type="button" onClick={onClear} className="text-muted hover:text-foreground">
            {t('clear')}
          </button>
        </div>
      </div>
      <p className="mt-1 text-sm text-muted">{t('renameDesc')}</p>

      <div className="mt-4 grid grid-cols-2 gap-3">
        {defs.map((d) => {
          if (d.type === 'image') {
            return (
              <div key={d.key} className="col-span-2">
                <span className="mb-1 block text-sm font-medium">{d.label[locale]}</span>
                <div className="flex items-center gap-3">
                  <label className="btn btn-secondary btn-sm cursor-pointer">
                    <input type="file" accept="image/png,image/svg+xml,image/jpeg,image/webp" className="sr-only" onChange={(e) => onLogo(e.target.files?.[0] ?? null)} />
                    {logoName ? t('logoReplace') : t('logoUpload')}
                  </label>
                  {logoName ? (
                    <span className="flex min-w-0 items-center gap-2 text-sm">
                      <span className="truncate text-muted">{logoName}</span>
                      <button type="button" onClick={() => onLogo(null)} className="shrink-0 text-muted hover:text-foreground">
                        {t('logoRemove')}
                      </button>
                    </span>
                  ) : (
                    <span className="text-xs text-muted">{t('logoHint')}</span>
                  )}
                </div>
              </div>
            );
          }
          const wide = d.key !== 'groom' && d.key !== 'bride';
          const long = tooLong.includes(d.key);
          return (
            <label key={d.key} className={wide ? 'col-span-2' : ''}>
              <span className="mb-1 block text-sm font-medium">{d.label[locale]}</span>
              <input
                type={d.type === 'date' ? 'date' : 'text'}
                value={values[d.key] ?? ''}
                maxLength={d.maxLength || undefined}
                onChange={(e) => onChange(d.key, e.target.value)}
                aria-invalid={long || undefined}
                className={`${input} ${long ? 'border-amber-500' : ''}`}
              />
              {long && <span className="mt-1 block text-xs text-amber-700">{t('tooLong')}</span>}
              {d.key === 'studio' && !long && <span className="mt-1 block text-xs text-muted">{t('studioRemembered')}</span>}
            </label>
          );
        })}
      </div>
    </section>
  );
}
