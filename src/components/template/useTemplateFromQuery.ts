'use client';

/**
 * 编辑器、批量生成页用：从地址栏的 ?t=<slug> 读出模板，再读取 /data/templates/<slug>.json。
 * 两个工具页各只有一个静态页面（不必为每个模板 × 每种语言都生成一份），需要放在 Suspense 里。
 */
import { useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { withBase } from '@/lib/base-path';
import type { Template } from '@/lib/types/template';

type State = { slug: string; template: Template | null; missing: boolean };

/** 同一个模板只请求一次（编辑器和批量页来回切换时直接用缓存） */
const cache = new Map<string, Promise<Template | null>>();
function load(slug: string): Promise<Template | null> {
  let p = cache.get(slug);
  if (!p) {
    p = fetch(withBase(`/data/templates/${encodeURIComponent(slug)}.json`))
      .then((r) => (r.ok ? (r.json() as Promise<Template>) : null))
      .catch(() => null);
    cache.set(slug, p);
  }
  return p;
}

export function useTemplateFromQuery(): { slug: string; template: Template | null; loading: boolean; missing: boolean } {
  const slug = useSearchParams().get('t') ?? '';
  const [state, setState] = useState<State>({ slug: '', template: null, missing: false });

  useEffect(() => {
    if (!slug) return;
    let alive = true;
    load(slug).then((template) => alive && setState({ slug, template, missing: !template }));
    return () => {
      alive = false;
    };
  }, [slug]);

  const current = state.slug === slug;
  return {
    slug,
    template: current ? state.template : null,
    loading: !!slug && !current,
    missing: !slug || (current && state.missing),
  };
}
