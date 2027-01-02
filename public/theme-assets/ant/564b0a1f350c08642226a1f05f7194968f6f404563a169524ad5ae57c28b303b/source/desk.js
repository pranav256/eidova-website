const byId = id => document.getElementById(id);
const kits = {
  A1: { parts: ['Recorder', 'Wind cover', 'Memory card'] },
  A2: { parts: ['Printer', 'Power adapter', 'Tape cassette'], borrower: 'Green 08' },
  A3: { parts: ['Meter', 'Diffuser cap', 'Pouch'] },
  B1: { parts: ['Press', 'Two boards', 'Felt pad'] },
  B2: { parts: ['Camera', 'USB cable', 'Copy mat'], missing: ['Copy mat'] },
  B3: { parts: ['Winder', 'Thread guide', 'Clamp'], borrower: 'Ochre 31' }
};
const rows = [...document.querySelectorAll('[data-bay]')];
const form = byId('loan');
const member = byId('member');
const query = byId('query');
const filter = byId('filter');
const state = kit => kit.missing ? 'On hold' : kit.borrower ? 'On loan' : 'Ready';
let selected;

function showRows() {
  const term = query.value.trim().toLowerCase();
  for (const row of rows) {
    const kit = kits[row.dataset.bay];
    const status = state(kit);
    row.lastElementChild.textContent = status;
    row.setAttribute('aria-pressed', String(kit === selected));
    row.parentElement.hidden = !kit.name.toLowerCase().includes(term) || (filter.selectedIndex > 0 && filter.value !== status);
  }
  byId('empty').hidden = rows.some(row => !row.parentElement.hidden);
}

function missingParts() {
  return selected.parts.filter((_, index) => !byId('pieces').children[index].firstChild.checked);
}

function action() {
  if (selected.borrower) return missingParts().length ? 'Return to hold shelf' : 'Return to rack';
  return selected.missing ? 'Release to rack' : 'Lend kit';
}

function updateAction() {
  const button = byId('submit');
  button.textContent = action();
  button.disabled = Boolean(selected.borrower && missingParts().length === selected.parts.length);
}

function selectKit(kit, message = '') {
  selected = kit;
  showRows();
  byId('kit').textContent = kit.name;
  const map = document.querySelector('figure img');
  map.src = `cabinet.svg#${kit.bay}`;
  map.alt = `Bay ${kit.bay}, ${kit.bay[0] === 'A' ? 'top' : 'bottom'} row, position ${kit.bay[1]} from left`;
  byId('notice').textContent = message;
  const lending = state(kit) === 'Ready';
  member.disabled = !lending;
  byId('memberField').hidden = !lending;
  member.value = kit.tag || '';
  byId('instructions').textContent = lending ? 'Due at closing today. Check all pieces before handing over.'
    : kit.borrower ? `Out with ${kit.borrower} until closing today. Check at least one returned piece. Incomplete kits go on hold.`
    : `Hold shelf. Missing ${kit.missing.join(', ')}. Check every piece before release.`;
  byId('legend').textContent = kit.borrower ? 'Pieces returned' : 'Pieces present';
  byId('pieces').replaceChildren(...kit.parts.map(part => {
    const label = document.createElement('label');
    const box = document.createElement('input');
    box.type = 'checkbox';
    box.required = !kit.borrower;
    box.checked = kit.checked?.includes(part) || false;
    label.append(box, part);
    return label;
  }));
  updateAction();
}

for (const row of rows) {
  const bay = row.dataset.bay;
  const kit = kits[bay];
  kit.bay = bay;
  kit.name = `${bay} / ${row.childNodes[1].textContent}`;
  row.addEventListener('click', () => {
    selectKit(kit);
    byId('kit').focus();
  });
}
query.addEventListener('input', showRows);
filter.addEventListener('change', showRows);
byId('clear').addEventListener('click', () => {
  filter.selectedIndex = 0;
  query.value = '';
  showRows();
  query.focus();
});
form.addEventListener('change', () => {
  selected.tag = member.value;
  const missing = missingParts();
  selected.checked = selected.parts.filter(part => !missing.includes(part));
  updateAction();
});
form.addEventListener('submit', event => {
  event.preventDefault();
  let message;
  if (selected.borrower) {
    const missing = missingParts();
    if (missing.length === selected.parts.length) return;
    message = `Returned by ${selected.borrower}. `;
    delete selected.borrower;
    if (missing.length) {
      selected.missing = missing;
      message += `On hold for ${missing.join(', ')}.`;
    } else message += 'Ready to lend.';
  } else if (selected.missing) {
    delete selected.missing;
    message = 'All pieces accounted for. Ready to lend.';
  } else {
    selected.borrower = member.value;
    message = `Lent to ${member.value} until closing today.`;
  }
  delete selected.tag;
  delete selected.checked;
  const item = document.createElement('li');
  item.textContent = `${selected.name}. ${message}`;
  byId('log').prepend(item);
  byId('start').hidden = true;
  selectKit(selected, message);
  byId('kit').focus();
});
selectKit(kits.A1);
form.hidden = false;
