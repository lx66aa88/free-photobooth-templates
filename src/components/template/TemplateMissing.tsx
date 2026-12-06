'use client';

/** 工具页（编辑器、批量生成）找不到 ?t= 指定的模板时显示 */
import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';

export function TemplateMissing() {
  const t = useTranslations('notFound');
  return (
    <div className="mx-auto max-w-lg px-4 py-24 text-center">
      <h1 className="t-h2">{t('title')}</h1>
      <p className="mt-2 text-muted">{t('desc')}</p>
      <Link href="/templates" className="btn btn-primary mt-6">
        {t('browse')}
      </Link>
    </div>
  );
}
