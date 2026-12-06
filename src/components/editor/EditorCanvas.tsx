'use client';

/**
 * 编辑器中间的画布：用渲染核心（编辑模式）画出版式，文字 / 照片位 / Logo 可点选、拖动、缩放、旋转。
 * 松开鼠标后把新几何写回版式数据，再用同一渲染核心重画——屏幕上看到的就是导出的效果。
 */
import { Canvas } from 'fabric';
import { useEffect, useRef, useState } from 'react';
import { readBack, renderLayout, translateParts, type ElementRef, type RenderOptions } from '@/lib/render/renderer';
import { fullBleedSize } from '@/lib/sizes';
import type { Layout } from '@/lib/types/template';
import type { Selection } from './useEditor';

export type Geometry = ReturnType<typeof readBack>;

export function EditorCanvas({
  doc,
  options,
  selection,
  onSelect,
  onGeometry,
  onOverflow,
}: {
  doc: Layout;
  options: RenderOptions;
  selection: Selection | null;
  onSelect: (s: Selection | null) => void;
  onGeometry: (ref: ElementRef, g: Geometry) => void;
  onOverflow: (ids: string[]) => void;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const elRef = useRef<HTMLCanvasElement>(null);
  const canvasRef = useRef<Canvas | null>(null);
  const elementsRef = useRef<ElementRef[]>([]);
  const [scale, setScale] = useState(0);
  // 最新的 props 放进 ref，事件回调和排队的渲染都读最新值
  const latest = useRef({ doc, options, selection, onSelect, onGeometry, onOverflow, scale });
  useEffect(() => {
    latest.current = { doc, options, selection, onSelect, onGeometry, onOverflow, scale };
  });

  // 创建 Fabric 交互画布 + 事件
  useEffect(() => {
    const canvas = new Canvas(elRef.current!, { selection: false, preserveObjectStacking: true, uniformScaling: true });
    canvasRef.current = canvas;
    const refOf = (o: unknown) => elementsRef.current.find((e) => e.obj === o);
    const lastPos = new WeakMap<object, { left: number; top: number }>();

    const onSel = () => {
      const r = refOf(canvas.getActiveObject());
      latest.current.onSelect(r ? { kind: r.kind, id: r.id } : null);
    };
    canvas.on('selection:created', onSel);
    canvas.on('selection:updated', onSel);
    canvas.on('selection:cleared', () => latest.current.onSelect(null));
    canvas.on('before:transform', ({ transform }) => {
      const t = transform.target;
      lastPos.set(t, { left: t.left ?? 0, top: t.top ?? 0 });
    });
    // 拖动照片位时，照片和边框实时跟随
    canvas.on('object:moving', ({ target }) => {
      const r = refOf(target);
      const prev = lastPos.get(target);
      if (!r || r.kind !== 'photo' || !prev) return;
      translateParts(r, (target.left ?? 0) - prev.left, (target.top ?? 0) - prev.top);
      lastPos.set(target, { left: target.left ?? 0, top: target.top ?? 0 });
    });
    canvas.on('object:modified', ({ target }) => {
      const r = refOf(target);
      if (r) latest.current.onGeometry(r, readBack(r, latest.current.doc.canvas.bleed));
    });
    return () => {
      canvasRef.current = null;
      void canvas.dispose();
    };
  }, []);

  // 按容器大小计算显示缩放
  useEffect(() => {
    const wrap = wrapRef.current!;
    const ro = new ResizeObserver(() => {
      const { width: W, height: H } = fullBleedSize(latest.current.doc.canvas);
      const s = Math.min((wrap.clientWidth - 48) / W, (wrap.clientHeight - 48) / H);
      setScale(Math.max(0.05, Math.floor(s * 1000) / 1000));
    });
    ro.observe(wrap);
    return () => ro.disconnect();
  }, [doc.id]);

  // 渲染：同一时间只跑一次，期间有新的改动就在结束后再画一次最新的
  const running = useRef(false);
  const pending = useRef(false);
  const optsKey = JSON.stringify(options);
  useEffect(() => {
    if (!scale) return;
    const run = async () => {
      if (running.current) {
        pending.current = true;
        return;
      }
      running.current = true;
      try {
        do {
          pending.current = false;
          const canvas = canvasRef.current;
          if (!canvas) return;
          const { doc: d, options: o, scale: s } = latest.current;
          const result = await renderLayout(canvas, d, { ...o, editable: true, viewScale: s });
          if (canvasRef.current !== canvas) return;
          elementsRef.current = result.elements;
          // 重画后恢复选中状态
          const sel = latest.current.selection;
          const r = sel && result.elements.find((e) => e.kind === sel.kind && e.id === sel.id);
          if (r) canvas.setActiveObject(r.obj);
          canvas.requestRenderAll();
          latest.current.onOverflow(result.overflowTextIds);
        } while (pending.current);
      } finally {
        running.current = false;
      }
    };
    const timer = setTimeout(run, 40);
    return () => clearTimeout(timer);
  }, [doc, optsKey, scale]);

  // 外部（图层列表、新增文字）改变选中项时，同步到画布
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const r = selection && elementsRef.current.find((e) => e.kind === selection.kind && e.id === selection.id);
    if (r && canvas.getActiveObject() !== r.obj) canvas.setActiveObject(r.obj);
    if (!selection && canvas.getActiveObject()) canvas.discardActiveObject();
    canvas.requestRenderAll();
  }, [selection]);

  return (
    <div ref={wrapRef} className="relative flex h-full min-h-0 w-full items-center justify-center overflow-hidden bg-sunken">
      <div className="shadow-[0_10px_40px_-10px_rgba(0,0,0,0.3)]">
        <canvas ref={elRef} />
      </div>
    </div>
  );
}
