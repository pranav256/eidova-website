'use client';

import { useRef, useState } from 'react';
import { Button } from '../components/ui/button';

export function WebsitePreview({ title, url }: { title: string; url: string }) {
  const [viewport, setViewport] = useState<'desktop' | 'mobile'>('desktop');
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  const frame = useRef<HTMLIFrameElement>(null);
  return <section className="migration-preview" aria-label={title + ' website preview'}>
    <div className="migration-preview-toolbar"><div role="group" aria-label="Preview width"><Button variant="ghost" aria-pressed={viewport === 'desktop'} onClick={() => setViewport('desktop')}>Desktop</Button><Button variant="ghost" aria-pressed={viewport === 'mobile'} onClick={() => setViewport('mobile')}>Mobile</Button></div><Button variant="outline" onClick={() => { setState('loading'); setAttempt(value => value + 1); }}>Reload preview</Button></div>
    <p className="migration-status" role="status">{state === 'loading' ? 'Loading website preview…' : state === 'error' ? 'This preview could not load. Try reloading, or inspect its source.' : `${title} preview · ${viewport === 'mobile' ? 'mobile width' : 'available desktop width'}`}</p>
    <div className="migration-preview-stage" data-viewport={viewport}><iframe key={`${url}:${attempt}`} ref={frame} title={title + ' standalone website'} src={url} sandbox="allow-scripts allow-forms allow-downloads" referrerPolicy="no-referrer" loading="lazy" onLoad={() => setState('ready')} onError={() => setState('error')} /></div>
    <p className="migration-status">The standalone website runs in an isolated preview. Its original content is separate from Eidova’s own pages.</p>
  </section>;
}
