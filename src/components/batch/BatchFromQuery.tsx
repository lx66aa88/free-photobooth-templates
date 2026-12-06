'use client';

/** 批量生成页的浏览器端入口：按 ?t=<slug> 读取模板 */
import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { TemplateMissing } from '../template/TemplateMissing';
import { useTemplateFromQuery } from '../template/useTemplateFromQuery';
import { BatchGenerator } from './BatchGenerator';

export function BatchSkeleton() {
  return <div className="h-96 animate-pulse rounded-2xl bg-black/[0.04]" />;
}

export function BatchFromQuery() {
  const t = useTranslations('batch');
  const { template, missing } = useTemplateFromQuery();
  if (missing) return <TemplateMissing />;
  if (!template) return <BatchSkeleton />;
  return (
    <>
      <Link href={`/templates/${template.slug}`} className="mb-5 inline-block text-sm text-muted hover:text-foreground">
        ← {t('back')}
      </Link>
      <BatchGenerator key={template.slug} template={template} />
    </>
  );
}
