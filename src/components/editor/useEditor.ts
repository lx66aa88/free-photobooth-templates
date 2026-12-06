'use client';

/**
 * 编辑器状态：
 * - docs：每个版式一份可修改的副本（模板本身只读），2×6 和 4×6 的修改互不影响
 * - 历史记录：只记录版式修改（位置、字体、增删文字），用于撤销 / 重做；表单输入不进历史
 * - 照片按照片位 id 共享：在 2×6 上传的照片，切到 4×6 时自动带过去
 * - 自动保存到本机（作品 = 修改后的版式 + 填写的值），批量生成页面会读取
 */
import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { clearProject, loadProject, saveProject } from '@/lib/editor/project';
import type { PhotoCrop, RenderOptions } from '@/lib/render/renderer';
import { demoValues, samplePhotosFor } from '@/lib/render/samples';
import type { Layout, Locale, Template, TextBox, VariableKey, VariableValues } from '@/lib/types/template';

export type Docs = Record<string, Layout>;
export interface Selection {
  kind: 'text' | 'photo' | 'logo';
  id: string;
}

interface HistoryState {
  docs: Docs;
  past: Docs[];
  future: Docs[];
}
type Action =
  | { type: 'commit'; layoutId: string; doc: Layout }
  | { type: 'undo' }
  | { type: 'redo' }
  | { type: 'load'; docs: Docs };

const MAX_HISTORY = 50;

function reducer(s: HistoryState, a: Action): HistoryState {
  switch (a.type) {
    case 'commit':
      return { docs: { ...s.docs, [a.layoutId]: a.doc }, past: [...s.past.slice(-MAX_HISTORY + 1), s.docs], future: [] };
    case 'undo':
      if (!s.past.length) return s;
      return { docs: s.past[s.past.length - 1], past: s.past.slice(0, -1), future: [s.docs, ...s.future] };
    case 'redo':
      if (!s.future.length) return s;
      return { docs: s.future[0], past: [...s.past, s.docs], future: s.future.slice(1) };
    case 'load':
      return { docs: a.docs, past: s.docs === a.docs ? s.past : [...s.past, s.docs], future: [] };
  }
}

const cloneDocs = (t: Template): Docs => Object.fromEntries(t.layouts.map((l) => [l.id, structuredClone(l)]));
const COVER_ORDER = ['4x6', '5x5', '6x4', '2x6', 'welcome'];

export function useEditor(template: Template, locale: Locale, initialSize?: string | null, opts: { persist?: boolean } = {}) {
  // persist = false：不读写本机保存的作品（只预览、不保存的场景用）
  const persist = opts.persist ?? true;
  const original = useMemo(() => cloneDocs(template), [template]);
  const [hist, dispatch] = useReducer(reducer, { docs: original, past: [], future: [] });
  const firstLayout =
    template.layouts.find((l) => l.size === initialSize) ?? [...template.layouts].sort((a, b) => COVER_ORDER.indexOf(a.size) - COVER_ORDER.indexOf(b.size))[0];
  const [layoutId, setLayoutId] = useState(firstLayout.id);
  const [values, setValues] = useState<VariableValues>(() => demoValues(template, locale));
  const [photos, setPhotos] = useState<Record<string, { url: string; name: string }>>({});
  const [useSamples, setUseSamples] = useState(true);
  const [crops, setCrops] = useState<Record<string, PhotoCrop>>({});
  const [logo, setLogo] = useState<{ url: string; name: string } | null>(null);
  const [selection, setSelection] = useState<Selection | null>(null);
  const [guides, setGuides] = useState(true);
  const [restored, setRestored] = useState(false);

  const doc = hist.docs[layoutId];

  // 表单是否被改过（决定撤销回原样时是否删除作品）
  const valuesTouched = useRef(false);
  // 本次打开后用户是否真的改过东西：没改过就不自动保存，避免覆盖或误删已保存的作品
  const dirty = useRef(false);

  // 打开时恢复本机保存的作品
  useEffect(() => {
    if (!persist) return;
    const apply = (layouts: Docs, vals: VariableValues) => {
      dispatch({ type: 'load', docs: { ...cloneDocs(template), ...layouts } });
      setValues(vals);
      valuesTouched.current = true;
      setRestored(true);
    };
    const local = loadProject(template);
    // 挂载时从浏览器存储恢复一次（外部存储 → React 状态）
    if (local) apply(local.layouts, local.values);
  }, [template, persist]);

  // 自动保存到本机（防抖）；撤销回模板原样时删除作品
  useEffect(() => {
    if (!persist || !dirty.current) return;
    const timer = setTimeout(() => {
      const pristine = hist.docs === original && !valuesTouched.current;
      if (pristine) clearProject(template.slug);
      else saveProject(template, hist.docs, values);
    }, 600);
    return () => clearTimeout(timer);
  }, [hist.docs, values, template, original, persist]);

  /** 修改当前版式（进历史记录） */
  const commit = useCallback((update: (d: Layout) => void) => {
    const next = structuredClone(hist.docs[layoutId]);
    update(next);
    dirty.current = true;
    dispatch({ type: 'commit', layoutId, doc: next });
  }, [hist.docs, layoutId]);

  const updateText = (id: string, patch: Partial<TextBox>) =>
    commit((d) => {
      const t = d.texts.find((x) => x.id === id);
      if (t) Object.assign(t, patch);
    });

  const addText = (text: string, font: TextBox['font']) => {
    const id = `custom-${Date.now().toString(36)}`;
    commit((d) => {
      const { width: w, height: h, safeArea: s } = d.canvas;
      const bw = Math.min(w - 2 * s, 720);
      d.texts.push({
        id, role: 'custom', text, x: (w - bw) / 2, y: h / 2 - 60, w: bw, h: 120, rotation: 0,
        font, size: Math.round(w / 12), minSize: Math.round(w / 30), color: d.texts[0]?.color ?? '#333333',
        align: 'center', autoFit: true, maxLines: 2, lineHeight: 1.15,
      });
    });
    setSelection({ kind: 'text', id });
  };

  const removeSelected = () => {
    if (!selection || selection.kind === 'photo') return;
    commit((d) => {
      if (selection.kind === 'text') d.texts = d.texts.filter((x) => x.id !== selection.id);
      else d.logos = d.logos.filter((x) => x.id !== selection.id);
    });
    setSelection(null);
  };

  const resetToTemplate = () => {
    dispatch({ type: 'load', docs: cloneDocs(template) });
    setValues(demoValues(template, locale));
    valuesTouched.current = false;
    dirty.current = true;
    setCrops({});
    clearProject(template.slug);
    setRestored(false);
    setSelection(null);
  };

  const cropKey = (slotId: string) => `${layoutId}:${slotId}`;
  const samplePhotos = samplePhotosFor(doc, template.category);
  const options: RenderOptions = {
    locale,
    values,
    photos: Object.fromEntries(
      doc.photoSlots.map((s) => [s.id, photos[s.id]?.url ?? (useSamples ? samplePhotos[s.id] : '')]).filter(([, url]) => url),
    ),
    crops: Object.fromEntries(doc.photoSlots.map((s) => [s.id, crops[cropKey(s.id)]]).filter(([, c]) => c)),
    logoUrl: logo?.url ?? null,
    mode: 'design',
    guides,
  };

  return {
    template, doc, docs: hist.docs, layoutId, setLayoutId: (id: string) => { setLayoutId(id); setSelection(null); },
    canUndo: hist.past.length > 0, canRedo: hist.future.length > 0,
    undo: () => { dirty.current = true; dispatch({ type: 'undo' }); }, redo: () => { dirty.current = true; dispatch({ type: 'redo' }); },
    commit, updateText, addText, removeSelected, resetToTemplate, restored,
    values,
    setValue: (k: VariableKey, v: string) => { valuesTouched.current = true; dirty.current = true; setValues((cur) => ({ ...cur, [k]: v })); },
    setValues: (v: VariableValues) => { valuesTouched.current = true; dirty.current = true; setValues(v); }, samples: demoValues(template, locale),
    photos, setPhotos, useSamples, setUseSamples,
    crop: (slotId: string) => crops[cropKey(slotId)] ?? { zoom: 1, x: 0, y: 0 },
    setCrop: (slotId: string, c: PhotoCrop | null) => setCrops((cur) => { const n = { ...cur }; if (c) n[cropKey(slotId)] = c; else delete n[cropKey(slotId)]; return n; }),
    logo, setLogo, selection, setSelection, guides, setGuides, options,
  };
}

export type EditorApi = ReturnType<typeof useEditor>;
