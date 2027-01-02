import brand from '../brand.json';
import type { ReactNode } from 'react';

export type SiteThemeLayout = 'atlas' | 'editorial' | 'studio';

export type SiteTheme = {
  id: string;
  title: string;
  revision: string;
  layout: SiteThemeLayout;
  css?: string;
  fonts?: string[];
  status?: 'original' | 'pending';
};

export type SiteThemeSlots = {
  header: ReactNode;
  hero?: ReactNode;
  primary: ReactNode;
  secondary?: ReactNode;
  footer: ReactNode;
};

export const defaultSiteTheme: SiteTheme = {
  id: 'artulo-default',
  title: `${brand.name} Atlas`,
  revision: '1',
  layout: 'atlas',
  status: 'original',
};
