'use client';

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { defaultAppearance, defaultThemeId, parseThemeSelection, readSavedThemeSelection, saveThemeSelection, themeSelectionHref, themeSelectionKey, type ThemeAppearance } from '../lib/theme-selection';
import { commitThemeAssets, parseSiteTheme, resolveSiteTheme, stageThemeAssets, type StagedThemeAssets } from './assets';
import { defaultSiteTheme, type SiteTheme } from './types';
import './site-theme.css';

type ApplyOptions = { history?: 'push' | 'replace' | 'none'; persist?: boolean };
type MotionPreference = 'system' | 'reduce';
type ThemeContext = {
  theme: SiteTheme;
  appearance: ThemeAppearance;
  motion: MotionPreference;
  readiness: 'loading' | 'ready' | 'error';
  pending: string | null;
  selectionExplicit: boolean;
  error: string | null;
  applyTheme: (theme: SiteTheme | string, options?: ApplyOptions) => Promise<boolean>;
  resetTheme: () => Promise<boolean>;
  setAppearance: (appearance: ThemeAppearance) => void;
  setMotion: (motion: MotionPreference) => void;
};

const SiteThemeContext = createContext<ThemeContext | null>(null);
const motionPreferenceKey = 'eidova.motion.v1';
const preferenceSaveFeedback = 'Your design is applied. This browser could not remember your choice. Use “Copy design link” to keep it.';

export function SiteThemeProvider({ initialTheme = defaultSiteTheme, initialAppearance = defaultAppearance, children }: {
  initialTheme?: SiteTheme;
  initialAppearance?: ThemeAppearance;
  children: ReactNode;
}) {
  const [theme, setTheme] = useState(initialTheme);
  const [fontPreloads, setFontPreloads] = useState(initialTheme.fonts ?? []);
  const [appearance, updateAppearance] = useState(initialAppearance);
  const [motion, updateMotion] = useState<MotionPreference>('system');
  const [motionSaveFailed, setMotionSaveFailed] = useState(false);
  const [selectionExplicit, setSelectionExplicit] = useState(false);
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [readiness, setReadiness] = useState<'loading' | 'ready' | 'error'>(initialTheme.css ? 'loading' : 'ready');
  const [assetGeneration, setAssetGeneration] = useState(0);
  const [appearanceFailed, setAppearanceFailed] = useState(false);
  const [invalidLink, setInvalidLink] = useState(false);
  const currentGeneration = useRef(0);
  const request = useRef<AbortController | null>(null);
  const active = useRef({ theme: initialTheme, appearance: initialAppearance });
  const staged = useRef<{ generation: number; assets: StagedThemeAssets } | null>(null);

  function commitSelection(nextTheme: SiteTheme, nextAppearance: ThemeAppearance, options: ApplyOptions = {}) {
    const selection = { version: 1 as const, themeId: nextTheme.id === defaultThemeId ? null : nextTheme.id, appearance: nextAppearance };
    if (options.history !== 'none') {
      const href = themeSelectionHref(window.location.href, selection, window.location.origin);
      const currentHref = window.location.pathname + window.location.search + window.location.hash;
      if (href !== currentHref) {
        if (options.history === 'replace') window.history.replaceState(window.history.state, '', href);
        else {
          const previous = { version: 1 as const, themeId: active.current.theme.id === defaultThemeId ? null : active.current.theme.id, appearance: active.current.appearance };
          const previousHref = themeSelectionHref(window.location.href, previous, window.location.origin);
          if (previousHref !== currentHref) window.history.replaceState(window.history.state, '', previousHref);
          window.history.pushState(window.history.state, '', href);
        }
      }
      setSelectionExplicit(true);
      setInvalidLink(false);
    }
    if (options.persist !== false) {
      try {
        const saved = saveThemeSelection(window.localStorage, selection);
        setError(current => saved ? current === preferenceSaveFeedback ? null : current : current ?? preferenceSaveFeedback);
      } catch {
        setError(current => current ?? preferenceSaveFeedback);
      }
    }
    active.current = { theme: nextTheme, appearance: nextAppearance };
    setAppearanceFailed(false);
    setTheme(nextTheme);
    updateAppearance(nextAppearance);
  }

  async function applyTheme(input: SiteTheme | string, options: ApplyOptions = {}): Promise<boolean> {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    const id = typeof input === 'string' ? input : input.id;
    // The built-in Reset needs no loading state while it has no external assets.
    const localReset = input === defaultSiteTheme && !input.css && !input.fonts?.length;
    const returningToDefault = localReset && active.current.theme.id !== id;
    if (!localReset || returningToDefault) setPending(id);
    if (id !== active.current.theme.id) setError(null);
    let resources: StagedThemeAssets | undefined;
    try {
      const candidate = typeof input === 'string' ? await resolveSiteTheme(input, controller.signal) : parseSiteTheme(input);
      if (!candidate) throw new Error('This theme is missing a compatible website design. Your current design is still active.');
      if (returningToDefault && typeof document !== 'undefined' && document.fonts) {
        // Start the default faces before the reset reflows the document.
        let deadline: number | undefined;
        try {
          await Promise.race([
            Promise.allSettled([document.fonts.load('400 16px Geist'), document.fonts.load('500 16px Geist')]),
            new Promise<void>(resolve => { deadline = window.setTimeout(resolve, 350); }),
          ]);
        } finally {
          window.clearTimeout(deadline);
        }
      }
      if (!localReset) resources = await stageThemeAssets(candidate, controller.signal);
      if (controller.signal.aborted) { resources?.dispose(); return false; }
      setError(current => current === preferenceSaveFeedback ? current : null);
      const commit = () => commitSelection(candidate, active.current.appearance, options);
      if (resources) commitThemeAssets(resources, commit);
      else commit();
      setFontPreloads([]);
      staged.current?.assets.dispose();
      const generation = ++currentGeneration.current;
      staged.current = candidate.css && resources ? { generation, assets: resources } : null;
      if (!candidate.css) resources?.dispose();
      resources = undefined;
      setAssetGeneration(generation);
      setReadiness('ready');
      setPending(null);
      return true;
    } catch (failure) {
      resources?.dispose();
      if (controller.signal.aborted) return false;
      setPending(null);
      if (id === active.current.theme.id) setReadiness('error');
      setError(failure instanceof Error && !(failure instanceof TypeError) ? failure.message : 'The design could not load. Check your connection and try applying it again.');
      return false;
    }
  }

  function setAppearance(next: ThemeAppearance) {
    try {
      commitSelection(active.current.theme, next, { history: 'replace' });
    } catch {
      setAppearanceFailed(true);
    }
  }

  function setMotion(next: MotionPreference) {
    updateMotion(next);
    try {
      window.localStorage.setItem(motionPreferenceKey, next);
      setMotionSaveFailed(false);
    } catch {
      setMotionSaveFailed(true);
    }
  }

  useEffect(() => {
    // A layout change or history scroll restoration can move the focused control off screen.
    const frame = requestAnimationFrame(() => {
      const control = document.activeElement;
      if (control?.matches('.site-theme-button:focus-visible, .site-theme-controls :focus-visible')) {
        const bounds = control.getBoundingClientRect();
        if (bounds.top < 8 || bounds.bottom > window.innerHeight - 8) control.scrollIntoView({ block: 'center' });
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [assetGeneration]);

  useEffect(() => {
    const restoreMotion = () => {
      try { updateMotion(window.localStorage.getItem(motionPreferenceKey) === 'reduce' ? 'reduce' : 'system'); } catch { /* Keep the preference active for this visit. */ }
    };
    const restore = () => {
      request.current?.abort();
      setPending(null);
      let saved = null;
      try { saved = readSavedThemeSelection(window.localStorage); } catch { /* Explicit URL selections still work. */ }
      const selection = parseThemeSelection(new URLSearchParams(window.location.search), saved);
      setAppearanceFailed(false);
      setSelectionExplicit(selection.explicitTheme && selection.explicitAppearance);
      active.current.appearance = selection.appearance;
      updateAppearance(selection.appearance);
      setInvalidLink(selection.invalidTheme);
      const id = selection.themeId ?? defaultThemeId;
      if (id !== active.current.theme.id) void applyTheme(id, { history: 'none', persist: false });
      else if (active.current.theme.css) {
        // A failed server-rendered link may have fired its error before hydration.
        void applyTheme(active.current.theme, { history: 'none', persist: false });
      } else {
        // A return to the active default skips applyTheme and its error cleanup.
        setError(current => current === preferenceSaveFeedback ? current : null);
      }
    };
    restore();
    restoreMotion();
    window.addEventListener('popstate', restore);
    const syncStorage = (event: StorageEvent) => {
      if (event.key === null || event.key === themeSelectionKey) restore();
      if (event.key === null || event.key === motionPreferenceKey) restoreMotion();
    };
    window.addEventListener('storage', syncStorage);
    return () => {
      request.current?.abort();
      staged.current?.assets.dispose();
      window.removeEventListener('popstate', restore);
      window.removeEventListener('storage', syncStorage);
    };
  }, []);

  function activeAssetFailed(message: string) {
    if (assetGeneration !== currentGeneration.current) return;
    setReadiness('error');
    setError(message);
  }

  function activeStylesLoaded() {
    const bridge = staged.current;
    if (bridge?.generation !== assetGeneration || assetGeneration !== currentGeneration.current) return;
    bridge.assets.dispose();
    staged.current = null;
  }

  let feedback = error;
  if (!feedback && motionSaveFailed) feedback = 'This browser could not remember your animation setting. It remains active for this visit.';
  if (invalidLink && (!error || error === preferenceSaveFeedback)) feedback = 'This theme link is not valid. The default website design is available below.';
  if (appearanceFailed) feedback = 'This browser could not change the appearance. Your previous choice is still active. Try again.';
  return <SiteThemeContext.Provider value={{ theme, appearance, motion, readiness, pending, error: feedback, selectionExplicit, applyTheme, resetTheme: () => applyTheme(defaultSiteTheme), setAppearance, setMotion }}>
    {theme.css && <link key={`${theme.css}:${assetGeneration}`} rel="stylesheet" href={theme.css} data-eidova-theme-asset={theme.id} onLoad={activeStylesLoaded} onError={() => activeAssetFailed('This design’s styles could not load. Reset the website design or try applying it again.')} />}
    {fontPreloads.map(font => <link key={`${font}:${assetGeneration}`} rel="preload" as="font" href={font} crossOrigin="anonymous" data-eidova-theme-asset={theme.id} onError={() => activeAssetFailed('This design’s fonts could not load. Reset the website design or try applying it again.')} />)}
    {children}
  </SiteThemeContext.Provider>;
}

export function useSiteTheme(): ThemeContext {
  const value = useContext(SiteThemeContext);
  if (!value) throw new Error('Place theme controls and composition inside SiteThemeProvider.');
  return value;
}
