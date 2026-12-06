'use client';

/**
 * 公共弹窗：基于原生 <dialog>（自带焦点限制、Esc 关闭、置顶层），全站弹窗都用它，不再各自实现。
 * - variant：center 居中弹窗 / sheet 底部抽屉（手机筛选）/ drawer 左侧抽屉（手机菜单）/ full 全屏（看大图）
 * - 打开时锁住页面滚动（globals.css 里的 html:has(dialog[open])），点遮罩关闭
 * - 页面被 Next 隐藏（离开该页）时自动关闭，返回时不会看到残留的弹窗
 */
import { useEffect, useLayoutEffect, useRef, type ReactNode } from 'react';

type Variant = 'center' | 'sheet' | 'drawer' | 'full';

const PANEL: Record<Variant, string> = {
  center: 'm-auto w-[min(56rem,calc(100vw-2rem))] max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-[var(--radius-xl)] bg-surface shadow-[var(--shadow-lg)]',
  sheet: 'fixed inset-x-0 bottom-0 flex max-h-[88dvh] flex-col rounded-t-[var(--radius-xl)] bg-background shadow-[var(--shadow-lg)]',
  drawer: 'fixed inset-y-0 left-0 flex w-[min(22rem,88vw)] flex-col overflow-y-auto bg-surface p-4 shadow-[var(--shadow-lg)]',
  full: 'fixed inset-0 flex flex-col bg-foreground/95',
};

export function Dialog({
  open,
  onClose,
  label,
  variant = 'center',
  children,
  onKeyDown,
}: {
  open: boolean;
  onClose: () => void;
  /** 读屏软件朗读的弹窗名称 */
  label: string;
  variant?: Variant;
  children: ReactNode;
  onKeyDown?: (e: React.KeyboardEvent<HTMLDialogElement>) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  // 页面被隐藏（导航到别的页面）时关闭弹窗。
  // 开发模式下 React 会“卸载再挂载”一次来检查副作用，所以关闭放到下一轮，若马上又挂载就取消。
  const pendingClose = useRef(0);
  useLayoutEffect(() => {
    window.clearTimeout(pendingClose.current);
    return () => {
      pendingClose.current = window.setTimeout(() => close.current(), 0);
    };
  }, []);

  return (
    <dialog
      ref={ref}
      aria-label={label}
      data-variant={variant}
      className="ui-dialog"
      onClose={() => close.current()}
      onKeyDown={onKeyDown}
      // 点到遮罩（dialog 自身，而不是内容面板）时关闭
      onClick={(e) => e.target === e.currentTarget && close.current()}
    >
      {open && <div className={`ui-dialog-panel ${PANEL[variant]}`}>{children}</div>}
    </dialog>
  );
}

/** 弹窗右上角的关闭按钮 */
export function CloseButton({ label, onClick, className = '' }: { label: string; onClick: () => void; className?: string }) {
  return (
    <button type="button" onClick={onClick} aria-label={label} className={`btn btn-ghost btn-icon shrink-0 ${className}`}>
      <svg aria-hidden viewBox="0 0 20 20" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
        <path d="m5 5 10 10M15 5 5 15" />
      </svg>
    </button>
  );
}
