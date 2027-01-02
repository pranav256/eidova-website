const entries = [...document.querySelectorAll('.entry')];
const filter = document.querySelector('#article-filter');
const filterStatus = document.querySelector('#filter-status');
const filterForm = document.querySelector('#filter-form');

function applyFilter(commit = false) {
  let count = 0;
  for (const entry of entries) {
    const visible = filter.value === 'all' || entry.dataset.type === filter.value;
    entry.hidden = !visible;
    if (visible) count += 1;
  }
  filterStatus.textContent = `${count} ${count === 1 ? 'piece' : 'pieces'} shown`;
  if (commit) {
    const url = new URL(window.location.href);
    if (filter.value === 'all') url.searchParams.delete('type');
    else url.searchParams.set('type', filter.value);
    window.history[commit === 'replace' ? 'replaceState' : 'pushState']({}, '', `${url.pathname}${url.search}${url.hash}`);
  }
}

filterForm.addEventListener('submit', event => {
  event.preventDefault();
  applyFilter(true);
});

const initialFilter = new URL(window.location.href).searchParams.get('type');
const filterTypes = ['all', 'essay', 'field-note', 'practice'];
filter.value = filterTypes.includes(initialFilter) ? initialFilter : 'all';
applyFilter();

window.addEventListener('popstate', () => {
  const value = new URL(window.location.href).searchParams.get('type');
  filter.value = filterTypes.includes(value) ? value : 'all';
  applyFilter();
  restoreRoute();
  revealArticle(location.hash.slice(1));
});

for (const entry of entries) {
  entry.addEventListener('toggle', () => {
    entry.querySelector('.entry-open').textContent = entry.open ? 'Close −' : 'Read +';
  });
}

const pieces = {
  lead: { id: 'lead-essay', title: 'A sentence has more than one way home', minutes: 8 },
  articles: { id: 'articles', title: 'The small distance between a and the', minutes: 4 },
  rooms: { id: 'three-rooms', title: 'Give a sentence three different rooms', minutes: 6 },
  silence: { id: 'silence', title: 'Let the silence keep its place', minutes: 7 },
  voices: { id: 'two-voices', title: 'A page with two voices', minutes: 3 },
  reader: { id: 'next-reader', title: 'Write a note to the next reader', minutes: 5 },
};
let currentRoute = [];

const routeForm = document.querySelector('#route-form');
routeForm.addEventListener('submit', event => {
  event.preventDefault();
  buildRoute();
  const url = new URL(window.location.href);
  url.searchParams.set('time', document.querySelector('#reading-time').value);
  url.searchParams.set('interest', document.querySelector('#reading-interest').value);
  window.history.pushState({}, '', `${url.pathname}${url.search}${url.hash}`);
  document.querySelector('#route-result').focus();
});

function buildRoute() {
  const budget = Number(document.querySelector('#reading-time').value);
  const interest = document.querySelector('#reading-interest').value;
  const order = interest === 'language' ? ['silence', 'reader', 'lead', 'voices']
    : interest === 'practice' ? ['rooms', 'articles', 'reader', 'lead']
    : ['articles', 'voices', 'lead', 'rooms', 'reader'];
  currentRoute = [];
  let total = 0;
  for (const key of order) {
    const piece = pieces[key];
    if (total + piece.minutes <= budget) {
      currentRoute.push(piece);
      total += piece.minutes;
    }
  }
  const list = document.querySelector('#route-list');
  list.replaceChildren();
  for (const piece of currentRoute) {
    const item = document.createElement('li');
    const link = document.createElement('a');
    link.href = `#${piece.id}`;
    link.textContent = `${piece.title} · ${piece.minutes} min`;
    item.append(link);
    list.append(item);
  }
  document.querySelector('#route-intro').textContent = `${currentRoute.length} pieces, about ${total} minutes. Reading times are estimates.`;
  document.querySelector('#route-text').value = readingList();
  const result = document.querySelector('#route-result');
  result.hidden = false;
  document.querySelector('#download-status').textContent = '';
}

function restoreRoute() {
  const params = new URL(window.location.href).searchParams;
  const time = params.get('time');
  const interest = params.get('interest');
  const validTime = ['10', '20', '30'].includes(time);
  const validInterest = ['observe', 'language', 'practice'].includes(interest);
  document.querySelector('#reading-time').value = validTime ? time : '10';
  document.querySelector('#reading-interest').value = validInterest ? interest : 'observe';
  if (validTime && validInterest) buildRoute();
  else document.querySelector('#route-result').hidden = true;
}

function revealArticle(id) {
  const entry = document.getElementById(id);
  if (!entry?.classList.contains('entry')) return;
  if (entry.hidden) {
    filter.value = 'all';
    applyFilter('replace');
  }
  entry.open = true;
}

document.addEventListener('click', event => {
  const link = event.target.closest?.('a[href^="#"]');
  if (link) revealArticle(link.getAttribute('href').slice(1));
});
window.addEventListener('hashchange', () => revealArticle(location.hash.slice(1)));
restoreRoute();
revealArticle(location.hash.slice(1));

function readingList() {
  return ['Between Lines: Issue 04', 'A fictional publication by Artulo.', '', ...currentRoute.map((piece, index) => `${index + 1}. ${piece.title} (${piece.minutes} min)`), '', 'Reading times are estimates. No personal data was collected.'].join('\n');
}

document.querySelector('#route-text').addEventListener('focus', event => event.target.select());

document.querySelector('#save-route').addEventListener('click', () => {
  const text = readingList();
  const focused = document.activeElement;
  let url = '';
  let link;
  let completed = false;
  try {
    url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
    link = document.createElement('a');
    link.href = url;
    link.download = 'between-lines-reading-route.txt';
    document.body.append(link);
    link.click();
    document.querySelector('#download-status').textContent = 'The reading list was prepared. Your browser controls the download. If it is blocked, select and copy the list above.';
    completed = true;
  } catch {
    document.querySelector('#download-status').textContent = 'The reading list could not be prepared. Select and copy the list above.';
    focused?.focus();
  } finally {
    link?.remove();
    if (url) {
      if (completed) setTimeout(() => URL.revokeObjectURL(url), 1000);
      else URL.revokeObjectURL(url);
    }
  }
});

filterForm.hidden = false;
routeForm.hidden = false;
