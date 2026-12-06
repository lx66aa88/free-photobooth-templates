'use client';

/**
 * 收藏：保存在浏览器本地（localStorage），不需要注册登录。
 * 所有卡片共享同一份状态（useSyncExternalStore），切换收藏时立即更新界面；其他标签页改了也会同步。
 */
import { useSyncExternalStore } from 'react';

const KEY = 'ptb:favorites';
const EMPTY: string[] = [];

function readLocal(): string[] {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}
function writeLocal(ids: string[]) {
  try {
    if (ids.length) localStorage.setItem(KEY, JSON.stringify(ids));
    else localStorage.removeItem(KEY);
  } catch {
    // 隐私模式等无法写入时忽略
  }
}

let ids: string[] | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const getSnapshot = () => (ids ??= readLocal());
const subscribe = (cb: () => void) => {
  listeners.add(cb);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      ids = readLocal();
      emit();
    }
  };
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(cb);
    window.removeEventListener('storage', onStorage);
  };
};

export function useFavorites() {
  const snap = useSyncExternalStore(subscribe, getSnapshot, () => EMPTY);
  const toggle = (id: string) => {
    const cur = getSnapshot();
    ids = cur.includes(id) ? cur.filter((x) => x !== id) : [id, ...cur];
    writeLocal(ids);
    emit();
  };
  return { isFavorite: (id: string) => snap.includes(id), toggle, ids: snap };
}
