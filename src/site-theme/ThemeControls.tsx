'use client';

import { useId, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { defaultThemeId, shareThemeHref, type ThemeAppearance } from '../lib/theme-selection';
import { useSiteTheme } from './SiteThemeProvider';
import { ThemeNavigationLink } from './ThemeNavigation';
import type { SiteTheme } from './types';

// Server HTML can be visible before React can handle a theme action.
const subscribe = () => () => {};
const useHydrated = () => useSyncExternalStore(subscribe, () => true, () => false);

export function ApplyThemeButton({ theme, children = 'Apply to website', className = '' }: { theme: SiteTheme | string; children?: ReactNode; className?: string }) {
  const { theme: current, readiness, applyTheme, pending } = useSiteTheme();
  const hydrated = useHydrated();
  const id = typeof theme === 'string' ? theme : theme.id;
  const selected = current.id === id;
  const applying = pending === id;
  return <Button type="button" variant="outline" className={`site-theme-button ${className}`} aria-pressed={selected} aria-busy={applying} aria-disabled={applying} disabled={!hydrated} onClick={() => { if (!applying) void applyTheme(theme); }}>
    {applying ? 'Applying design…' : selected ? readiness === 'ready' ? 'Applied to website' : 'Retry website design' : children}
  </Button>;
}

export function ThemeControls({ className = '' }: { className?: string }) {
  const { theme, appearance, pending, error, resetTheme, setAppearance } = useSiteTheme();
  const hydrated = useHydrated();
  const [shareResult, setShareResult] = useState<{ href: string; copied: boolean } | null>(null);
  const labelId = useId();
  const shareInput = useRef<HTMLInputElement>(null);
  const shareRequest = useRef(0);

  function currentLink() {
    return shareThemeHref(window.location.href, { themeId: theme.id === defaultThemeId ? null : theme.id, appearance });
  }

  const result = shareResult && shareResult.href === currentLink() ? shareResult : null;
  const feedback = result?.copied ? 'Link copied. It opens this page with the same design and appearance.' : result ? 'Select and copy this link.' : '';

  async function share(trigger: HTMLButtonElement) {
    const request = ++shareRequest.current;
    const href = currentLink();
    try {
      await navigator.clipboard.writeText(href);
      if (request === shareRequest.current) setShareResult({ href, copied: true });
    } catch {
      if (request !== shareRequest.current) return;
      setShareResult({ href, copied: false });
      requestAnimationFrame(() => {
        if (request !== shareRequest.current || !document.hasFocus() || document.activeElement !== trigger) return;
        shareInput.current?.focus();
        shareInput.current?.select();
      });
    }
  }

  function reset() {
    if (pending === defaultThemeId) return;
    shareRequest.current++;
    setShareResult(null);
    void resetTheme();
  }

  const controls = <aside className={`site-theme-controls ${className}`} aria-label="Website design">
    <p className="site-theme-current">Website design <strong>{theme.title}</strong></p>
    <div className="site-theme-control-actions">
      <div className="site-theme-appearance"><label htmlFor={labelId}>Appearance</label>
        <select id={labelId} disabled={!hydrated} value={appearance} onChange={event => setAppearance(event.target.value as ThemeAppearance)}>
          <option value="system">System</option><option value="light">Light</option><option value="dark">Dark</option>
        </select>
      </div>
      <Button type="button" variant="outline" className="site-theme-button" disabled={!hydrated} onClick={event => { void share(event.currentTarget); }}>Copy design link</Button>
      <Button type="button" variant="outline" className="site-theme-button" disabled={!hydrated} aria-disabled={pending === defaultThemeId} aria-busy={pending === defaultThemeId} onClick={reset}>Reset website design</Button>
      <ThemeNavigationLink className="site-theme-catalog-link" href="/themes" searchParams={{ theme: theme.id, mode: appearance }}>Browse all themes</ThemeNavigationLink>
    </div>
    <p className="site-theme-status" role="status" aria-atomic="true">{pending ? 'Loading the selected design. Your current page remains available.' : feedback}</p>
    {error && <p className="site-theme-error" role="alert">{error}</p>}
    {result && !result.copied && <label className="site-theme-share">Design link<Input ref={shareInput} readOnly value={result.href} onFocus={event => event.currentTarget.select()} /></label>}
  </aside>;
  if (theme.id !== defaultThemeId || error || pending) return controls;
  return <details className="design-menu" name="site-menu">
    <summary aria-label="Website design settings" title="Website design settings">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
        <circle cx="12" cy="12" r="9" /><path d="M12 3a9 9 0 0 1 0 18Z" fill="currentColor" />
      </svg>
    </summary>
    {controls}
  </details>;
}

