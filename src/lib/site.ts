/**
 * 站点级常量：开源仓库地址等。
 * Fork 之后只需要改这里（或设置环境变量），页面里的 GitHub 链接、反馈入口会一起变。
 */
export const GITHUB_REPO = process.env.NEXT_PUBLIC_GITHUB_REPO || 'lx66aa88/free-photobooth-templates';
export const GITHUB_URL = `https://github.com/${GITHUB_REPO}`;
/** “想要新模板 / 反馈问题”直接打开 GitHub 新建 Issue 页面 */
export const ISSUES_NEW_URL = `${GITHUB_URL}/issues/new/choose`;
