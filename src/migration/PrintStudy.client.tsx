'use client';

import { useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { Button } from '../components/ui/button';
import { defaultThemeId } from '../lib/theme-selection';
import { useSiteTheme } from '../site-theme/SiteThemeProvider';
import { ThemeNavigationLink } from '../site-theme/ThemeNavigation';

const studies = [
  ['Orbit', 'A twisted ribbon drawn with red elliptical lines'],
  ['Fold', 'A stack of red folded sheets seen from above'],
  ['Bloom', 'An expanding rosette of intersecting petals'],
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
  const [index, setIndex] = useState(0);
  const [name, description] = studies[index];
  const turn = (delta: number) => setIndex(old => (old + delta + studies.length) % studies.length);
  return <figure className="print-study" aria-label="Geometric studies">
    <div className="study-plate">
      <svg viewBox="-300 -250 600 500" role="img" aria-label={description} fill="none" stroke="currentColor" strokeWidth="2.35">
        {index === 0 && <g transform="rotate(-22) scale(1 .84)">
          {Array.from({ length: 92 }, (_, i) => {
            const angle = i * 360 / 92;
            const wave = Math.sin(angle * Math.PI / 90);
            return <ellipse key={i} rx="102" ry="158" transform={`rotate(${angle.toFixed(3)}) translate(153 0) rotate(${(wave * 36).toFixed(3)})`} />;
          })}
        </g>}
        {index === 1 && <g transform="rotate(-14)">
          {Array.from({ length: 48 }, (_, i) => <rect key={i} x="-150" y="-132" width="300" height="264" rx="12" transform={`translate(${i * 3 - 70} 0) rotate(${i * 2})`} />)}
        </g>}
        {index === 2 && Array.from({ length: 48 }, (_, i) => <ellipse key={i} cx="119" rx="120" ry="49" transform={`rotate(${i * 7.5})`} />)}
      </svg>
    </div>
    <figcaption>
      <span aria-live="polite" aria-atomic="true">Fig. 0{index + 1} <span aria-hidden="true">/</span> {name}</span>
      <Button type="button" variant="outline" size="icon" aria-label="Previous study" onClick={() => turn(-1)}><ArrowLeft aria-hidden="true" /></Button>
      <Button type="button" variant="outline" size="icon" aria-label="Next study" onClick={() => turn(1)}><ArrowRight aria-hidden="true" /></Button>
    </figcaption>
  </figure>;
}
