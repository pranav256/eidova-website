import React from 'react';
import { createRoot } from 'react-dom/client';
import { applyTheme, readTheme } from './theme';

async function start() {
  const params = new URLSearchParams(window.location.search);
  const specimen = params.get('specimen');
  let content: React.ReactNode;
  if (specimen) {
    document.documentElement.dataset.specimen = specimen;
    const { SpecimenPage } = await import('./previews/Specimen');
    content = <SpecimenPage id={specimen} compact={params.get('example') === 'details'} />;
  } else {
    applyTheme(readTheme());
    await Promise.all([import('./theme.css'), import('./styles.css')]);
    applyTheme(readTheme());
    const path = window.location.pathname.replace(/\/$/, '') || '/';
    if (path === '/docs') { const { Docs } = await import('./Docs'); content = <Docs />; }
    else if (path === '/resources') { const { Resources } = await import('./Resources'); content = <Resources />; }
    else if (path === '/playground') { const { PlaygroundPage } = await import('./PlaygroundPage'); content = <PlaygroundPage />; }
    else { const { App } = await import('./App'); content = <App />; }
  }
  createRoot(document.getElementById('root')!).render(<React.StrictMode>{content}</React.StrictMode>);
}

start().catch(() => {
  const root = document.getElementById('root')!;
  const message = document.createElement('p');
  message.textContent = 'Eidova could not load. Reload the page to try again.';
  const retry = document.createElement('button');
  retry.textContent = 'Reload page';
  retry.onclick = () => window.location.reload();
  root.replaceChildren(message, retry);
});
