const media = matchMedia('(prefers-color-scheme: dark)');
function appearance() {
  const mode = new URLSearchParams(location.search).get('mode');
  document.documentElement.dataset.mode = ['light','dark'].includes(mode) ? mode : media.matches ? 'dark' : 'light';
}
appearance();
media.addEventListener('change', appearance);

const filters = document.querySelector('.filters');
filters.hidden = false;
for (const filter of filters.children) {
  filter.addEventListener('click', () => {
    for (const button of filters.children) button.setAttribute('aria-pressed', button === filter);
    for (const night of document.querySelectorAll('.night')) {
      night.hidden = filter.dataset.day !== 'all' && filter.dataset.day !== night.id;
    }
  });
}

const list = document.querySelector('#list');
const save = document.querySelector('#save');
const summary = document.querySelector('#summary');
const empty = summary.textContent;
const shows = [...document.querySelectorAll('article')];

function updatePlan() {
  const selected = shows.filter(show => show.querySelector('[aria-pressed="true"]'));
  const lines = selected.map(show => {
    const night = show.closest('.night').querySelector('h3').textContent;
    return `${night}, ${show.querySelector('time').textContent} — ${show.querySelector('h4').textContent} / ${show.querySelector('small').textContent}`;
  });
  list.replaceChildren(...lines.map(line => {
    const item = document.createElement('li');
    item.textContent = line;
    return item;
  }));
  document.querySelector('#count').textContent = lines.length;
  summary.textContent = lines.length ? `${lines.length} ${lines.length === 1 ? 'show' : 'shows'} in your plan.` : empty;
  save.hidden = !lines.length;
  if (lines.length) {
    const text = ['Sideways 2027 at the Lido', 'Baths Walk, East Mere', '', ...lines, '', 'Personal schedule only. Seats are unreserved.'].join('\n');
    save.href = `data:text/plain;charset=utf-8,${encodeURIComponent(text)}`;
  } else {
    save.removeAttribute('href');
  }
}

for (const show of shows) {
  const button = document.createElement('button');
  const title = show.querySelector('h4').textContent;
  button.setAttribute('aria-pressed', 'false');
  button.setAttribute('aria-label', `Add to plan: ${title}`);
  button.textContent = 'Add to plan';
  button.addEventListener('click', () => {
    const adding = button.getAttribute('aria-pressed') === 'false';
    button.setAttribute('aria-pressed', adding);
    button.setAttribute('aria-label', adding ? `Remove from plan: ${title}` : `Add to plan: ${title}`);
    button.textContent = adding ? 'Remove' : 'Add to plan';
    updatePlan();
  });
  show.append(button);
}
