import { useEffect, useMemo, useRef, useState } from 'react';
import { Monitor, Smartphone } from 'lucide-react';
import { Button } from './components/ui/button';
import { PageThemePicker } from './PageThemePicker';
import { catalogThemes, type ThemeMode } from './theme';
import { defaultPlaygroundAppearance, renderPlaygroundHtml } from './playground-model';
import { loadPlaygroundFonts, playgroundFontKey, playgroundFonts, type LoadedPlaygroundFonts, type PlaygroundFontId } from './playground-fonts';
import './playground.css';

type FontLoadState = { key: string; status: 'loading' | 'error' } | { key: string; status: 'ready'; fonts: LoadedPlaygroundFonts };

export function Playground({ mode, themeId, onThemeChange }: { mode: ThemeMode; themeId: string | null; onThemeChange: (id: string | null) => void }) {
  const [appearance, setAppearance] = useState(defaultPlaygroundAppearance);
  const [viewport, setViewport] = useState<'desktop' | 'mobile'>('desktop');
  const [previewHeight, setPreviewHeight] = useState(800);
  const [fontLoad, setFontLoad] = useState<FontLoadState>({ key: '', status: 'loading' });
  const [fontRetry, setFontRetry] = useState(0);
  const previewRef = useRef<HTMLIFrameElement>(null);
  const theme = themeId ? catalogThemes[themeId] : null;
  const palette = theme?.modes[mode];
  const fontKey = playgroundFontKey([appearance.bodyFont, appearance.headingFont]);
  const fonts = fontLoad.key === fontKey && fontLoad.status === 'ready' ? fontLoad.fonts : null;
  const fontFailed = fontLoad.key === fontKey && fontLoad.status === 'error';
  const previewSource = useMemo(() => fonts ? renderPlaygroundHtml(appearance, {
    mode,
    themeName: theme?.title ?? 'Eidova default',
    ...(palette ? { tokens: { ...palette.tokens, ...palette.siteOverrides } } : {}),
    license: theme?.license,
    fonts,
  }) : '', [appearance, mode, theme, palette, fonts]);

  useEffect(() => {
    let active = true;
    setFontLoad({ key: fontKey, status: 'loading' });
    loadPlaygroundFonts(fontKey ? fontKey.split('|') as PlaygroundFontId[] : []).then(loaded => {
      if (active) setFontLoad({ key: fontKey, status: 'ready', fonts: loaded });
    }).catch(() => {
      if (active) setFontLoad({ key: fontKey, status: 'error' });
    });
    return () => { active = false; };
  }, [fontKey, fontRetry]);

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
    <div className="pg-intro"><h1 id="pg-heading">Try the components.</h1><p>Choose a palette here, then try the controls below.</p></div>
    <div className="pg-toolbar">
      <PageThemePicker mode={mode} value={themeId} onChange={onThemeChange} />
      <div className="pg-tools">
        <div className="pg-segment" role="group" aria-label="Preview width"><Button variant="ghost" type="button" aria-label="Desktop" title="Desktop preview" disabled={!fonts} aria-pressed={viewport === 'desktop'} onClick={() => setViewport('desktop')}><Monitor size={16} aria-hidden="true"/><span>Desktop</span></Button><Button variant="ghost" type="button" aria-label="Mobile" title="Mobile preview" disabled={!fonts} aria-pressed={viewport === 'mobile'} onClick={() => setViewport('mobile')}><Smartphone size={16} aria-hidden="true"/><span>Mobile</span></Button></div>
        <details className="pg-appearance"><summary>Fonts</summary><div className="pg-font-options"><label htmlFor="pg-body-font">Body font<select id="pg-body-font" value={appearance.bodyFont} onChange={event => setAppearance(current => ({ ...current, bodyFont: event.target.value as PlaygroundFontId }))}>{playgroundFonts.map(font => <option key={font.id} value={font.id}>{font.label}</option>)}</select></label><label htmlFor="pg-heading-font">Heading font<select id="pg-heading-font" value={appearance.headingFont} onChange={event => setAppearance(current => ({ ...current, headingFont: event.target.value as PlaygroundFontId }))}>{playgroundFonts.map(font => <option key={font.id} value={font.id}>{font.label}</option>)}</select></label><p>Only your selected font families load.</p></div></details>
      </div>
    </div>
    <p className="pg-preview-label">8 interactive components</p>
    {!fonts ? <div className="pg-loading" aria-busy={!fontFailed}><p role={fontFailed ? 'alert' : 'status'}>{fontFailed ? 'Your selected fonts could not load. Try again, or choose another font.' : 'Loading selected fonts…'}</p>{fontFailed && <Button type="button" variant="outline" onClick={() => setFontRetry(attempt => attempt + 1)}>Try loading fonts again</Button>}</div> : <div className={'pg-preview-stage ' + (viewport === 'mobile' ? 'pg-preview-mobile' : '')}>{/* Remount srcDoc changes so tryouts do not add browser history entries. */}<iframe key={previewSource} ref={previewRef} className="pg-preview" title="Interactive component preview" srcDoc={previewSource} sandbox="allow-scripts" style={{ height: previewHeight }}/></div>}
  </section>;
}
