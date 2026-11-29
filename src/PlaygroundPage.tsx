import { Playground } from './Playground';
import { SiteHeader, SiteFooter } from './SiteLayout';
import { useAppearance } from './theme';

export function PlaygroundPage() {
  const { theme, toggleTheme, pageTheme, selectPageTheme } = useAppearance();
  return <><a className="skip-link" href="#main">Skip to playground</a><SiteHeader theme={theme} onToggleTheme={toggleTheme} /><main id="main" className="workspace-main" tabIndex={-1}><Playground mode={theme} themeId={pageTheme} onThemeChange={selectPageTheme} /></main><SiteFooter /></>;
}
