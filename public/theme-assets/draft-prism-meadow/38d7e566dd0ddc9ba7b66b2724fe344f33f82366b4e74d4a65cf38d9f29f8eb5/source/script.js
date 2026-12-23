const flowers = [...document.querySelectorAll('#flowers button')];
const entries = [...document.querySelectorAll('#entries article')];
const soil = document.querySelector('#soil');
const save = document.querySelector('#save');
const saved = document.querySelector('#saved');
const storage = document.querySelector('#storage');
const feedback = document.querySelector('#feedback');
const list = new Set();
const key = 'meadow-ledger.planting-list.v1';
let selected = document.querySelector('#cone');

function storageUnavailable() {
  storage.textContent = 'Browser storage is unavailable. Changes last for this visit only.';
}

try {
  const ids = JSON.parse(localStorage.getItem(key) || '[]');
  if (Array.isArray(ids)) {
    for (const id of ids) {
      const entry = entries.find(item => item.id === id);
      if (entry) list.add(entry);
    }
  }
  storage.textContent = 'Your selections stay in this browser.';
} catch {
  storageUnavailable();
}

function labelAction() {
  save.textContent = list.has(selected) ? 'Remove from list' : 'Add to list';
}

function select(entry) {
  selected = entry;
  for (const item of entries) item.hidden = item !== entry;
  for (const button of flowers) {
    button.setAttribute('aria-pressed', String(button.getAttribute('aria-controls') === entry.id));
  }
  labelAction();
  feedback.textContent = '';
}

function filter() {
  const matches = entries.filter(entry => soil.value === 'all' || entry.dataset.soil.split(' ').includes(soil.value));
  for (const button of flowers) {
    button.hidden = !matches.some(entry => entry.id === button.getAttribute('aria-controls'));
  }
  document.querySelector('#matches').textContent = `${matches.length} of ${entries.length} flowers`;
  select(matches.includes(selected) ? selected : matches[0]);
}

function renderList() {
  saved.replaceChildren();
  document.querySelector('#count').textContent = list.size;
  document.querySelector('#empty').hidden = list.size > 0;
  for (const entry of list) {
    const name = entry.querySelector('h2').textContent;
    const item = document.createElement('li');
    const description = document.createElement('div');
    const title = document.createElement('strong');
    title.textContent = name;
    description.append(title, entry.querySelector('i').cloneNode(true), entry.querySelector('p').cloneNode(true));
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.textContent = 'Remove';
    remove.setAttribute('aria-label', `Remove ${name} from list`);
    remove.addEventListener('click', () => {
      const index = [...saved.children].indexOf(item);
      toggle(entry);
      const next = saved.children[index] || saved.lastElementChild;
      (next ? next.querySelector('button') : document.querySelector('#list a')).focus();
    });
    item.append(description, remove);
    saved.append(item);
  }
  labelAction();
}

function toggle(entry) {
  if (list.has(entry)) list.delete(entry);
  else list.add(entry);
  try {
    localStorage.setItem(key, JSON.stringify([...list].map(item => item.id)));
  } catch {
    storageUnavailable();
  }
  feedback.textContent = `${entry.querySelector('h2').textContent} ${list.has(entry) ? 'added to' : 'removed from'} your list.`;
  renderList();
}

for (const button of flowers) {
  button.addEventListener('click', () => select(document.getElementById(button.getAttribute('aria-controls'))));
}
soil.addEventListener('change', filter);
save.addEventListener('click', () => toggle(selected));
filter();
renderList();
for (const element of document.querySelectorAll('#filter,#flowers,#save,#list,.list-link')) element.hidden = false;
