const groups = [...document.querySelectorAll('[role=group]')];
const face = document.querySelector('#face');
const marks = document.querySelector('#marks');
const time = document.querySelector('#time');
const selected = group => group.querySelector('[aria-pressed=true]').textContent;

function setTime() {
  const value = Number(time.value);
  const clock = (Math.floor(value / 60) || 12) + ':' + String(value % 60).padStart(2, '0');
  document.querySelector('#hour').setAttribute('transform', 'rotate(' + value / 2 + ')');
  document.querySelector('#minute').setAttribute('transform', 'rotate(' + value * 6 + ')');
  document.querySelector('#clock').textContent = clock;
  time.setAttribute('aria-valuetext', clock);
  document.querySelector('#spec-marks').textContent = selected(groups[0]);
  document.querySelector('#spec-finish').textContent = selected(groups[1]);
  document.querySelector('#spec-time').textContent = clock;
  document.querySelector('[role=status]').textContent = selected(groups[1]) + ' finish, ' + selected(groups[0]) + ' hour marks, showing ' + clock + '.';
}

function render() {
  const type = selected(groups[0]);
  face.classList.toggle('ink', selected(groups[1]) === 'Ink');
  marks.replaceChildren();
  for (let i = 0; i < 60; i++) {
    const major = i % 5 === 0;
    const numeral = major && type === 'Numbers';
    const mark = document.createElementNS(face.namespaceURI, numeral ? 'text' : major && type === 'Dots' ? 'circle' : 'path');
    const angle = i * 6;
    mark.setAttribute('transform', 'rotate(' + angle + ')');
    if (numeral) {
      mark.textContent = i / 5 || 12;
      mark.setAttribute('transform', 'rotate(' + angle + ') translate(0 -168) rotate(' + -angle + ')');
    } else if (major && type === 'Dots') {
      mark.setAttribute('cy', -174);
      mark.setAttribute('r', 7);
    } else {
      mark.setAttribute('d', major ? 'M-4 -186h8v23h-8Z' : 'M-1 -186h2v8h-2Z');
    }
    marks.append(mark);
  }
  setTime();
}
function choose(group, choice) {
  for (const button of group.children) button.setAttribute('aria-pressed', button === choice);
}
function reset() {
  groups.forEach(group => choose(group, group.firstElementChild));
  time.value = time.defaultValue;
  render();
}
groups.forEach(group => group.addEventListener('click', event => {
  if (!event.target.matches('button')) return;
  choose(group, event.target);
  render();
}));
time.addEventListener('input', setTime);
document.querySelector('#reset').addEventListener('click', reset);
reset();
