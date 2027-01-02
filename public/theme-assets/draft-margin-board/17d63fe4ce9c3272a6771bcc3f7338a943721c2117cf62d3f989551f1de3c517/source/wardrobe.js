const rail = document.querySelector('#rail');
const initial = [...rail.children];
const rack = document.querySelector('#location');
const note = document.querySelector('#note');
const earlier = document.querySelector('#earlier');
const later = document.querySelector('#later');
const file = document.querySelector('#file');
const state = document.querySelector('#state');
let current = rail.querySelector('.look');

function select(look) {
  current.setAttribute('aria-pressed', 'false');
  current = look;
  current.setAttribute('aria-pressed', 'true');
  const place = [...rail.children].indexOf(look.parentElement) + 1;
  document.querySelector('#active').textContent = `${place} of ${initial.length}, ${look.querySelector('strong').textContent}`;
  rack.value = look.querySelector('.rack').textContent;
  note.value = look.dataset.note;
  earlier.disabled = place === 1;
  later.disabled = place === initial.length;
}

function edited() {
  state.textContent = file.hidden ? 'Draft in this tab.' : 'Unsaved edits. The download still holds your last save.';
}

function reorder(items) {
  rail.replaceChildren(...items);
  items.forEach((item, i) => item.querySelector('.number').textContent = String(i + 1));
  select(current);
  current.focus({ preventScroll: true });
  current.scrollIntoView({ block: 'nearest' });
  edited();
}

function swap(look, target) {
  const items = [...rail.children];
  const from = items.indexOf(look.parentElement);
  const to = items.indexOf(target);
  if (to < 0 || from === to) return;
  [items[from], items[to]] = [items[to], items[from]];
  select(look);
  reorder(items);
}

earlier.addEventListener('click', () => swap(current, current.parentElement.previousElementSibling));
later.addEventListener('click', () => swap(current, current.parentElement.nextElementSibling));
document.querySelector('#reset').addEventListener('click', () => reorder(initial));
rail.addEventListener('click', event => {
  const look = event.target.closest('.look');
  if (look) select(look);
});
rail.addEventListener('keydown', event => {
  if (!event.key.startsWith('Arrow') || event.altKey || event.ctrlKey || event.metaKey) return;
  const look = event.target.closest('.look');
  if (!look) return;
  event.preventDefault();
  const forward = event.key === 'ArrowRight' || event.key === 'ArrowDown';
  swap(look, forward ? look.parentElement.nextElementSibling : look.parentElement.previousElementSibling);
});

let drag;
rail.addEventListener('pointerdown', event => {
  const look = event.target.closest('.look');
  if (!look || !event.isPrimary || event.button !== 0 || drag) return;
  look.setPointerCapture(event.pointerId);
  drag = { look, id: event.pointerId, x: event.clientX, y: event.clientY };
});
rail.addEventListener('pointermove', event => {
  if (drag?.id !== event.pointerId) return;
  const x = event.clientX - drag.x;
  const y = event.clientY - drag.y;
  if (!drag.moved && Math.hypot(x, y) < 6) return;
  drag.moved = true;
  drag.look.classList.add('moving');
  drag.look.style.translate = `${x}px ${y}px`;
  rail.querySelector('.target')?.classList.remove('target');
  document.elementFromPoint(event.clientX, event.clientY)?.closest('#rail li')?.classList.add('target');
});
function finish(event) {
  if (drag?.id !== event.pointerId) return;
  const { look, moved } = drag;
  drag = undefined;
  if (!moved) return;
  const target = document.elementFromPoint(event.clientX, event.clientY)?.closest('#rail li');
  rail.querySelector('.target')?.classList.remove('target');
  look.classList.remove('moving');
  look.style.removeProperty('translate');
  if (event.type === 'pointerup' && target) swap(look, target);
}
rail.addEventListener('pointerup', finish);
rail.addEventListener('pointercancel', finish);
rail.addEventListener('lostpointercapture', finish);

rack.addEventListener('change', () => {
  current.querySelector('.rack').textContent = rack.value;
  edited();
});
note.addEventListener('input', () => {
  current.dataset.note = note.value;
  edited();
});
document.querySelector('#save').addEventListener('click', () => {
  const lines = ['The Night Ferry — costume running order'];
  for (const look of rail.querySelectorAll('.look')) {
    lines.push('', `${look.querySelector('.number').textContent}. ${look.querySelector('strong').textContent}`,
      look.querySelector('.rack').textContent, look.dataset.note);
  }
  const text = lines.join('\n');
  document.querySelector('#preview pre').textContent = text;
  document.querySelector('#preview').hidden = false;
  file.href = `data:text/plain;charset=utf-8,${encodeURIComponent(text)}`;
  file.hidden = false;
  state.textContent = 'Saved in this tab. Your copy is ready to download.';
});
document.querySelector('#paper').addEventListener('click', event => {
  const light = document.documentElement.dataset.mode === 'dark';
  document.documentElement.dataset.mode = light ? 'light' : 'dark';
  event.currentTarget.setAttribute('aria-pressed', String(light));
});
select(current);
