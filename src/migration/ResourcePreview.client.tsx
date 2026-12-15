'use client';

import { useEffect, useRef, useState } from 'react';
import { Button } from '../components/ui/button';

export function ResourcePreview({ url, type, name, onClose }: { url: string; type: string; name: string; onClose: () => void }) {
  const iframe = useRef<HTMLIFrameElement>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [frameLoaded, setFrameLoaded] = useState(false);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    const receive = (event: MessageEvent) => {
      if (event.source !== iframe.current?.contentWindow) return;
      if (event.data?.type === 'eidova-preview-ready') setFrameLoaded(true);
      else if (event.data?.type === 'eidova-preview-escape') onClose();
    };
    window.addEventListener('message', receive);
    return () => window.removeEventListener('message', receive);
  }, [onClose]);
  useEffect(() => {
    if (type !== 'html' || state !== 'ready' || frameLoaded) return;
    const timer = window.setTimeout(() => setState('error'), 15000);
    return () => window.clearTimeout(timer);
  }, [type, state, frameLoaded, retry]);
  useEffect(() => {
    setState('loading'); setFrameLoaded(false);
    if (type !== 'html') { setState('ready'); return; }
    const controller = new AbortController(); let disposed = false;
    const timer = window.setTimeout(() => controller.abort(), 15000);
    fetch(url, { method: 'HEAD', signal: controller.signal }).then(response => {
      const policy = response.headers.get('content-security-policy') || '';
      if (!response.ok || !response.headers.get('content-type')?.startsWith('text/html') || !policy.includes('sandbox allow-scripts') || policy.includes('allow-same-origin')) throw new Error('Preview isolation unavailable');
      if (!disposed) setState('ready');
    }).catch(() => { if (!disposed) setState('error'); }).finally(() => window.clearTimeout(timer));
    return () => { disposed = true; controller.abort(); window.clearTimeout(timer); };
  }, [url, type, retry]);
  if (state === 'loading') return <p role="status">Loading preview…</p>;
  if (state === 'error') return <div role="alert"><p>This preview could not load. Reading or downloading these retained files also requires the MCP service.</p><Button variant="outline" onClick={() => setRetry(value => value + 1)}>Retry preview</Button></div>;
  if (type === 'html') return <>{!frameLoaded && <p role="status">Loading preview…</p>}<iframe ref={iframe} key={retry} className="resource-file-preview" title={name + ' preview'} src={url} sandbox="allow-scripts allow-forms" referrerPolicy="no-referrer" data-preview-loaded={frameLoaded || undefined} onError={() => setState('error')} /></>;
  if (type === 'video') return <video className="resource-file-media" aria-label={name + ' preview'} src={url} controls playsInline preload="metadata" onError={() => setState('error')} />;
  return <img className="resource-file-image" src={url} alt={name + ' preview'} referrerPolicy="no-referrer" onError={() => setState('error')} />;
}
