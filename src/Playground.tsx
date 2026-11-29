import { useEffect, useMemo, useRef, useState } from 'react';
import { Monitor, Smartphone } from 'lucide-react';
import { Button } from './components/ui/button';
import { PageThemePicker } from './PageThemePicker';
import { catalogThemes, type ThemeMode } from './theme';
import { renderPlaygroundHtml } from './playground-model';
import { loadThemeFonts, type ThemeFonts } from './theme-fonts';
import './playground.css';

export function Playground({ mode, themeId, onThemeChange }: { mode: ThemeMode; themeId: string | null; onThemeChange: (id: string | null) => void }) {
  const [viewport, setViewport] = useState<'desktop' | 'mobile'>('desktop');
  const [previewHeight, setPreviewHeight] = useState(800);
  const [themeFonts, setThemeFonts] = useState<ThemeFonts>({ key: '', css: '' });
  const previewRef = useRef<HTMLIFrameElement>(null);
  const theme = themeId ? catalogThemes[themeId] : null;
  const palette = theme?.modes[mode];
  const tokens = palette ? { ...palette.tokens, ...palette.siteOverrides } : {};
  const fontKey = ['--font-sans', '--font-display', '--font-mono'].map(property => tokens[property] ?? '').join('|');
  useEffect(() => {
    let active = true;
    loadThemeFonts(tokens).then(fonts => {
      if (active) setThemeFonts(fonts);
    }).catch(() => {
      if (active) setThemeFonts({ key: '', css: '' });
    });
    return () => { active = false; };
  }, [fontKey]);
  const previewSource = useMemo(() => renderPlaygroundHtml({
    mode,
    themeName: theme?.title ?? 'Eidova default',
    tokens,
    license: theme?.license,
    fonts: themeFonts,
  }), [mode, theme, palette, themeFonts]);

  useEffect(() => {
    let dialogScrollPosition: { top: number; left: number } | null = null;
    const handlePreviewMessage = (event: MessageEvent) => {
      if (event.source !== previewRef.current?.contentWindow) return;
      if (event.data?.type === 'eidova-preview-height' && Number.isFinite(event.data.height)) {
        setPreviewHeight(Math.max(320, Math.min(10000, Math.ceil(event.data.height))));
      } else if (event.data?.type === 'eidova-preview-dialog-open') {
        dialogScrollPosition = { top: window.scrollY, left: window.scrollX };
        previewRef.current?.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });
      } else if (event.data?.type === 'eidova-preview-dialog-close' && dialogScrollPosition) {
        window.scrollTo({ ...dialogScrollPosition, behavior: 'instant' });
        dialogScrollPosition = null;
      }
    };
    window.addEventListener('message', handlePreviewMessage);
    return () => window.removeEventListener('message', handlePreviewMessage);
  }, []);

  return <section className="playground" id="playground" aria-labelledby="pg-heading">
    <div className="pg-intro"><h1 id="pg-heading">Try the components.</h1><p>Choose a theme here, then try the controls below.</p></div>
    <div className="pg-toolbar">
      <PageThemePicker mode={mode} value={themeId} onChange={onThemeChange} />
      <div className="pg-tools">
        <div className="pg-segment" role="group" aria-label="Preview width"><Button variant="ghost" type="button" aria-label="Desktop" title="Desktop preview" aria-pressed={viewport === 'desktop'} onClick={() => setViewport('desktop')}><Monitor size={16} aria-hidden="true"/><span>Desktop</span></Button><Button variant="ghost" type="button" aria-label="Mobile" title="Mobile preview" aria-pressed={viewport === 'mobile'} onClick={() => setViewport('mobile')}><Smartphone size={16} aria-hidden="true"/><span>Mobile</span></Button></div>
      </div>
    </div>
    <p className="pg-preview-label">8 interactive components</p>
    <div className={'pg-preview-stage ' + (viewport === 'mobile' ? 'pg-preview-mobile' : '')}>{/* Remount srcDoc changes so tryouts do not add browser history entries. */}<iframe key={previewSource} ref={previewRef} className="pg-preview" title="Interactive component preview" srcDoc={previewSource} sandbox="allow-scripts" style={{ height: previewHeight }}/></div>
  </section>;
}
