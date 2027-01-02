const preference = matchMedia('(prefers-color-scheme: dark)');
function applyMode() {
  const mode = new URLSearchParams(location.search).get('mode');
  document.documentElement.dataset.mode = ['dark', 'light'].includes(mode) ? mode : preference.matches ? 'dark' : 'light';
}
preference.addEventListener('change', applyMode);
applyMode();

const pieces = [
  [ ['Tufted','#b6c8ff','M114 121V53L88 9L156 31Q180 25 204 31L272 9L246 53V121Z'], ['Horned','#ffc4d2','M114 121Q80 64 132 40L143 5L162 34H198L217 5L228 40Q280 64 246 121Z'], ['Round','#d7df99','M114 121Q56 15 180 15T246 121Z'] ],
  [ ['button','#ffcd8c','M114 0H246L317 73L289 94L249 72L238 120H122L111 72L71 94L43 73Z'], ['wing','#b1e3cf','M114 0H246Q363 0 328 85L254 60L238 120H122L106 60L32 85Q-3 0 114 0Z'], ['puff','#e8bdff','M114 0H246Q327 80 238 120H122Q33 80 114 0Z'] ],
  [ ['stomper','#b1e3cf','M122 0H238V46Q322 54 291 99H190V34H170V99H69Q38 54 122 46Z'], ['skipper','#b6c8ff','M122 0H238L256 57L297 83L273 107L210 78L190 28H170L150 78L87 107L63 83L104 57Z'], ['slider','#ffc4d2','M122 0H238Q205 75 304 42Q269 116 130 94Q72 72 122 0Z'] ]
];
const details = [
  '<circle cx="147" cy="64" r="9"/><circle cx="213" cy="64" r="9"/><path d="M162 86Q180 102 198 86" fill="none" stroke="#191919" stroke-width="5"/>',
  '<circle cx="180" cy="32" r="10"/><circle cx="180" cy="62" r="10"/><circle cx="180" cy="92" r="10"/>',
  '<ellipse cx="180" cy="112" rx="130" ry="5" opacity=".25"/>'
];
const labels = ['Head','Coat','Feet'];
const slots = labels.map((label,i) => {
  const row = document.createElement('div');
  row.className = 'strip';
  row.innerHTML = '<svg role="img" viewBox="0 0 360 120" preserveAspectRatio="none"></svg><div><button aria-label="Next '+label.toLowerCase()+'">'+label+' →</button><button aria-label="Lock '+label.toLowerCase()+'">Lock</button></div>';
  document.querySelector('#pieces').append(row);
  const [turn,lock] = row.querySelectorAll('button');
  const slot = {index:i,locked:false,turn,lock,art:row.querySelector('svg')};
  turn.onclick = () => {slot.index = (slot.index+1)%3; draw();};
  lock.onclick = () => {slot.locked = !slot.locked; draw();};
  return slot;
});
const shuffle = document.querySelector('#shuffle');
function draw() {
  const names = slots.map(({index,locked,art,turn,lock},i) => {
    const [name,paper,path] = pieces[i][index];
    art.style.background = paper;
    art.setAttribute('aria-label',name+' '+labels[i]);
    art.innerHTML = '<path d="'+path+'" stroke="#191919" stroke-width="4" fill="#fff9df"/>'+details[i];
    turn.disabled = locked;
    lock.setAttribute('aria-pressed',String(locked));
    lock.textContent = locked ? 'Locked' : 'Lock';
    return name;
  });
  shuffle.disabled = slots.every(s => s.locked);
  document.querySelector('h2').textContent = names.join(' ');
}
shuffle.onclick = () => {
  for (const s of slots) if (!s.locked) s.index = (s.index+1+Math.floor(Math.random()*2))%3;
  draw();
};
document.querySelector('#reset').onclick = () => {
  slots.forEach((s,i) => { s.index=i; s.locked=false; });
  draw();
};
draw();
