const appearance = matchMedia('(prefers-color-scheme: dark)');
function setMode() {
  const mode = new URLSearchParams(location.search).get('mode');
  document.documentElement.dataset.mode = ['light', 'dark'].includes(mode) ? mode : appearance.matches ? 'dark' : 'light';
}
setMode();
appearance.addEventListener('change', setMode);

const trips = {
  mill: { gate: 'A', board: '09:20', back: '11:30', activity: 'Ink a pearwood block with the mill printers and pull a river scene by hand.' },
  salt: { gate: 'B', board: '11:50', back: '14:00', activity: 'Carve a shoal of fish into soft lino and print a concertina book at the old salt works.' },
  bell: { gate: 'A', board: '14:20', back: '16:30', activity: 'Draw the bell tower on a drypoint plate and turn the wheel of the harbour press.' },
};
const departures = [...document.querySelectorAll('input[name="trip"]')];
const save = document.querySelector('#save');
const wallet = document.querySelector('#saved');
const saved = new Set();

function crossing(input) {
  const label = input.closest('label');
  return { ...trips[input.value], tone: label.dataset.tone, stop: label.querySelector('span').textContent,
    depart: label.querySelector('time').textContent };
}

function showTrip() {
  const selected = departures.find(input => input.checked);
  const trip = crossing(selected);
  document.querySelector('.pass').dataset.tone = trip.tone;
  document.querySelector('#berth').textContent = `Gate ${trip.gate}`;
  for (const key of ['stop', 'activity', 'board', 'depart', 'back']) {
    document.getElementById(key).textContent = trip[key];
  }
  save.textContent = saved.has(selected) ? 'Remove from wallet' : 'Add to wallet';
}

function toggle(input, fromWallet = false) {
  const removed = saved.delete(input);
  if (!removed) saved.add(input);
  const current = crossing(input);
  showTrip();
  document.querySelector('#count').textContent = saved.size;
  document.querySelector('#status').textContent = `${current.stop} ${removed ? 'removed' : 'added'}. ${saved.size || 'No'} ${saved.size === 1 ? 'crossing' : 'crossings'} saved.`;
  const index = [...wallet.children].findIndex(row => row.contains(document.activeElement));
  wallet.replaceChildren();
  for (const item of departures.filter(radio => saved.has(radio))) {
    const { tone, stop, gate, board, depart, back } = crossing(item);
    const row = document.createElement('li');
    row.dataset.tone = tone;
    const heading = document.createElement('strong');
    heading.textContent = `${depart}  ${stop}`;
    const detail = document.createElement('span');
    detail.textContent = `Gate ${gate} by ${board}. Back at ${back}.`;
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.textContent = 'Remove';
    remove.setAttribute('aria-label', `Remove ${stop}`);
    remove.addEventListener('click', () => toggle(item, true));
    row.append(heading, detail, remove);
    wallet.append(row);
  }
  if (fromWallet) (wallet.children[index]?.lastElementChild ?? wallet.lastElementChild?.lastElementChild ?? save).focus();
}

document.querySelector('fieldset').addEventListener('change', showTrip);
save.addEventListener('click', () => toggle(departures.find(input => input.checked)));
showTrip();
save.hidden = false;
