'use client';

import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { Button } from '../components/ui/button';
import { defaultThemeId } from '../lib/theme-selection';
import { useSiteTheme } from '../site-theme/SiteThemeProvider';
import { ThemeNavigationLink } from '../site-theme/ThemeNavigation';

const studies = [
  ['Orbit', 'A loop of ribbed glass twisting through itself'],
  ['Fold', 'A folded glass ribbon with a blue and amber edge'],
  ['Bloom', 'Five translucent lobes around a hollow center'],
] as const;

export function PrintStudy() {
  const { theme } = useSiteTheme();
  const [missing, setMissing] = useState('');
  if (theme.id === defaultThemeId || missing === theme.revision) return <GeometricStudies />;

  const radio = theme.id === 'arc';
  return <ThemeNavigationLink className="theme-wall" href={'/themes/' + theme.id}>
    <img src={radio ? '/featured/lowline-radio.webp' : '/theme-covers/' + theme.revision + '.webp'}
      alt={radio ? 'A radio tower above a mountain lake at sunset' : ''} width={640} height={radio ? 533 : 400}
      ref={image => {
        // A failed server-rendered cover can fire its error before hydration.
        if (image?.complete && !image.naturalWidth) setMissing(theme.revision);
      }}
      onError={() => setMissing(theme.revision)} />
    <span className="home-cover-caption">{radio ? 'Lowline Radio' : theme.title} <span aria-hidden="true">↗</span></span>
  </ThemeNavigationLink>;
}

function GeometricStudies() {
  const { motion: preference } = useSiteTheme();
  const [index, setIndex] = useState(0);
  const [name, description] = studies[index];
  const turn = (delta: number) => setIndex(old => (old + delta + studies.length) % studies.length);
  const plate = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const root = plate.current;
    if (!root || !('gpu' in navigator)) return;
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    let session: AbortController | undefined;
    function start() {
      session?.abort();
      if (!root || motion.matches || preference === 'reduce') return;
      const { signal } = session = new AbortController();
      void import('./refraction').then(({ illuminate }) => illuminate(root, signal)).catch(() => {
        // The image stays visible if the adapter or shader is unavailable.
        if (!signal.aborted) session?.abort();
      });
    }
    function arm() {
      session?.abort();
      root?.removeEventListener('pointerenter', start);
      if (!root || motion.matches || preference === 'reduce') return;
      if (root.matches(':hover')) start();
      else root.addEventListener('pointerenter', start, { once: true });
    }
    arm();
    motion.addEventListener('change', arm);
    return () => {
      root.removeEventListener('pointerenter', start);
      motion.removeEventListener('change', arm);
      session?.abort();
    };
  }, [index, preference]);
  return <figure className="print-study" aria-label="Geometric studies">
    <div className="study-plate" ref={plate}>
      <img key={name} src={'/optics/' + name.toLowerCase() + '.webp'} width={960} height={960}
        alt={description} fetchPriority="high" />
    </div>
    <figcaption>
      <span aria-live="polite" aria-atomic="true"><span aria-hidden="true">0{index + 1} / 03</span> {name}</span>
      <Button type="button" variant="outline" size="icon" aria-label="Previous study" onClick={() => turn(-1)}><ArrowLeft aria-hidden="true" /></Button>
      <Button type="button" variant="outline" size="icon" aria-label="Next study" onClick={() => turn(1)}><ArrowRight aria-hidden="true" /></Button>
    </figcaption>
  </figure>;
}
