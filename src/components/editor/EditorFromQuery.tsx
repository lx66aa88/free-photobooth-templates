'use client';

/** 编辑器页的浏览器端入口：按 ?t=<slug> 读取模板后打开编辑器 */
import { TemplateMissing } from '../template/TemplateMissing';
import { useTemplateFromQuery } from '../template/useTemplateFromQuery';
import { Editor } from './Editor';

export function EditorSkeleton() {
  return <div className="h-[calc(100dvh-4rem)] animate-pulse bg-black/[0.03]" />;
}

export function EditorFromQuery() {
  const { template, missing } = useTemplateFromQuery();
  if (missing) return <TemplateMissing />;
  if (!template) return <EditorSkeleton />;
  // key：换模板时重新初始化编辑器状态
  return <Editor key={template.slug} template={template} />;
}
