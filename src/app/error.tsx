'use client';
import brand from '../brand.json';

import { useEffect, useRef, useState } from 'react';
import { Button } from '../components/ui/button';
import { isThemeAppearance, isThemeId } from '../lib/theme-selection';

export default function ErrorPage({ retry, reset }: { error: unknown; retry?: () => void; reset: () => void }) {
  const heading = useRef<HTMLHeadingElement>(null);
  const [homeHref, setHomeHref] = useState('/');

  useEffect(() => {
    heading.current?.focus();
    const search = new URLSearchParams(window.location.search);
    const recovery = new URLSearchParams();
    const theme = search.get('theme');
    const mode = search.get('mode');
    if (search.has('theme') && isThemeId(theme)) recovery.set('theme', theme);
    if (search.has('mode') && isThemeAppearance(mode)) recovery.set('mode', mode);
    if (recovery.size) setHomeHref('/?' + recovery.toString());
  }, []);

  return <><title>{brand.name} could not load</title><meta name="robots" content="noindex, follow" />
    <main className="migration-error" aria-labelledby="error-heading">
      <h1 id="error-heading" ref={heading} tabIndex={-1}>This page could not load.</h1>
      <p role="alert">A temporary problem stopped this page from loading. You can try again or return home.</p>
      <div className="migration-actions"><Button className="migration-link migration-link-primary" type="button" onClick={retry ?? reset}>Try again</Button><a className="migration-link" href={homeHref}>{brand.name} home</a></div>
    </main>
  </>;
}
