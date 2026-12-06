/**
 * 版式规格的唯一来源。
 * 详情页规格表、编辑器、导出、生成脚本、校验脚本都只读这里，保证"前后一致"。
 */
import type { CanvasSpec, SizeId } from './types/template';

export interface SizeSpec extends CanvasSpec {
  id: SizeId;
  /** 介质：print = 相纸打印；screen = 屏幕显示（欢迎屏） */
  medium: 'print' | 'screen';
  /** 成品物理尺寸（英寸），屏幕版式为 null */
  inches: { w: number; h: number } | null;
  /** 推荐照片格数范围 */
  photoCount: { min: number; max: number };
}

/** 3mm ≈ 35.4px@300dpi，取整为 36px */
const BLEED_3MM = 36;
/** 5mm ≈ 59.1px@300dpi，取整为 60px */
const SAFE_5MM = 60;

export const SIZES: Record<SizeId, SizeSpec> = {
  '2x6': {
    id: '2x6', medium: 'print', inches: { w: 2, h: 6 },
    width: 600, height: 1800, dpi: 300, bleed: BLEED_3MM, safeArea: SAFE_5MM,
    photoCount: { min: 2, max: 4 },
  },
  '4x6': {
    id: '4x6', medium: 'print', inches: { w: 4, h: 6 },
    width: 1200, height: 1800, dpi: 300, bleed: BLEED_3MM, safeArea: SAFE_5MM,
    // 6 格 / 8 格 = 两条 3 格或 4 格的 2×6 并排打印后裁开（双条版式）
    photoCount: { min: 1, max: 8 },
  },
  '6x4': {
    id: '6x4', medium: 'print', inches: { w: 6, h: 4 },
    width: 1800, height: 1200, dpi: 300, bleed: BLEED_3MM, safeArea: SAFE_5MM,
    photoCount: { min: 1, max: 4 },
  },
  '5x5': {
    id: '5x5', medium: 'print', inches: { w: 5, h: 5 },
    width: 1500, height: 1500, dpi: 300, bleed: BLEED_3MM, safeArea: SAFE_5MM,
    photoCount: { min: 1, max: 4 },
  },
  welcome: {
    id: 'welcome', medium: 'screen', inches: null,
    width: 1920, height: 1080, dpi: 72, bleed: 0, safeArea: 96,
    photoCount: { min: 0, max: 0 },
  },
};

/** 取某尺寸的默认画布规格（生成新版式时使用） */
export function canvasFor(size: SizeId): CanvasSpec {
  const { width, height, dpi, bleed, safeArea } = SIZES[size];
  return { width, height, dpi, bleed, safeArea };
}

/** 像素 → 毫米（按指定 dpi） */
export function pxToMm(px: number, dpi: number): number {
  return (px / dpi) * 25.4;
}

/** 含出血的整体画布尺寸 */
export function fullBleedSize(c: CanvasSpec): { width: number; height: number } {
  return { width: c.width + c.bleed * 2, height: c.height + c.bleed * 2 };
}
