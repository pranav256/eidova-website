'use client';

import type { AnchorHTMLAttributes } from 'react';
import { Input } from '../components/ui/input';
import { defaultThemeId, themeNavigationHref, type ThemeNavigationParams } from '../lib/theme-selection';
import { useSiteTheme } from './SiteThemeProvider';

function useNavigationParams(searchParams: ThemeNavigationParams = {}): ThemeNavigationParams {
  const { theme, appearance, selectionExplicit } = useSiteTheme();
  return {
    theme: selectionExplicit || searchParams.theme !== undefined || theme.id !== defaultThemeId ? theme.id : undefined,
    mode: selectionExplicit || searchParams.mode !== undefined || appearance !== 'system' ? appearance : undefined,
  };
}

export function ThemeNavigationLink({ href, searchParams, ...props }: Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> & {
  href: string;
  searchParams?: ThemeNavigationParams;
}) {
  return <a {...props} href={themeNavigationHref(href, useNavigationParams(searchParams))} />;
}

export function ThemeNavigationFields({ searchParams }: { searchParams?: ThemeNavigationParams }) {
  const params = useNavigationParams(searchParams);
  return <>{['theme', 'mode'].map(name => params[name] !== undefined && <Input key={name} type="hidden" name={name} value={params[name]} />)}</>;
}
