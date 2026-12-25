'use client';

import { useEffect } from 'react';
import { defaultThemeId } from '../lib/theme-selection';
import { useSiteTheme } from '../site-theme';

function productPage(pathname: string) {
  return ['/', '/docs', '/resources', '/playground', '/setup', '/themes'].includes(pathname) || pathname.startsWith('/themes/');
}

export function NavigationPersistence() {
  const { theme, appearance } = useSiteTheme();
  useEffect(() => {
    const selection = { version: 1 as const, themeId: theme.id === 'eidova-default' ? null : theme.id, appearance };
    const navigate = (event: MouseEvent) => {
      if (event.type === 'auxclick' && event.button !== 1) return;
      if (event.defaultPrevented || !(event.target instanceof Element)) return;
      const anchor = event.target.closest<HTMLAnchorElement>('.site-theme-frame a[href]');
      if (!anchor || anchor.hasAttribute('download') || anchor.getAttribute('href')?.startsWith('#')) return;
      const original = anchor.getAttribute('href')!;
      const url = new URL(original, window.location.href);
      if (url.origin !== window.location.origin || !productPage(url.pathname)) return;
      let changed = false;
      if (!url.searchParams.has('theme')) { url.searchParams.set('theme', selection.themeId ?? defaultThemeId); changed = true; }
      if (!url.searchParams.has('mode')) { url.searchParams.set('mode', selection.appearance); changed = true; }
      if (!changed) return;
      anchor.setAttribute('href', url.pathname + url.search + url.hash);
      window.setTimeout(() => anchor.setAttribute('href', original), 0);
    };
    const submit = (event: SubmitEvent) => {
      const form = event.target;
      if (!(form instanceof HTMLFormElement) || form.method.toLowerCase() !== 'get') return;
      const url = new URL(form.action, window.location.href);
      if (url.origin !== window.location.origin || !productPage(url.pathname)) return;
      for (const [name, value] of [['theme', theme.id], ['mode', appearance]]) {
        let input = form.querySelector<HTMLInputElement>(`input[type="hidden"][name="${name}"]`);
        if (!input) { input = document.createElement('input'); input.type = 'hidden'; input.name = name; form.append(input); }
        input.value = url.searchParams.get(name) ?? value;
      }
    };
    const menuSelector = 'details[name="site-menu"][open]';
    const closeOutside = (event: Event) => {
      const menu = document.querySelector<HTMLDetailsElement>(menuSelector);
      if (menu && event.target instanceof Element && !menu.contains(event.target)) menu.open = false;
    };
    const dismissMenu = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.key !== 'Escape' || !(event.target instanceof Element)) return;
      const menu = event.target.closest<HTMLDetailsElement>(menuSelector);
      if (!menu) return;
      menu.open = false;
      menu.querySelector('summary')?.focus();
      event.preventDefault();
    };
    const mobile = window.matchMedia('(max-width: 48rem)');
    let lastNavigationFocus: Element | null = null;
    const forgetNavigationFocus = (event?: Event) => {
      lastNavigationFocus = null;
      if (event?.type === 'pointerdown') closeOutside(event);
    };
    const rememberNavigationFocus = (event: FocusEvent) => {
      closeOutside(event);
      const target = event.target;
      lastNavigationFocus = target instanceof Element && (target.closest('.desktop-navigation') || target.closest('.site-header details.mobile-menu')) ? target : null;
    };
    const navigationBlurred = (event: FocusEvent) => {
      // A breakpoint can hide and blur the link before matchMedia dispatches change.
      if (event.target !== lastNavigationFocus || event.relatedTarget || lastNavigationFocus?.getClientRects().length) forgetNavigationFocus();
    };
    const restoreNavigationFocus = () => {
      const current = document.activeElement;
      const focused = current === document.body && document.hasFocus() && lastNavigationFocus?.isConnected && !lastNavigationFocus.getClientRects().length ? lastNavigationFocus : current;
      forgetNavigationFocus();
      if (!(focused instanceof Element)) return;
      const header = focused.closest('.site-header');
      if (!header) return;
      const menu = header.querySelector<HTMLDetailsElement>('details.mobile-menu');
      if (!menu) return;
      if (mobile.matches && focused.closest('.desktop-navigation')) {
        menu.querySelector<HTMLElement>('summary')?.focus();
      } else if (!mobile.matches && menu.contains(focused)) {
        menu.open = false;
        const links = [...header.querySelectorAll<HTMLAnchorElement>('.desktop-navigation a')];
        const destination = focused.closest('a')?.getAttribute('href');
        (links.find(link => destination && link.getAttribute('href') === destination)
          ?? header.querySelector<HTMLAnchorElement>('.desktop-navigation a[aria-current="page"]')
          ?? links[0])?.focus();
      }
    };
    document.addEventListener('click', navigate, true);
    document.addEventListener('auxclick', navigate, true);
    document.addEventListener('submit', submit, true);
    document.addEventListener('keydown', dismissMenu);
    document.addEventListener('focusin', rememberNavigationFocus);
    document.addEventListener('focusout', navigationBlurred);
    document.addEventListener('pointerdown', forgetNavigationFocus, true);
    window.addEventListener('blur', forgetNavigationFocus);
    mobile.addEventListener('change', restoreNavigationFocus);
    return () => { document.removeEventListener('click', navigate, true); document.removeEventListener('auxclick', navigate, true); document.removeEventListener('submit', submit, true); document.removeEventListener('keydown', dismissMenu); document.removeEventListener('focusin', rememberNavigationFocus); document.removeEventListener('focusout', navigationBlurred); document.removeEventListener('pointerdown', forgetNavigationFocus, true); window.removeEventListener('blur', forgetNavigationFocus); mobile.removeEventListener('change', restoreNavigationFocus); };
  }, [theme.id, appearance]);
  return null;
}
