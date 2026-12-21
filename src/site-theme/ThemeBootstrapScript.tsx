import { defaultThemeId, themeSelectionKey } from '../lib/theme-selection';

// Resolve remembered choices in the URL before painting instead of changing hydrated HTML.
const bootstrap = `try{
  const raw=localStorage.getItem(${JSON.stringify(themeSelectionKey)});
  const s=raw&&raw.length<=512&&JSON.parse(raw);
  if(s&&s.version===1&&['system','light','dark'].includes(s.appearance)&&
    (s.themeId===null||typeof s.themeId==='string'&&/^[a-z0-9][a-z0-9_-]{0,80}$/.test(s.themeId))){
    const u=new URL(location.href);
    if(!u.searchParams.has('theme'))u.searchParams.set('theme',s.themeId||${JSON.stringify(defaultThemeId)});
    if(!u.searchParams.has('mode'))u.searchParams.set('mode',s.appearance);
    if(u.href!==location.href)location.replace(u.pathname+u.search+u.hash);
  }
}catch{}`;

export function ThemeBootstrapScript({ nonce }: { nonce?: string }) {
  return <script nonce={nonce} dangerouslySetInnerHTML={{ __html: bootstrap }} />;
}
