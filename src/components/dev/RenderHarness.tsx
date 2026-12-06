'use client';

/**
 * 缩略图生成用的渲染入口：scripts/render-assets.ts 通过浏览器调用 window.__ptb.render()，
 * 用与网站完全相同的渲染核心生成缩略图和效果图。
 */
import * as fabric from 'fabric';
import { useEffect } from 'react';
import { renderToDataURL } from '@/lib/render/renderer';
import { demoValues, samplePhotosFor } from '@/lib/render/samples';
import type { Locale, Template } from '@/lib/types/template';

export type AssetKind = 'thumbnail' | 'sample' | 'preview';

export interface RenderRequest {
  layoutId: string;
  kind: AssetKind;
  locale: Locale;
  /** 输出高度 px（宽度按成品比例计算） */
  height: number;
  /** 可选：直接传入模板（批量上架导入的草稿时用，草稿不在已上架列表里） */
  template?: Template;
}

declare global {
  interface Window {
    __ptb?: { render: (req: RenderRequest) => Promise<{ dataUrl: string; overflowTextIds: string[] }> };
    __ptbReady?: boolean;
  }
}

export function RenderHarness({ templates }: { templates: Template[] }) {
  useEffect(() => {
    window.__ptb = {
      async render({ layoutId, kind, locale, height, template }) {
        const tpl = template ?? templates.find((t) => t.layouts.some((l) => l.id === layoutId));
        const layout = tpl?.layouts.find((l) => l.id === layoutId);
        if (!tpl || !layout) throw new Error(`找不到版式：${layoutId}`);
        // 缩略图：照片位为占位块、英文示例文字；效果图/预览：示例照片 + 对应语言的示例名字
        const loc: Locale = kind === 'thumbnail' ? 'en' : locale;
        return renderToDataURL(
          layout,
          {
            locale: loc,
            values: demoValues(tpl, loc),
            photos: kind === 'thumbnail' ? undefined : samplePhotosFor(layout, tpl.category),
            mode: 'design',
          },
          {
            width: Math.round((height * layout.canvas.width) / layout.canvas.height),
            format: 'webp',
            quality: kind === 'preview' ? 0.9 : 0.85,
            includeBleed: false,
          },
        );
      },
    };
    // 调试用：在浏览器控制台里可以直接用 Fabric 复现排版问题（仅开发环境的页面）
    (window as unknown as { __fabric: typeof fabric }).__fabric = fabric;
    window.__ptbReady = true;
  }, [templates]);

  return <p className="p-4 text-sm text-muted">render harness · {templates.length} templates</p>;
}
