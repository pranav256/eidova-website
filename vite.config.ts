import { defineConfig, loadEnv } from 'vite';
import tailwindcss from '@tailwindcss/vite';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';

const root = fileURLToPath(new URL('.', import.meta.url));
const readJson = (path: string) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));

// Homepage counts come from the shipped catalogs so they cannot drift from the library.
function siteStats() {
  const { entries } = readJson('./src/resource-catalog.json') as { entries: { category: string }[] };
  return {
    websiteThemes: entries.filter(entry => entry.category === 'Website themes').length,
    palettes: Object.keys(readJson('./src/catalog-themes.json')).length,
    tools: readJson('./src/showcase-data.json').publicTools as number,
    packages: entries.length,
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, root, '');
  const service = env.MCP_PROXY_ORIGIN || 'https://eidova-mcp.vercel.app';
  return {
    root,
    define: { __EIDOVA_STATS__: JSON.stringify(siteStats()) },
    resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
    plugins: [{
      name:'local-specimen-fonts',enforce:'pre',
      transform(source,id) {
        if(!id.replaceAll('\\','/').includes('/previews/kits/monochrome-industrial/globals.css')) return;
        // Keep the registry copy intact; the preview loads the same licensed font locally.
        return source.replace('@import url("https://fonts.googleapis.com/css2?family=Doto:wght@400;500;700&display=swap");','');
      },
    },tailwindcss()],
    build: { outDir: 'dist', emptyOutDir: true },
    server: { proxy: { '^/mcp/?$': { target: service, changeOrigin: true }, '/server.json': { target: service, changeOrigin: true }, '/api': { target: service, changeOrigin: true }, '/registry': { target: service, changeOrigin: true } } },
  };
});
