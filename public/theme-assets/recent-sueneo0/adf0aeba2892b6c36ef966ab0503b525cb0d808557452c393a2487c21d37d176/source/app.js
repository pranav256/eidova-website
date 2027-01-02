const frames = [
  ['The last lift', 'The tips are above the bends in the wings. The outer feathers point up and out.',
    'M178 115Q146 75 104 67L31 43Q45 67 77 89L113 105Q135 127 174 135Z',
    'M31 43L69 56L61 60L81 76L63 70L78 89Q47 68 31 43Z', 'M84 77L113 89L143 110M91 85L112 94'],
  ['The upper turn', 'Both tips point steeply up. Compare them with the prints on either side.',
    'M178 115Q150 69 104 62L52 14Q55 54 89 84L114 95Q134 125 174 135Z',
    'M52 14L79 39L69 36L83 57L68 48L78 72Q54 45 52 14Z', 'M84 61L103 77L130 98M93 76L112 87'],
  ['The first push', 'The long outer feathers spread. The tips clear the bends as the wings start down.',
    'M178 114Q144 71 99 73L20 52Q47 84 82 93L112 106Q141 132 174 134Z',
    'M20 52L63 63L52 65L76 77L55 74L72 90Q43 79 20 52Z', 'M80 79L107 88L144 113M86 86L110 95'],
  ['Wings out', 'The leading edges stretch out almost straight. The tips line up with the gull’s eyes.',
    'M178 116Q131 92 95 98L8 116Q55 132 96 123L115 126Q143 137 174 134Z',
    'M8 116L54 106L43 113L73 113L50 119L68 126Q32 125 8 116Z', 'M76 112L104 109L146 121M84 118L115 116'],
  ['Below the bill', 'The wing bends sit close to eye level. The tips have dropped below the bill.',
    'M178 116Q137 100 93 119L22 183Q69 177 103 145L127 137Q153 140 174 134Z',
    'M22 183L56 152L49 165L76 151L59 167L78 164Q50 181 22 183Z', 'M76 146L103 128L144 123M84 147L111 132'],
  ['The lower turn', 'The outer feathers point towards the water. Check where the tips go next.',
    'M178 115Q133 103 101 143L55 232Q87 215 121 158L136 144Q158 141 174 134Z',
    'M55 232L78 187L74 206L97 177L88 201L102 188Q78 221 55 232Z', 'M96 169L111 147L146 124M104 171L120 148'],
  ['Folding in', 'The bends rise first. The tips trail below as the wings draw closer to the body.',
    'M178 115Q139 88 107 110L51 190Q84 179 121 133L141 130L174 135Z',
    'M51 190L77 153L72 169L92 148L84 166L98 159Q76 182 51 190Z', 'M93 141L114 120L146 116M102 144L123 125'],
  ['Opening again', 'The bends are high above the head. The long feathers fan out behind them as the tips rise.',
    'M178 115Q136 79 110 84L32 120Q69 124 113 109Q146 133 174 135Z',
    'M32 120L70 102L62 111L85 106L70 116L87 117Q53 124 32 120Z', 'M89 103L111 96L146 116M98 105L112 101']
];
const stage = document.querySelector('.stage');
const track = document.querySelector('.track');
const previous = document.querySelector('#previous');
const next = document.querySelector('#next');
const high = document.querySelector('#high');
const low = document.querySelector('#low');
const choices = document.querySelector('.choices');
const restart = document.querySelector('#restart');
const statusText = document.querySelector('[role=status]');
const number = index => String(index + 1).padStart(2, '0');
let current = 2;
let drag;

frames.forEach(([, , plume, tip, vein], index) => {
  const print = document.querySelector('#print').content.cloneNode(true);
  print.querySelector('span').textContent = number(index);
  const wing = print.querySelector('.wing');
  wing.querySelector('.plume').setAttribute('d', plume);
  wing.querySelector('.tip').setAttribute('d', tip);
  wing.querySelector('.vein').setAttribute('d', vein);
  const other = wing.cloneNode(true);
  other.setAttribute('transform', 'translate(360 0) scale(-1 1)');
  wing.after(other);
  track.append(print);
});

function show(index) {
  if (index !== current) choices.hidden = false;
  current = Math.max(0, Math.min(frames.length - 1, index));
  const [phase, note] = frames[current];
  track.style.setProperty('--index', current);
  stage.setAttribute('aria-valuenow', current + 1);
  stage.setAttribute('aria-valuetext', `Frame ${current + 1} of 8. ${phase}. ${note}`);
  document.querySelector('#count').textContent = `Frame ${number(current)} of 08`;
  document.querySelector('#phase').textContent = phase;
  document.querySelector('#description').textContent = note;
  previous.disabled = current === 0;
  next.disabled = current === frames.length - 1;
  if (choices.hidden) statusText.textContent = 'Move one frame to begin marking.';
  else if (!high.disabled || !low.disabled) {
    statusText.textContent = high.disabled ? 'Find the lowest tips.' : low.disabled ? 'Find the highest tips.' : 'Find either turning point first.';
  }
}

function mark(button, target, label) {
  if (current !== target) {
    statusText.textContent = `Look ${target < current ? 'earlier' : 'later'} in the strip for the ${label.toLowerCase()} tips.`;
    return;
  }
  button.textContent = `${label} at ${number(current)}`;
  button.disabled = true;
  restart.hidden = false;
  statusText.textContent = high.disabled && low.disabled
    ? 'You found both turns. The downstroke runs from frame 02 to frame 06.'
    : `${label} point marked. Find the other turn.`;
}

previous.addEventListener('click', () => show(current - 1));
next.addEventListener('click', () => show(current + 1));
high.addEventListener('click', () => mark(high, 1, 'Highest'));
low.addEventListener('click', () => mark(low, 5, 'Lowest'));
restart.addEventListener('click', () => {
  high.disabled = low.disabled = false;
  high.textContent = 'Mark highest';
  low.textContent = 'Mark lowest';
  choices.hidden = restart.hidden = true;
  current = 2;
  show(current);
  stage.focus();
});
stage.addEventListener('keydown', event => {
  const steps = { ArrowLeft: current - 1, ArrowRight: current + 1, ArrowDown: current - 1, ArrowUp: current + 1, Home: 0, End: frames.length - 1 };
  if (!Object.hasOwn(steps, event.key)) return;
  event.preventDefault();
  show(steps[event.key]);
});
stage.addEventListener('pointerdown', event => {
  if (!event.isPrimary || event.button !== 0) return;
  stage.setPointerCapture(event.pointerId);
  drag = { id: event.pointerId, x: event.clientX, width: track.offsetWidth, print: event.target.closest('.print') };
  stage.classList.add('feeding');
});
stage.addEventListener('pointermove', event => {
  if (event.pointerId !== drag?.id) return;
  const delta = Math.max((current + 1 - frames.length) * drag.width, Math.min(current * drag.width, event.clientX - drag.x));
  track.style.setProperty('--drag', delta + 'px');
});
function finish(event) {
  if (event.pointerId !== drag?.id) return;
  const delta = drag.x - event.clientX;
  stage.classList.remove('feeding');
  track.style.removeProperty('--drag');
  if (event.type === 'pointerup') {
    if (Math.abs(delta) < 6 && drag.print) show([...track.children].indexOf(drag.print));
    else if (Math.abs(delta) >= drag.width / 5) show(current + Math.sign(delta) * Math.max(1, Math.round(Math.abs(delta) / drag.width)));
  }
  drag = null;
}
stage.addEventListener('pointerup', finish);
stage.addEventListener('lostpointercapture', finish);
show(current);
