const get = id => document.getElementById(id);
const mode = matchMedia('(prefers-color-scheme: dark)');
function appearance() {
  const requested = new URLSearchParams(location.search).get('mode');
  document.body.dataset.mode = ['light','dark'].includes(requested) ? requested : mode.matches ? 'dark' : 'light';
}
mode.addEventListener('change',appearance);
appearance();

const key = 'foldline.swift.v1';
const folds = [...document.querySelectorAll('[type=checkbox]')];
const distance = get('distance');
const flights = [];
let readable = true;
try {
  const stored = localStorage.getItem(key);
  if (stored !== null) {
    const data = JSON.parse(stored);
    if (!Array.isArray(data.folds) || data.folds.length !== folds.length || !data.folds.every(x => typeof x === 'boolean') ||
        !Array.isArray(data.flights) || !data.flights.every(x => Number.isFinite(x) && x >= .1 && x <= 100 && Number.isInteger(x * 10))) throw Error('Invalid flight record');
    data.folds.forEach((done,i) => folds[i].checked = done);
    flights.push(...data.flights);
  }
} catch {
  readable = false;
  get('storage').textContent = 'Could not open your saved log. Changes will last until you reload.';
}
function save() {
  if (!readable) return;
  try {
    localStorage.setItem(key,JSON.stringify({folds:folds.map(box => box.checked),flights}));
    get('storage').textContent = 'Your fold checklist and flights are saved in this browser.';
  } catch {
    get('storage').textContent = 'Could not save the latest change. Keep this page open and try another edit to save again.';
  }
}
function progress() {
  const count = folds.filter(box => box.checked).length;
  get('progress').value = count === folds.length ? 'All four folds complete. Ready to fly.' : `${count} of 4 folds complete`;
}
folds.forEach(box => box.addEventListener('change',() => { progress(); save(); }));

function showFlights() {
  const list = get('flights');
  list.replaceChildren();
  get('best').textContent = flights.length ? `Best flight · ${Math.max(...flights).toFixed(1)} m` : 'No flights yet';
  flights.forEach((metres,i) => {
    const row = document.createElement('li');
    const button = document.createElement('button');
    button.textContent = 'Remove';
    button.setAttribute('aria-label',`Remove flight ${i+1}`);
    button.onclick = () => {
      flights.splice(i,1);
      save();
      showFlights();
      get('notice').textContent = `Removed flight ${i+1}. ${get('best').textContent}`;
      (list.children[Math.min(i,flights.length-1)]?.querySelector('button') || distance).focus();
    };
    row.append(`Flight ${i+1} · ${metres.toFixed(1)} m`,button);
    list.append(row);
  });
}
document.querySelector('form').onsubmit = event => {
  event.preventDefault();
  flights.push(distance.valueAsNumber);
  save();
  showFlights();
  get('notice').textContent = `Logged flight ${flights.length} at ${distance.valueAsNumber.toFixed(1)} metres.`;
  distance.value = '';
  distance.focus();
};
progress();
showFlights();
