import { SiteHeader, SiteFooter } from './SiteLayout';
import { ResourceLibrary } from './ResourceLibrary';
import { useAppearance } from './theme';

export function Resources() {
  const { theme, toggleTheme } = useAppearance();
  return <><a className="skip-link" href="#main">Skip to resources</a><SiteHeader theme={theme} onToggleTheme={toggleTheme} />
    <main id="main" className="resources-main" tabIndex={-1}><ResourceLibrary all /></main><SiteFooter /></>;
}
