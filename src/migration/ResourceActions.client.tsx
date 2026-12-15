'use client';

import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Button } from '../components/ui/button';
import type { ResourceEntry } from './resource-types';

const ResourceReader = lazy(() => import('./ResourceReader.client'));

export function ResourceActions({ entry, initialMode }: { entry: ResourceEntry; initialMode?: 'source' | 'preview' }) {
  const [selection, setSelection] = useState<{ mode: 'source' | 'preview'; host: HTMLElement } | null>(null);
  const trigger = useRef<HTMLButtonElement | null>(null);
  function open(mode: 'source' | 'preview') {
    // Keep the native modal outside disclosures while retaining the active theme's CSS.
    const host = document.querySelector<HTMLElement>('.site-theme-frame') ?? document.body;
    setSelection({ mode, host });
  }
  useEffect(() => { if (initialMode) open(initialMode); }, [initialMode]);
  function close() {
    setSelection(null);
    const url = new URL(window.location.href);
    if (url.searchParams.get('resource') === entry.id) {
      url.searchParams.delete('resource'); url.searchParams.delete('resource-kind'); url.searchParams.delete('view');
      window.history.replaceState(window.history.state, '', url);
    }
    requestAnimationFrame(() => {
      const opener = trigger.current;
      const target = opener?.isConnected && opener.getClientRects().length ? opener : document.getElementById('resource-search');
      target?.focus({ preventScroll: true });
    });
  }
  return <div className="resource-links">{entry.preview && <Button variant="secondary" aria-haspopup="dialog" onClick={event => { trigger.current = event.currentTarget; open('preview'); }}>Preview design</Button>}<Button variant="outline" aria-haspopup="dialog" onClick={event => { trigger.current = event.currentTarget; open('source'); }}>Read files</Button>{selection && createPortal(<Suspense fallback={<p role="status">Opening resource reader…</p>}><ResourceReader entry={entry} initialPreview={selection.mode === 'preview'} onClose={close} /></Suspense>, selection.host)}</div>;
}
