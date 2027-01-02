const keys = [...document.querySelectorAll('.lot button')];
const moves = [];
const undo = document.querySelector('#undo');
const log = document.querySelector('ol');
const occupied = new Set([1, 3, 6, 8, 11]);
function refresh() {
  keys.forEach((key, index) => {
    const bay = index + 1;
    const isOccupied = occupied.has(bay);
    key.setAttribute('aria-pressed', isOccupied);
    key.setAttribute('aria-label', `Bay ${String(bay).padStart(2, '0')} ${isOccupied ? 'occupied; activate to mark departure' : 'free; activate to mark arrival'}`);
  });
  document.querySelector('#free').textContent = keys.length - occupied.size;
  undo.disabled = !moves.length;
  document.querySelector('#empty').hidden = moves.length > 0;
}
function toggle(bay) {
  if (!occupied.delete(bay)) occupied.add(bay);
}
keys.forEach((key, i) => key.addEventListener('click', () => {
  const bay = i + 1;
  toggle(bay);
  moves.push(bay);
  const entry = document.createElement('li');
  entry.value = moves.length;
  entry.textContent = 'Bay ' + bay + (occupied.has(bay) ? ' arrived' : ' departed');
  log.prepend(entry);
  log.scrollTop = 0;
  refresh();
}));
undo.addEventListener('click', () => {
  if (!moves.length) return;
  const bay = moves.pop();
  toggle(bay);
  log.firstElementChild.remove();
  refresh();
  if (undo.disabled) keys[bay - 1].focus();
});
refresh();
