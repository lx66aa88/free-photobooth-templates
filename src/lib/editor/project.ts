/**
 * 编辑器作品（第一阶段保存在浏览器本地；第二阶段有账号后存到服务器的 projects 表）。
 * 模板本身只读：作品 = 模板 id + 版本 + 每个版式修改后的数据 + 填写的变量。
 * 批量生成页面会读取它，直接用编辑器里改好的版式。
 */
import type { Layout, Template, VariableValues } from '../types/template';

export interface LocalProject {
  v: 1;
  templateId: string;
  templateVersion: number;
  /** 版式 id → 修改后的版式 */
  layouts: Record<string, Layout>;
  values: VariableValues;
  updatedAt: string;
}

const key = (slug: string) => `ptb:project:${slug}`;

export function loadProject(template: Template): LocalProject | null {
  try {
    const raw = localStorage.getItem(key(template.slug));
    if (!raw) return null;
    const p = JSON.parse(raw) as LocalProject;
    // 模板改版后旧作品的坐标可能不再适用，直接放弃
    if (p.v !== 1 || p.templateId !== template.id || p.templateVersion !== template.version) return null;
    return p;
  } catch {
    return null;
  }
}

export function saveProject(template: Template, layouts: Record<string, Layout>, values: VariableValues) {
  const p: LocalProject = { v: 1, templateId: template.id, templateVersion: template.version, layouts, values, updatedAt: new Date().toISOString() };
  try {
    localStorage.setItem(key(template.slug), JSON.stringify(p));
  } catch {
    // 存储已满或被禁用时忽略
  }
}

export function clearProject(slug: string) {
  try {
    localStorage.removeItem(key(slug));
  } catch {
    // 忽略
  }
}
