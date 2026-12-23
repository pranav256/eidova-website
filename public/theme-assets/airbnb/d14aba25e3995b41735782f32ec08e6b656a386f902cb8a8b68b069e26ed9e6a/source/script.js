const byId = id => document.getElementById(id);
const distance = byId('distance');
const level = byId('level');
const ways = document.querySelectorAll('input[name="way"]');
const links = [...document.querySelectorAll('nav a')];
const articles = [...document.querySelectorAll('article')];
const selected = () => articles.find(article => !article.hidden);

function render(requested) {
  const short = distance.value === 'short';
  const lane = level.checked || (!short && ways[1].checked);
  ways[0].checked = !lane;
  ways[1].checked = lane;
  ways[0].disabled = level.checked;
  ways[1].disabled = short;
  byId('constraint').hidden = !short && !level.checked;
  byId('constraint').textContent = short
    ? 'Weaver Lane exceeds 1 km. Clear the distance filter to use it.'
    : 'The direct path has steps. Clear “No steps” to use it.';
  byId('stairs-leg').hidden = lane;
  byId('lane-leg').hidden = !lane;
  const summary = lane ? '1,060 m · 22 min · No steps' : '900 m · 18 min · 12 steps';
  byId('bell-summary').textContent = summary;
  byId('bell-facts').textContent = `Rafter Hill · ${summary}`;
  byId('bell-surface').textContent = lane ? 'Paving · Via Weaver Lane' : 'Paving · Steps on the direct path';

  const matches = articles.filter(article => !short || article.id === 'tide-marks' || (article.id === 'bell-cut' && !lane));
  const active = matches.find(article => article.id === requested) || matches[0];
  articles.forEach((article, index) => {
    article.hidden = article !== active;
    links[index].hidden = !matches.includes(article);
    if (article === active) links[index].setAttribute('aria-current', 'location');
    else links[index].removeAttribute('aria-current');
  });
  byId('count').textContent = `${matches.length} ${matches.length === 1 ? 'walk' : 'walks'}`;
  byId('clear').disabled = !short && !level.checked;
}

function update(requested = selected().id) {
  render(requested);
  const flags = new URLSearchParams();
  if (distance.value === 'short') flags.set('km', '1');
  if (level.checked) flags.set('steps', '0');
  else if (ways[1].checked) flags.set('via', 'lane');
  const fragment = `#${selected().id}${flags.size ? '?' + flags : ''}`;
  if (location.hash !== fragment) history.pushState(null, '', fragment);
}

function restore() {
  const [id, query] = location.hash.slice(1).split('?');
  const flags = new URLSearchParams(query);
  distance.value = flags.get('km') === '1' ? 'short' : 'all';
  level.checked = flags.get('steps') === '0';
  ways[1].checked = flags.get('via') === 'lane';
  render(id);
}

for (const link of links) {
  link.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    update(link.hash.slice(1));
    const article = selected();
    article.focus({ preventScroll: true });
    article.scrollIntoView({ block: 'start' });
  });
}

for (const link of document.querySelectorAll('a[href="#walks"], a[href="#guide"]')) {
  link.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const target = byId(link.hash.slice(1));
    target.focus({ preventScroll: true });
    target.scrollIntoView();
  });
}

for (const input of [distance, level, ...ways]) input.addEventListener('change', () => update());
byId('clear').addEventListener('click', () => {
  distance.value = 'all';
  level.checked = false;
  ways[0].checked = true;
  update();
  distance.focus();
});
const printButton = byId('print');
const downloadButton = byId('download');
const modalBlocked = window.origin === 'null' && location.protocol !== 'file:';
let directionsUrl;
function directionsText(article) {
  const copy = article.cloneNode(true);
  copy.querySelectorAll('[hidden], fieldset, #constraint').forEach(item => item.remove());
  copy.querySelectorAll('li strong').forEach(stop => stop.after('\n'));
  const lines = [...copy.querySelectorAll('h2, h3, p, li')]
    .map(item => item.textContent.trim())
    .filter(Boolean);
  return `${lines.join('\n\n')}\n\nMerewick is fictional. Use local maps for real journeys.\n`;
}
function downloadDirections() {
  const article = selected();
  const text = directionsText(article);
  const link = document.createElement('a');
  if (directionsUrl) URL.revokeObjectURL(directionsUrl);
  directionsUrl = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
  link.href = directionsUrl;
  link.download = `${article.id}-walk-directions.txt`;
  link.click();
}
window.addEventListener('pagehide', () => { if (directionsUrl) URL.revokeObjectURL(directionsUrl); });
printButton.addEventListener('click', () => window.print());
downloadButton.addEventListener('click', downloadDirections);
window.addEventListener('popstate', restore);
restore();
document.querySelector('.filters').hidden = false;
document.querySelector('fieldset').hidden = false;
printButton.hidden = modalBlocked;
downloadButton.hidden = false;
