const form = document.querySelector('form');
const sheet = document.querySelector('fieldset');
const rows = [...sheet.querySelectorAll('.row')];
const digits = [...document.querySelectorAll('.readout span')];
const run = document.querySelector('#run');
const skip = document.querySelector('#skip');
const nameAt = index => rows[index].querySelector('input').value.trim();
const duration = index => rows[index].querySelector('input[type=number]').valueAsNumber * 1000;
let current = 0;
let remaining = 0;
let deadline = 0;
let timer;

function showTime() {
  const seconds = Math.ceil(remaining / 1000);
  const pair = value => String(value).padStart(2, '0');
  const value = Number.isFinite(seconds) ? pair(Math.floor(seconds / 60)) + pair(seconds % 60) : '----';
  digits.forEach((digit, i) => {
    if (digit.textContent !== value[i]) digit.textContent = value[i];
  });
  document.querySelector('.readout').setAttribute('aria-label', Number.isFinite(seconds) ? `${Math.floor(seconds / 60)} minutes ${seconds % 60} seconds left` : 'Check the cue duration');
}

function showCue() {
  const complete = current === rows.length;
  const last = current === rows.length - 1;
  rows.forEach((row, i) => row.setAttribute('aria-current', i === current ? 'step' : 'false'));
  if (complete || deadline) sheet.disabled = true;
  document.querySelector('#name').textContent = complete ? 'Rehearsal complete' : nameAt(current) || 'Name this cue';
  document.querySelector('#upcoming').textContent = complete ? 'All three cues finished.' : last ? 'Final cue' : `Next up is ${nameAt(current + 1) || 'an unnamed cue'}`;
  document.querySelector('#status').textContent = complete ? 'Finished' : deadline ? 'Running' : sheet.disabled ? 'Paused' : 'Ready';
  run.textContent = complete ? 'Run again' : deadline ? 'Pause clock' : sheet.disabled ? 'Resume clock' : 'Start clock';
  skip.disabled = complete;
  skip.textContent = last ? 'Finish run' : 'Next cue';
  showTime();
}

function advance() {
  current++;
  if (current === rows.length) {
    clearInterval(timer);
    deadline = remaining = 0;
  } else {
    remaining = duration(current);
    if (deadline) deadline += remaining;
  }
  showCue();
}

function tick() {
  const now = performance.now();
  while (deadline && now >= deadline) advance();
  if (deadline) {
    remaining = deadline - now;
    showTime();
  }
}

function edit() {
  remaining = rows[current].querySelector('input[type=number]').validity.valid ? duration(current) : NaN;
  showCue();
}
sheet.addEventListener('input', edit);
form.addEventListener('submit', event => {
  event.preventDefault();
  if (deadline) {
    tick();
    clearInterval(timer);
    deadline = 0;
  } else {
    if (current === rows.length) {
      current = 0;
      remaining = duration(current);
    }
    deadline = performance.now() + remaining;
    timer = setInterval(tick, 100);
  }
  showCue();
});
skip.addEventListener('click', () => {
  if (!form.reportValidity()) return;
  if (deadline) deadline = performance.now();
  advance();
});
document.querySelector('#reset').addEventListener('click', () => {
  clearInterval(timer);
  current = deadline = 0;
  sheet.disabled = false;
  edit();
});
edit();
