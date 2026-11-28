import { useLayoutEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from './components/ui/button';
import { Input } from './components/ui/input';
import { catalogThemes, pageThemeOwners, type ThemeMode } from './theme';
import families from './design-families.json';
import './page-theme-picker.css';

const groups = [...families].sort((a, b) => Number(b.id === 'neutral') - Number(a.id === 'neutral')).map(family => ({
  id: family.id, title: family.title,
  themes: [family.representative, ...family.variants].filter(id => Object.hasOwn(catalogThemes, id)),
}));
const groupedIds = new Set(groups.flatMap(group => group.themes));
for (const [id, theme] of Object.entries(catalogThemes)) {
  if (groupedIds.has(id)) continue;
  const category = theme.category || 'More themes';
  let group = groups.find(group => group.title === category);
  if (!group) { group = { id: 'category-' + category.toLowerCase().replace(/[^a-z0-9]+/g, '-'), title: category, themes: [] }; groups.push(group); }
  group.themes.push(id);
}
const themeIds: (string | null)[] = [null, ...groups.flatMap(group => group.themes).filter(id => pageThemeOwners[id] === id)];

function Swatches({ id, mode }: { id: string | null; mode: ThemeMode }) {
  const tokens = id ? catalogThemes[id].modes[mode].tokens : null;
  return <span className="theme-swatches" aria-hidden="true">{['--background', '--primary', '--foreground'].map(token => <i key={token} style={{ background: tokens?.[token] ?? `var(${token})` }} />)}</span>;
}

export function PageThemePicker({ mode, value, onChange }: { mode: ThemeMode; value: string | null; onChange: (id: string | null) => void }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const container = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const paletteId = value ? pageThemeOwners[value] : null;
  const title = value ? pageThemeOwners[value] === value ? catalogThemes[value].title : `${catalogThemes[value].title} · Same palette as ${catalogThemes[pageThemeOwners[value]].title}` : 'Eidova default';
  const visible = groups.map(group => ({ ...group, themes: group.themes.filter(id => `${catalogThemes[id].title} ${group.title}`.toLowerCase().includes(query.trim().toLowerCase())) })).filter(group => group.themes.length);

  useLayoutEffect(() => {
    if (open) search.current?.focus({ preventScroll: true });
    const header = document.querySelector<HTMLElement>('.site-header');
    const fit = () => {
      if (header) document.documentElement.style.scrollPaddingTop = header.getBoundingClientRect().height + 16 + 'px';
      const panel = container.current?.querySelector<HTMLElement>('.page-theme-menu');
      if (panel) panel.style.maxHeight = Math.max(0, innerHeight - panel.getBoundingClientRect().top - parseFloat(getComputedStyle(panel).paddingBottom)) + 'px';
    };
    fit();
    const resize = new ResizeObserver(fit);
    if (container.current) resize.observe(container.current);
    if (header) resize.observe(header);
    window.addEventListener('resize', fit);
    if (open) window.addEventListener('scroll', fit, { passive: true });
    const dismiss = (event: PointerEvent) => {
      if (!container.current?.contains(event.target as Node)) setOpen(false);
    };
    if (open) window.addEventListener('pointerdown', dismiss);
    return () => {
      window.removeEventListener('pointerdown', dismiss);
      window.removeEventListener('resize', fit);
      window.removeEventListener('scroll', fit);
      resize.disconnect();
      document.documentElement.style.removeProperty('scroll-padding-top');
    };
  }, [open]);

  function close() {
    setOpen(false);
    trigger.current?.focus({ preventScroll: true });
  }
  function choose(id: string | null) { onChange(id); close(); }
  function step(direction: number) {
    const index = themeIds.indexOf(paletteId);
    onChange(themeIds[(index + direction + themeIds.length) % themeIds.length]);
  }

  return <div ref={container} className="page-theme-picker" data-mode={mode} onBlur={event => { if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget as Node)) setOpen(false); }} onKeyDown={event => { if (event.key === 'Escape' && open) { event.preventDefault(); close(); } }}>
    <div className="page-theme-picker-inner">
      <div className="theme-picker-controls">
        <div className="theme-slider-heading"><span>Theme</span><Button ref={trigger} variant="ghost" className="theme-picker-trigger" aria-label={'Choose page theme: ' + title} aria-haspopup="dialog" aria-expanded={open} aria-controls="page-theme-menu" onClick={() => { setQuery(''); setOpen(current => !current); }}>
          <span>{title}</span><ChevronDown aria-hidden="true" />
        </Button></div>
        <div className="theme-slider-controls" role="group" aria-label="Compare page themes">
          <Button variant="ghost" aria-label="Previous page theme" onClick={() => step(-1)}><ChevronLeft aria-hidden="true" /></Button>
          <Input className="theme-slider" type="range" min={0} max={themeIds.length - 1} step={1} value={themeIds.indexOf(paletteId)} aria-label="Page theme" aria-valuetext={title} onChange={event => onChange(themeIds[event.currentTarget.valueAsNumber])} />
          <Button variant="ghost" aria-label="Next page theme" onClick={() => step(1)}><ChevronRight aria-hidden="true" /></Button>
        </div>
      </div>
    </div>
        <p className="sr-only" role="status">Page theme: {title}</p>
        {open && <div className="page-theme-menu" id="page-theme-menu" role="dialog" aria-modal="false" aria-labelledby="page-theme-menu-title">
          <div className="theme-menu-heading"><h2 id="page-theme-menu-title">Choose a page theme</h2><Button variant="ghost" onClick={close}>Close</Button></div>
          <Input ref={search} type="search" aria-label="Search page themes" placeholder={'Search all '+Object.keys(catalogThemes).length+' themes…'} value={query} onChange={event => setQuery(event.target.value)} onKeyDown={event => { if (event.key === 'ArrowDown') { event.preventDefault(); container.current?.querySelector<HTMLButtonElement>('.theme-choice:not(.theme-default-choice)')?.focus(); } }} />
          <div className="theme-menu-options" onKeyDown={event => {
            if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
            const options = [...event.currentTarget.querySelectorAll<HTMLButtonElement>('.theme-choice')];
            const index = options.indexOf(event.target as HTMLButtonElement);
            if (index < 0) return;
            event.preventDefault();
            const next = event.key === 'Home' ? 0 : event.key === 'End' ? options.length - 1 : (index + (event.key === 'ArrowDown' ? 1 : options.length - 1)) % options.length;
            options[next].focus();
          }}>
            <Button variant="ghost" className="theme-choice theme-default-choice" aria-pressed={!paletteId} onClick={() => choose(null)}><Swatches id={null} mode={mode} /><span>Eidova default</span>{!paletteId && <span className="theme-current">Current</span>}</Button>
            {visible.map(group => <section key={group.id} aria-labelledby={'theme-group-' + group.id}><h3 id={'theme-group-' + group.id}>{group.title}</h3>{group.themes.map(id => <Button key={id} variant="ghost" className="theme-choice" aria-label={'Apply page theme: ' + catalogThemes[id].title} aria-pressed={value === id} onClick={() => choose(id)}><Swatches id={id} mode={mode} /><span>{catalogThemes[id].title}</span>{value === id && <span className="theme-current">Current</span>}</Button>)}</section>)}
            {!visible.length && <p className="theme-picker-empty" role="status">No matching themes. Try another name.</p>}
          </div>
        </div>}
  </div>;
}
