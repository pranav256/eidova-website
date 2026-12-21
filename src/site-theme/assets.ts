import { defaultThemeId, isThemeId } from '../lib/theme-selection';
import { defaultSiteTheme, type SiteTheme, type SiteThemeLayout } from './types';
import { themeFontPreloads } from './font-preloads';

const layouts: SiteThemeLayout[] = ['atlas', 'editorial', 'studio'];

export function isThemeAssetPath(path: unknown, id: string, revision: string): path is string {
  if (typeof path !== 'string' || path.length > 500 || !isThemeId(id) || !/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,127}$/.test(revision)) return false;
  const prefix = `/theme-assets/${id}/${revision}/`;
  return path.startsWith(prefix) && !/[\\%?#\s]/.test(path) && path.slice(prefix.length).split('/').every(part => part.length > 0 && part !== '.' && part !== '..');
}

export function parseSiteTheme(value: unknown, expectedId?: string): SiteTheme | null {
  if (!value || typeof value !== 'object') return null;
  const record = value as Record<string, unknown>;
  if (!isThemeId(record.id) || expectedId && record.id !== expectedId) return null;
  if (typeof record.title !== 'string' || !record.title.trim() || record.title.length > 160) return null;
  if (typeof record.revision !== 'string' || !/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,127}$/.test(record.revision)) return null;
  if (record.id !== defaultThemeId && !/^[a-f0-9]{64}$/.test(record.revision)) return null;
  if (!layouts.includes(record.layout as SiteThemeLayout)) return null;
  if (record.module !== undefined) return null;
  if (record.id !== defaultThemeId && !isThemeAssetPath(record.css, record.id, record.revision)) return null;
  if (record.css !== undefined && !isThemeAssetPath(record.css, record.id, record.revision)) return null;
  if (record.fonts !== undefined && (!Array.isArray(record.fonts) || record.fonts.length > 8 || !record.fonts.every(font => isThemeAssetPath(font, record.id as string, record.revision as string) && /\.(woff2?|otf|ttf)$/.test(font)))) return null;
  return {
    id: record.id,
    title: record.title.trim(),
    revision: record.revision,
    layout: record.layout as SiteThemeLayout,
    ...(record.css ? { css: record.css as string } : {}),
    ...(record.fonts ? { fonts: record.fonts as string[] } : {}),
    status: record.status === 'original' ? 'original' : 'pending',
  };
}

export async function resolveSiteTheme(id: string, signal?: AbortSignal): Promise<SiteTheme> {
  if (id === defaultThemeId) return defaultSiteTheme;
  if (!isThemeId(id)) throw new Error('Choose a theme from the catalog.');
  const controller = new AbortController();
  let reader: ReadableStreamDefaultReader<Uint8Array> | undefined;
  const cancel = () => controller.abort(signal?.reason ?? new DOMException('Theme loading cancelled', 'AbortError'));
  let interrupt: () => void;
  const interrupted = new Promise<never>((_resolve, reject) => {
    interrupt = () => {
      if (reader) void reader.cancel(controller.signal.reason).catch(() => {});
      reject(controller.signal.reason);
    };
    controller.signal.addEventListener('abort', interrupt, { once: true });
  });
  signal?.addEventListener('abort', cancel, { once: true });
  const timeout = setTimeout(() => controller.abort(new Error('The design information took too long to load. Try applying it again. Your current design is still active.')), 12_000);
  if (signal?.aborted) cancel();
  async function retrieve(): Promise<SiteTheme> {
    controller.signal.throwIfAborted();
    const response = await fetch(`/theme-assets/${id}/manifest.json`, { signal: controller.signal, credentials: 'omit' });
    if (controller.signal.aborted) {
      void response.body?.cancel().catch(() => {});
      controller.signal.throwIfAborted();
    }
    const limit = 48_000;
    if (!response.ok || Number(response.headers.get('content-length')) > limit || !response.body) {
      void response.body?.cancel().catch(() => {});
      throw new Error(response.ok ? 'This theme could not be loaded. Your current design is still active.' : 'This website theme is not available yet. Your current design is still active.');
    }
    reader = response.body.getReader();
    const decoder = new TextDecoder();
    let text = '';
    let bytes = 0;
    try {
      for (;;) {
        const { done, value } = await reader.read();
        controller.signal.throwIfAborted();
        if (done) break;
        bytes += value.byteLength;
        if (bytes > limit) {
          await reader.cancel();
          throw new Error('This theme could not be loaded. Your current design is still active.');
        }
        text += decoder.decode(value, { stream: true });
      }
      text += decoder.decode();
    } finally {
      reader.releaseLock();
      reader = undefined;
    }
    let manifest: unknown;
    try { manifest = JSON.parse(text); }
    catch { throw new Error('This theme’s design information could not be read. Try applying it again.'); }
    const record = manifest && typeof manifest === 'object' ? manifest as Record<string, unknown> : null;
    const adapter = record?.siteTheme && typeof record.siteTheme === 'object' ? record.siteTheme as Record<string, unknown> : null;
    const theme = parseSiteTheme(adapter ? { ...adapter, id: record?.id, title: record?.title, revision: record?.revision } : manifest, id);
    if (!theme) throw new Error('This theme is missing a compatible website design. Your current design is still active.');
    return theme;
  }
  try {
    return await Promise.race([retrieve(), interrupted]);
  } finally {
    clearTimeout(timeout);
    signal?.removeEventListener('abort', cancel);
    controller.signal.removeEventListener('abort', interrupt!);
  }
}

export type StagedThemeAssets = { activate: () => void; dispose: () => void };

export function commitThemeAssets(assets: StagedThemeAssets, commit: () => void): void {
  try {
    assets.activate();
    commit();
  } catch (error) {
    assets.dispose();
    throw error;
  }
}

export function stageThemeAssets(theme: SiteTheme, signal: AbortSignal): Promise<StagedThemeAssets> {
  if (signal.aborted) return Promise.reject(new DOMException('Theme loading cancelled', 'AbortError'));
  const urls = [...(theme.css ? [{ href: theme.css, font: false }] : []), ...themeFontPreloads(theme).map(href => ({ href, font: true }))];
  if (!urls.length) return Promise.resolve({ activate() {}, dispose() {} });
  return new Promise((resolve, reject) => {
    const controller = new AbortController();
    const links: HTMLLinkElement[] = [];
    let remaining = urls.length;
    let finished = false;
    const dispose = () => {
      for (const link of links) link.remove();
    };
    const cleanup = () => {
      clearTimeout(timeout);
      signal.removeEventListener('abort', cancel);
      for (const link of links) { link.onload = null; link.onerror = null; }
    };
    const fail = (error: Error) => {
      if (finished) return;
      finished = true;
      cleanup();
      controller.abort(error);
      dispose();
      reject(error);
    };
    const cancel = () => fail(new DOMException('Theme loading cancelled', 'AbortError'));
    const timeout = setTimeout(() => fail(new Error('The design took too long to load. Try applying it again.')), 12_000);
    signal.addEventListener('abort', cancel, { once: true });
    const loaded = () => {
      if (finished || --remaining > 0) return;
      finished = true;
      cleanup();
      resolve({ activate() { for (const link of links) if (link.rel === 'stylesheet') link.media = 'all'; }, dispose });
    };
    for (const asset of urls) {
      if (asset.font) {
        // A failed preload can poison a same-URL retry even after its element is removed.
        const recover = () => fetch(asset.href, { signal: controller.signal, credentials: 'omit', cache: 'reload' })
          .then(async response => {
            if (!response.ok) throw new Error('Font request failed');
            const bytes = await response.arrayBuffer();
            controller.signal.throwIfAborted();
            await new FontFace('EidovaStagedFont', bytes).load();
            controller.signal.throwIfAborted();
            loaded();
          })
          .catch(() => fail(new Error('The design’s styles or fonts could not load. Your current design is still active.')));
        const link = document.createElement('link');
        link.href = asset.href;
        link.dataset.eidovaStagedAsset = theme.id;
        link.rel = 'preload';
        link.as = 'font';
        link.crossOrigin = 'anonymous';
        let decoding = false;
        const decode = () => {
          if (finished || decoding) return;
          decoding = true;
          // Reuse the preload on the normal path; fresh decoded bytes recover poisoned URLs.
          void new FontFace('EidovaStagedFont', `url(${JSON.stringify(asset.href)})`).load()
            .then(() => { if (!finished) loaded(); })
            .catch(() => { if (!finished) void recover(); });
        };
        link.onload = decode;
        link.onerror = () => {
          if (finished || decoding) return;
          decoding = true;
          void recover();
        };
        links.push(link);
        document.head.append(link);
        continue;
      }
      const link = document.createElement('link');
      link.href = asset.href;
      link.dataset.eidovaStagedAsset = theme.id;
      link.rel = 'stylesheet';
      link.media = 'not all';
      link.onload = loaded;
      link.onerror = () => fail(new Error('The design’s styles or fonts could not load. Your current design is still active.'));
      links.push(link);
      document.head.append(link);
    }
  });
}
