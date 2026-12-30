'use client';

import { useEffect, useRef, useState } from 'react';
import { useSiteTheme } from './SiteThemeProvider';
import { ThemeNavigationLink } from './ThemeNavigation';
import { defaultThemeId } from '../lib/theme-selection';
import type { HomeEdition } from '../home-themes';
import { ApplyThemeButton } from './ThemeControls';
import './study.css';
import { Button } from '../components/ui/button';

export function ThemeStudy({ editions, themeCount }: { editions: HomeEdition[]; themeCount: number }) {
  const { theme } = useSiteTheme();
  if (theme.id === defaultThemeId) return <section className="home-designs" aria-labelledby="home-designs-title">
    <div className="home-designs-heading"><div><p className="home-label">Try the system on this website</p><h2 id="home-designs-title">A different point of view.</h2></div><ThemeNavigationLink href="/themes" className="system-text-link">Browse all {themeCount} designs <span aria-hidden="true">↗</span></ThemeNavigationLink></div>
    <div className="home-design-cards">{editions.map((edition, index) => <article className="home-design-card" key={edition.id}>
      <ThemeNavigationLink href={'/themes/' + edition.id} className="home-design-image" aria-label={'Explore ' + edition.title}><img src={edition.image} width={960} height={600} alt={edition.title + ' original website preview'} decoding="async" /></ThemeNavigationLink>
      <div className="home-design-caption"><span className="home-design-number">0{index + 1}</span><div><h3>{edition.title}</h3><p>{edition.material}</p></div><ApplyThemeButton theme={edition.id}>Apply {edition.title} <span aria-hidden="true">↗</span></ApplyThemeButton></div>
    </article>)}</div>
  </section>;
  return <Study key={theme.id + ':' + theme.revision} id={theme.id} revision={theme.revision} title={theme.title} />;
}

function Study({ id, revision, title }: { id: string; revision: string; title: string }) {
  const iframe = useRef<HTMLIFrameElement>(null);
  const plate = useRef<HTMLElement>(null);
  const preference = useRef(true);
  const synchronize = useRef(() => {});
  const [attempt, retry] = useState(0);
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [height, setHeight] = useState(520);
  const [playing, setPlaying] = useState(true);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const frame = iframe.current;
    const root = plate.current;
    if (!frame || !root) return;
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    let visible = true;
    const send = () => {
      setReduced(motion.matches);
      frame.contentWindow?.postMessage({ channel: 'eidova-study', type: 'state', id, revision, active: preference.current && !motion.matches && visible && !document.hidden }, '*');
    };
    const inspect = () => frame.contentWindow?.postMessage({ channel: 'eidova-study', type: 'inspect', id, revision, active: preference.current && !motion.matches && visible && !document.hidden }, '*');
    synchronize.current = send;
    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; send(); }, { rootMargin: '64px' });
    observer.observe(root);
    const timeout = setTimeout(() => setState('error'), 15_000);
    const receive = (event: MessageEvent) => {
      const message = event.data;
      if (event.source !== frame.contentWindow || event.origin !== 'null' || !message || message.channel !== 'eidova-study' || message.id !== id || message.revision !== revision) return;
      if (message.type === 'error') { clearTimeout(timeout); setState('error'); }
      if (message.type === 'size' && Number.isFinite(message.height) && message.height > 0 && message.height <= 30_000) {
        const fitted = Math.min(680, Math.max(240, message.height));
        setHeight(fitted);
        // Confirm the committed size so viewport-relative artwork cannot move under a click.
        if (message.viewportHeight === fitted && frame.clientHeight === fitted) { clearTimeout(timeout); setState('ready'); }
      }
    };
    addEventListener('message', receive);
    document.addEventListener('visibilitychange', send);
    motion.addEventListener('change', send);
    frame.addEventListener('load', inspect);
    send();
    inspect();
    return () => {
      clearTimeout(timeout);
      observer.disconnect();
      removeEventListener('message', receive);
      document.removeEventListener('visibilitychange', send);
      motion.removeEventListener('change', send);
      frame.removeEventListener('load', inspect);
      synchronize.current = () => {};
    };
  }, [id, revision, attempt]);
  useEffect(() => { synchronize.current(); }, [height]);

  return <figure className="theme-study" ref={plate} data-study-state={state}>
    <div className="theme-study-stage">
      <iframe key={attempt} ref={iframe} title={title + ' interactive design study'} src={'/theme-studies/' + id + '?revision=' + revision} sandbox="allow-scripts allow-forms allow-downloads" referrerPolicy="no-referrer" style={{ height }} onError={() => setState('error')} />
      {state !== 'ready' && <div className="theme-study-feedback" role="status"><p>{state === 'loading' ? 'Loading the interactive study…' : 'The interactive study could not load.'}</p>{state === 'error' && <Button type="button" variant="outline" onClick={() => { setState('loading'); retry(value => value + 1); }}>Try again</Button>}<ThemeNavigationLink href={'/themes/' + id}>View the design and source ↗</ThemeNavigationLink></div>}
    </div>
    <figcaption><span>{title} <span aria-hidden="true">/</span> Interactive study</span>{state === 'ready' && <><Button type="button" variant="outline" aria-pressed={!playing || reduced} disabled={reduced} onClick={() => { preference.current = !playing; setPlaying(!playing); synchronize.current(); }}>{reduced ? 'Reduced motion' : playing ? 'Pause motion' : 'Run motion'}</Button><ThemeNavigationLink href={'/themes/' + id}>Design &amp; source ↗</ThemeNavigationLink></>}</figcaption>
  </figure>;
}
