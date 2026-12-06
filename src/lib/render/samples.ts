/**
 * 示例内容：给照片位分配示例照片、准备示例名字（卡片悬停效果图、详情页初始预览共用）。
 */
import samplePhotosJson from '../../../data/sample-photos.json';
import { withBase } from '../base-path';
import { sampleValues } from '../dictionaries';
import type { Layout, Locale, Template, VariableValues } from '../types/template';

/** 示例照片（地址加上部署子路径前缀） */
const SAMPLE_PHOTOS = Object.fromEntries(Object.entries(samplePhotosJson as Record<string, string[]>).map(([k, list]) => [k, list.map(withBase)]));

/** 照片位 id → 示例照片 URL（按位置轮换，同一模板每次结果相同） */
export function samplePhotosFor(layout: Layout, category: string): Record<string, string> {
  const pool = SAMPLE_PHOTOS[category] ?? SAMPLE_PHOTOS.wedding;
  return Object.fromEntries(layout.photoSlots.map((s, i) => [s.id, pool[i % pool.length]]));
}

/** 超长名字测试用（验证 autoFit 自动缩小字号） */
const LONG_VALUES: Record<Locale, VariableValues> = {
  zh: { groom: '欧阳浩然轩宇', bride: '司马思琪雅涵', name: '欧阳一诺依依', title: '2026 年度品牌发布暨客户答谢盛典', message: '感谢每一位远道而来见证这一刻的亲朋好友', studio: '小光照相亭 · 婚礼与活动影像工作室' },
  ko: { groom: '남궁민준호', bride: '황보서연아', name: '남궁지우하린', title: '2026 브랜드 런칭 및 고객 감사의 밤', message: '먼 길 와 주신 모든 분들께 진심으로 감사드립니다', studio: '하루 포토부스 웨딩 & 이벤트 스튜디오' },
  en: { groom: 'Maximilian Alexander', bride: 'Anastasia Valentina', name: 'Alexandra-Elizabeth', title: 'Annual Brand Launch & Client Gala 2026', message: 'Thank you all for traveling so far to celebrate with us', studio: 'Little Light Wedding & Event Photo Booth Co.' },
};

export function demoValues(template: Template, locale: Locale, long = false): VariableValues {
  return { ...sampleValues(locale, template.category), ...(long ? LONG_VALUES[locale] : {}) };
}
