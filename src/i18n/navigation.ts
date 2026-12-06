/** 带语言前缀的导航工具（Link、redirect、usePathname、useRouter） */
import { createNavigation } from 'next-intl/navigation';
import { routing } from './routing';

export const { Link, redirect, usePathname, useRouter, getPathname } = createNavigation(routing);
