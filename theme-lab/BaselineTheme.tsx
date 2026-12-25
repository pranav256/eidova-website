import type { CSSProperties, ReactNode } from 'react';
import catalog from '../src/catalog-themes.json';
import './baseline.css';

export default function BaselineTheme({ theme, mode, children }: { theme: string; mode: 'light' | 'dark'; children: ReactNode }) {
  const system = catalog[theme as keyof typeof catalog];
  return <div className="baseline-theme" data-design={theme} data-mode={mode} style={system.modes[mode].tokens as CSSProperties}>{children}</div>;
}
