const root = document.documentElement;
const query = new URLSearchParams(location.search).get('mode');
if (['light', 'dark'].includes(query)) root.dataset.mode = query;
else {
  const system = matchMedia('(prefers-color-scheme: dark)');
  const update = () => { root.dataset.mode = system.matches ? 'dark' : 'light'; };
  system.addEventListener('change', update);
  update();
}
