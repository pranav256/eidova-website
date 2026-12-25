import { createRoot } from 'react-dom/client';
import { SpecimenPage } from './NativeSpecimen';

const id = document.documentElement.dataset.reviewTheme || '';
const mode = document.documentElement.dataset.reviewMode === 'light' ? 'light' : 'dark';
if (document.documentElement.dataset.nativeMode && mode !== document.documentElement.dataset.nativeMode) {
  document.documentElement.style.setProperty('--popover', 'var(--card)', 'important');
  document.documentElement.style.setProperty('--popover-foreground', 'var(--foreground)', 'important');
}
if (id === 'glassmorphic-dark') {
  if (mode !== document.documentElement.dataset.nativeMode) {
    const overlayStyle = document.createElement('style');
    overlayStyle.dataset.reviewAdaptedOverlay = 'glassmorphic-dark';
    overlayStyle.textContent = ':root[data-review-mode="light"][data-review-theme="glassmorphic-dark"] [data-state][class~="fixed"][class~="inset-0"] { background-color: color-mix(in oklab, var(--background) 60%, transparent); } :root[data-review-mode="light"][data-review-theme="glassmorphic-dark"] button[class~="text-white"] { color: var(--foreground); }';
    document.head.appendChild(overlayStyle);
  }
  await Promise.all([import('@fontsource/geist/latin-400.css'), import('@fontsource/geist/latin-500.css'), import('@fontsource/geist/latin-600.css')]);
  document.documentElement.style.setProperty('--font-geist-sans', 'Geist');
}
if (id === 'linear-quality') await Promise.all([import('@fontsource/inter/latin-400.css'), import('@fontsource/inter/latin-500.css'), import('@fontsource/inter/latin-600.css')]);
createRoot(document.getElementById('root')!).render(<SpecimenPage id={id} mode={mode} />);
