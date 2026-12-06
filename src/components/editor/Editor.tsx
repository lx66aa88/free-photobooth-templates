'use client';

/**
 * 编辑器（Canva 式布局）：
 *   顶部：返回 / 模板名 / 撤销重做 / 尺寸切换 / 导出
 *   左侧：图标栏（模板、一键换名、文字、照片、Logo、批量）+ 对应面板
 *   中间：可交互画布；画布上方是随选中元素变化的上下文工具栏
 * 快捷键：⌘/Ctrl+Z 撤销，⇧+⌘/Ctrl+Z 重做，Delete 删除选中的文字或 Logo，方向键微调位置，Esc 取消选中。
 */
import { useLocale, useTranslations } from 'next-intl';
import { useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link } from '@/i18n/navigation';
import { FONT_PRESETS } from '@/lib/editor/fontPresets';
import { templateVariables, variablesInText } from '@/lib/render/variables';
import type { Locale, Template } from '@/lib/types/template';
import { RenameForm } from '../detail/RenameForm';
import { ContextToolbar } from './ContextToolbar';
import { EditorCanvas } from './EditorCanvas';
import { ExportMenu } from './ExportMenu';
import { useEditor, type EditorApi } from './useEditor';

type Panel = 'template' | 'rename' | 'text' | 'photos' | 'logo' | 'batch';

const ICONS: Record<Panel, ReactNode> = {
  template: <path d="M5 3h10v14H5zM8 6h4M8 9h4" />,
  rename: <path d="M4 15.5 13.5 6l2 2L6 17.5H4zM12 7.5l2 2" />,
  text: <path d="M4 5V3.5h12V5M10 3.5v13M7.5 16.5h5" />,
  photos: <path d="M3 5h14v11H3zM3 13l4-4 4 4 2-2 4 4M13 8.5h.01" />,
  logo: <path d="M10 3 17 7v6l-7 4-7-4V7zM10 7v6M7 8.5l3 1.5 3-1.5" />,
  batch: <path d="M4 6h9v10H4zM7 3h9v10" />,
};

/** 文字内容编辑：失去焦点时才写入历史，避免每个字都占一步撤销 */
function TextDraft({ value, onCommit, label }: { value: string; onCommit: (v: string) => void; label: string }) {
  const [draft, setDraft] = useState(value);
  const [synced, setSynced] = useState(value);
  if (value !== synced) {
    setSynced(value);
    setDraft(value);
  }
  return (
    <textarea
      aria-label={label}
      rows={2}
      value={draft}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={() => draft !== value && draft.trim() && onCommit(draft)}
      className="w-full resize-none rounded-lg border border-border bg-surface px-2.5 py-2 text-sm outline-none focus:border-brand"
    />
  );
}

function Panels({ panel, ed, onPickPhoto, overflow }: { panel: Panel; ed: EditorApi; onPickPhoto: (slotId?: string) => void; overflow: string[] }) {
  const t = useTranslations('editor');
  const ts = useTranslations('sizes');
  const [newText, setNewText] = useState('');
  const h = (title: string) => <h2 className="mb-3 font-semibold">{title}</h2>;

  switch (panel) {
    case 'template':
      return (
        <div className="space-y-4">
          {h(t('panel_template'))}
          <div className="grid grid-cols-2 gap-2">
            {ed.template.layouts.map((l) => (
              <button key={l.id} type="button" onClick={() => ed.setLayoutId(l.id)} className={`rounded-xl border p-2 text-left text-sm ${l.id === ed.layoutId ? 'border-foreground' : 'border-border hover:border-foreground/40'}`}>
                {/* eslint-disable-next-line @next/next/no-img-element -- 静态缩略图 */}
                <img src={l.assets.thumbnail} alt="" className="mx-auto h-28 w-auto" />
                <span className="mt-1 block text-center">{ts(l.size)}</span>
              </button>
            ))}
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={ed.guides} onChange={(e) => ed.setGuides(e.target.checked)} className="accent-[var(--brand)]" />
            {t('guides')}
          </label>
          {ed.restored && <p className="rounded-xl bg-sunken p-3 text-xs text-foreground/80">{t('restored')}</p>}
          <p className="text-xs text-muted">{t('autosave')}</p>
          <button type="button" onClick={ed.resetToTemplate} className="text-sm text-rose-700 hover:underline">
            {t('resetTemplate')}
          </button>
          <Link href={`/templates/${ed.template.slug}`} className="block text-sm text-brand-strong hover:underline">
            ← {t('backToDetail')}
          </Link>
        </div>
      );
    case 'rename': {
      const tooLong = [...new Set(ed.doc.texts.filter((x) => overflow.includes(x.id)).flatMap((x) => variablesInText(x.text)))];
      return (
        <RenameForm
          keys={templateVariables(ed.template).filter((k) => k !== 'logo' || ed.doc.logos.length > 0)}
          values={ed.values}
          onChange={ed.setValue}
          onReset={() => ed.setValues(ed.samples)}
          onClear={() => ed.setValues({})}
          logoName={ed.logo?.name ?? null}
          onLogo={(f) => ed.setLogo(f ? { url: URL.createObjectURL(f), name: f.name } : null)}
          tooLong={tooLong}
        />
      );
    }
    case 'text':
      return (
        <div className="space-y-4">
          {h(t('panel_text'))}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newText.trim()) return;
              ed.addText(newText.trim(), { family: FONT_PRESETS[0].family, fallbacks: FONT_PRESETS[0].fallbacks, weight: 600 });
              setNewText('');
            }}
            className="flex gap-2"
          >
            <input value={newText} onChange={(e) => setNewText(e.target.value)} placeholder={t('newTextPlaceholder')} className="h-10 min-w-0 flex-1 rounded-lg border border-border bg-surface px-3 text-sm outline-none focus:border-brand" />
            <button type="submit" className="h-10 shrink-0 rounded-lg bg-foreground px-3 text-sm text-background">
              {t('addText')}
            </button>
          </form>
          <p className="text-xs text-muted">{t('variablesHint')}</p>
          <ul className="space-y-2">
            {ed.doc.texts.map((x) => (
              <li key={x.id} className={`rounded-xl border p-2.5 ${ed.selection?.id === x.id ? 'border-brand bg-brand-tint' : 'border-border'}`}>
                <button type="button" onClick={() => ed.setSelection({ kind: 'text', id: x.id })} className="mb-1.5 flex w-full items-center justify-between text-xs text-muted">
                  <span>{t(`role_${x.role}`)}</span>
                  <span>{Math.round(x.size)} px</span>
                </button>
                <TextDraft value={x.text} label={t(`role_${x.role}`)} onCommit={(v) => ed.updateText(x.id, { text: v })} />
              </li>
            ))}
          </ul>
        </div>
      );
    case 'photos':
      return (
        <div className="space-y-4">
          {h(t('panel_photos'))}
          <button type="button" onClick={() => onPickPhoto()} className="h-11 w-full rounded-xl border border-dashed border-foreground/30 text-sm hover:border-brand">
            {t('uploadMany')}
          </button>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={ed.useSamples} onChange={(e) => ed.setUseSamples(e.target.checked)} className="accent-[var(--brand)]" />
            {t('useSamples')}
          </label>
          <ul className="space-y-2">
            {ed.doc.photoSlots.map((s, i) => (
              <li key={s.id} className={`flex items-center gap-3 rounded-xl border p-2 ${ed.selection?.id === s.id ? 'border-brand' : 'border-border'}`}>
                <button type="button" onClick={() => ed.setSelection({ kind: 'photo', id: s.id })} className="flex flex-1 items-center gap-3 text-left text-sm">
                  <span className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-black/5 text-xs text-muted">
                    {ed.photos[s.id] ? (
                      // eslint-disable-next-line @next/next/no-img-element -- 用户上传的本地图片
                      <img src={ed.photos[s.id].url} alt="" className="size-full object-cover" />
                    ) : (
                      i + 1
                    )}
                  </span>
                  <span className="min-w-0">
                    <span className="block">{t('slotN', { n: i + 1 })}</span>
                    <span className="block truncate text-xs text-muted">{ed.photos[s.id]?.name ?? t('slotEmpty')}</span>
                  </span>
                </button>
                <button type="button" onClick={() => onPickPhoto(s.id)} className="shrink-0 rounded-lg px-2 py-1 text-sm text-brand-strong hover:bg-black/5">
                  {ed.photos[s.id] ? t('replacePhoto') : t('uploadPhoto')}
                </button>
              </li>
            ))}
          </ul>
          <p className="text-xs text-muted">{t('photosHint')}</p>
        </div>
      );
    case 'logo':
      return (
        <div className="space-y-4">
          {h(t('panel_logo'))}
          <label className="flex h-11 cursor-pointer items-center justify-center rounded-xl border border-dashed border-foreground/30 text-sm hover:border-brand">
            <input type="file" accept="image/png,image/svg+xml,image/jpeg,image/webp" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; if (f) ed.setLogo({ url: URL.createObjectURL(f), name: f.name }); }} />
            {ed.logo ? t('replaceLogo') : t('uploadLogo')}
          </label>
          {ed.logo && (
            <p className="flex items-center justify-between text-sm">
              <span className="truncate text-muted">{ed.logo.name}</span>
              <button type="button" onClick={() => ed.setLogo(null)} className="text-muted hover:text-foreground">
                {t('removeLogo')}
              </button>
            </p>
          )}
          {ed.doc.logos.length === 0 ? (
            <button
              type="button"
              onClick={() => {
                const id = `logo-${Date.now().toString(36)}`;
                ed.commit((d) => {
                  const { width: w, height: hh, safeArea: s } = d.canvas;
                  const lw = Math.min(260, w - 2 * s);
                  d.logos.push({ id, x: (w - lw) / 2, y: hh - s - 140, w: lw, h: 120, rotation: 0, fit: 'contain' });
                });
                ed.setSelection({ kind: 'logo', id });
              }}
              className="h-10 w-full rounded-xl bg-foreground text-sm text-background"
            >
              {t('addLogoSlot')}
            </button>
          ) : (
            <p className="text-xs text-muted">{t('logoSlotHint')}</p>
          )}
          <p className="text-xs text-muted">{t('logoHint')}</p>
        </div>
      );
    case 'batch':
      return (
        <div className="space-y-4">
          {h(t('panel_batch'))}
          <p className="text-sm text-muted">{t('batchDesc')}</p>
          <Link href={`/batch?t=${ed.template.slug}`} className="btn btn-primary btn-sm btn-block">
            {t('openBatch')}
          </Link>
          <p className="text-xs text-muted">{t('batchUsesEdits')}</p>
        </div>
      );
  }
}

export function Editor({ template }: { template: Template }) {
  const t = useTranslations('editor');
  const locale = useLocale() as Locale;
  const params = useSearchParams();
  const ed = useEditor(template, locale, params.get('size'));
  const [panel, setPanel] = useState<Panel>('rename');
  // 手机上的面板抽屉（电脑上面板常驻，不受影响）
  const [sheetOpen, setSheetOpen] = useState(false);
  const [overflow, setOverflow] = useState<string[]>([]);
  const fileRef = useRef<HTMLInputElement>(null);
  const pickTarget = useRef<string | undefined>(undefined);
  const edRef = useRef(ed);
  useEffect(() => {
    edRef.current = ed;
  });

  // 切换尺寸后把 size 写回地址栏（替换当前记录，不新增历史），刷新或分享链接时保持当前尺寸
  const curSize = ed.doc.size;
  useEffect(() => {
    const url = new URL(window.location.href);
    if (url.searchParams.get('size') === curSize) return;
    url.searchParams.set('size', curSize);
    window.history.replaceState(window.history.state, '', url);
  }, [curSize]);

  // 快捷键
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (el.closest('input, textarea, select, [contenteditable=true]')) return;
      const cur = edRef.current;
      const mod = e.metaKey || e.ctrlKey;
      if (mod && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) cur.redo();
        else cur.undo();
      } else if (mod && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        cur.redo();
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        if (cur.selection && cur.selection.kind !== 'photo') {
          e.preventDefault();
          cur.removeSelected();
        }
      } else if (e.key === 'Escape') {
        cur.setSelection(null);
      } else if (e.key.startsWith('Arrow') && cur.selection) {
        e.preventDefault();
        const step = e.shiftKey ? 20 : 2;
        const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0;
        const dy = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0;
        const sel = cur.selection;
        cur.commit((d) => {
          const list = sel.kind === 'text' ? d.texts : sel.kind === 'photo' ? d.photoSlots : d.logos;
          const el2 = list.find((x) => x.id === sel.id);
          if (el2) {
            el2.x += dx;
            el2.y += dy;
          }
        });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // 选择照片：指定照片位则替换该位；不指定则按顺序填满空位
  const pickPhoto = (slotId?: string) => {
    pickTarget.current = slotId;
    if (fileRef.current) {
      fileRef.current.multiple = !slotId;
      fileRef.current.click();
    }
  };
  const onFiles = (files: FileList | null) => {
    if (!files?.length) return;
    const list = [...files];
    ed.setPhotos((cur) => {
      const next = { ...cur };
      const targets = pickTarget.current ? [pickTarget.current] : [...ed.doc.photoSlots.filter((s) => !cur[s.id]), ...ed.doc.photoSlots.filter((s) => cur[s.id])].map((s) => s.id);
      list.slice(0, targets.length).forEach((f, i) => {
        if (next[targets[i]]) URL.revokeObjectURL(next[targets[i]].url);
        next[targets[i]] = { url: URL.createObjectURL(f), name: f.name };
      });
      return next;
    });
    if (fileRef.current) fileRef.current.value = '';
  };

  const iconBtn = 'flex size-9 items-center justify-center rounded-lg hover:bg-black/5 disabled:opacity-30 disabled:hover:bg-transparent';

  return (
    <div data-app-fullscreen className="flex h-[calc(100dvh-4rem)] min-h-[520px] flex-col">
      {/* 顶部栏 */}
      <div className="flex h-14 shrink-0 items-center gap-3 border-b border-border bg-surface px-3">
        <Link href={`/templates/${template.slug}`} aria-label={t('backToDetail')} className={iconBtn}>
          <svg aria-hidden viewBox="0 0 20 20" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
            <path d="M12 4 6 10l6 6" />
          </svg>
        </Link>
        <h1 className="hidden min-w-0 truncate text-sm font-medium sm:block">{template.name[locale]}</h1>
        <div className="ml-auto flex items-center gap-0.5 sm:gap-1">
          <button type="button" onClick={ed.undo} disabled={!ed.canUndo} aria-label={t('undo')} title={`${t('undo')} (⌘Z)`} className={iconBtn}>
            <svg aria-hidden viewBox="0 0 20 20" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
              <path d="M7 5 3.5 8.5 7 12M4 8.5h8a4.5 4.5 0 0 1 0 9H9" />
            </svg>
          </button>
          <button type="button" onClick={ed.redo} disabled={!ed.canRedo} aria-label={t('redo')} title={`${t('redo')} (⇧⌘Z)`} className={iconBtn}>
            <svg aria-hidden viewBox="0 0 20 20" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
              <path d="M13 5l3.5 3.5L13 12M16 8.5H8a4.5 4.5 0 0 0 0 9h3" />
            </svg>
          </button>
          <div role="tablist" aria-label={t('size')} className="mx-1 flex shrink-0 rounded-full border border-border p-0.5 sm:mx-2">
            {template.layouts.map((l) => (
              <button key={l.id} type="button" role="tab" aria-selected={l.id === ed.layoutId} onClick={() => ed.setLayoutId(l.id)} className={`rounded-full px-3 py-1 text-sm ${l.id === ed.layoutId ? 'bg-foreground text-background' : 'text-muted hover:text-foreground'}`}>
                {l.size.replace('x', '×')}
              </button>
            ))}
          </div>
          <ExportMenu doc={ed.doc} options={ed.options} slug={template.slug} />
        </div>
      </div>

      <div className="relative flex min-h-0 flex-1 flex-col lg:flex-row">
        {/* 图标栏：电脑上在左侧，手机上变成底部标签栏 */}
        <nav aria-label={t('tools')} className="order-last flex h-16 shrink-0 justify-around border-t border-border bg-surface px-1 lg:order-first lg:h-auto lg:w-20 lg:flex-col lg:justify-start lg:gap-1 lg:border-r lg:border-t-0 lg:p-2">
          {(Object.keys(ICONS) as Panel[]).map((p) => (
            <button
              key={p}
              type="button"
              aria-pressed={panel === p}
              onClick={() => {
                // 手机上：点同一个标签收起面板，点其他标签切换并展开
                setSheetOpen((open) => (p === panel ? !open : true));
                setPanel(p);
              }}
              className={`flex min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-xl px-1 py-1.5 text-[11px] lg:flex-none lg:py-2 ${panel === p ? 'bg-[#f4ede3] text-brand-strong' : 'text-muted hover:bg-black/5 hover:text-foreground'}`}
            >
              <svg aria-hidden viewBox="0 0 20 20" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                {ICONS[p]}
              </svg>
              {t(`rail_${p}`)}
            </button>
          ))}
        </nav>
        {/* 面板：电脑上固定在左侧；手机上是从底部弹出的抽屉 */}
        <aside
          className={`${sheetOpen ? 'absolute inset-x-0 bottom-16 z-30 max-h-[62%] rounded-t-3xl border-t border-border shadow-[0_-12px_32px_-12px_rgba(0,0,0,0.25)]' : 'hidden'} overflow-y-auto bg-background p-4 lg:static lg:block lg:max-h-none lg:w-80 lg:shrink-0 lg:rounded-none lg:border-r lg:border-t-0 lg:shadow-none`}
        >
          <button type="button" onClick={() => setSheetOpen(false)} aria-label={t('closePanel')} className="mx-auto -mt-1 mb-3 block h-1.5 w-12 rounded-full bg-black/15 lg:hidden" />
          <Panels panel={panel} ed={ed} onPickPhoto={pickPhoto} overflow={overflow} />
        </aside>
        {/* 画布区 */}
        <section aria-label={t('canvas')} className="flex min-h-0 min-w-0 flex-1 flex-col">
          <div className="flex min-h-12 shrink-0 items-center overflow-x-auto border-b border-border bg-surface py-2 lg:min-h-14">
            <ContextToolbar ed={ed} onPickPhoto={pickPhoto} />
          </div>
          <div className="min-h-0 flex-1">
            <EditorCanvas
              doc={ed.doc}
              options={ed.options}
              selection={ed.selection}
              onSelect={ed.setSelection}
              onOverflow={setOverflow}
              onGeometry={(ref, g) =>
                ed.commit((d) => {
                  const round = (v: number) => Math.round(v * 10) / 10;
                  if (ref.kind === 'text') {
                    const x = d.texts.find((e) => e.id === ref.id);
                    if (!x) return;
                    const h = x.h * g.scaleFactor;
                    Object.assign(x, { w: round(g.w), h: round(h), x: round(g.x - g.w / 2), y: round(g.y - h / 2), rotation: g.rotation, size: round(x.size * g.scaleFactor), minSize: round(x.minSize * g.scaleFactor) });
                  } else if (ref.kind === 'photo') {
                    const x = d.photoSlots.find((e) => e.id === ref.id);
                    if (x) Object.assign(x, { w: round(g.w), h: round(g.h), x: round(g.x - g.w / 2), y: round(g.y - g.h / 2), rotation: g.rotation });
                  } else {
                    const x = d.logos.find((e) => e.id === ref.id);
                    if (!x) return;
                    const w = x.w * g.scaleFactor;
                    const h = x.h * g.scaleFactor;
                    Object.assign(x, { w: round(w), h: round(h), x: round(g.x - w / 2), y: round(g.y - h / 2), rotation: g.rotation });
                  }
                })
              }
            />
          </div>
          {overflow.length > 0 && <p className="shrink-0 border-t border-amber-200 bg-amber-50 px-4 py-2 text-xs text-amber-800">{t('overflowBar')}</p>}
        </section>
      </div>
      <input ref={fileRef} type="file" accept="image/*" className="sr-only" onChange={(e) => onFiles(e.target.files)} />
    </div>
  );
}
