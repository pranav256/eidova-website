const rolls = [];
const undo = document.querySelector('#undo');
const rack = document.querySelectorAll('#rack use');
const cells = Array.from({length:10}, (_, i) => {
  const cell = document.createElement('li');
  cell.textContent = `Frame ${i + 1}`;
  cell.append(document.createElement('span'), document.createElement('b'));
  document.querySelector('ol').append(cell);
  return cell;
});
const buttons = Array.from({length:11}, (_, pins) => {
  const button = document.createElement('button');
  button.textContent = pins;
  button.addEventListener('click', () => {
    rolls.push(pins);
    render();
    if (button.disabled) (buttons[0].disabled ? undo : buttons[0]).focus({preventScroll:true});
  });
  document.querySelector('#pad').append(button);
  return button;
});

function pinForKey(key) {
  return key.toLowerCase() === 'x' ? 10 : /^[0-9]$/.test(key) ? Number(key) : -1;
}

document.addEventListener('keydown', event => {
  if (event.altKey || event.ctrlKey || event.metaKey || event.target.isContentEditable || /^(INPUT|SELECT|TEXTAREA)$/.test(event.target.tagName)) return;
  const pins = pinForKey(event.key);
  if (pins < 0 || buttons[pins].disabled) return;
  event.preventDefault();
  buttons[pins].click();
});

function score() {
  let cursor = 0;
  let total = 0;
  let waiting = false;
  for (let frame = 0; frame < 10; frame++) {
    const first = rolls[cursor];
    const second = rolls[cursor + 1];
    const strike = first === 10;
    const spare = !strike && first + second === 10;
    const needed = strike || spare ? 3 : 2;
    const played = frame === 9 ? needed : strike ? 1 : 2;
    const balls = rolls.slice(cursor, cursor + played);
    const marks = balls.map((pins, i) => {
      if ((i === 1 && spare) || (i === 2 && strike && second < 10 && second + pins === 10)) return '/';
      return pins === 10 ? 'X' : pins || '–';
    });
    cells[frame].querySelector('span').textContent = marks.join(' ');
    if (balls.length < played) {
      const available = balls.length === 1 && !strike ? 10 - first : balls.length === 2 && strike && second < 10 ? 10 - second : 10;
      cells[frame].setAttribute('aria-current', 'step');
      return {frame:frame + 1, roll:balls.length + 1, available, total, waiting};
    }
    if (cursor + needed <= rolls.length) {
      total += first + second + (needed === 3 ? rolls[cursor + 2] : 0);
      cells[frame].querySelector('b').textContent = total;
    } else waiting = true;
    cursor += played;
  }
  return {total, available:-1};
}
function render() {
  for (const cell of cells) {
    cell.removeAttribute('aria-current');
    cell.querySelector('span').textContent = '';
    cell.querySelector('b').textContent = '';
  }
  const {frame, roll, available, total, waiting} = score();
  buttons.forEach((button, i) => { button.disabled = i > available; });
  undo.disabled = rolls.length === 0;
  rack.forEach((pin, i) => { pin.style.visibility = i < available ? 'visible' : 'hidden'; });
  const remaining = frame ? `${available} ${available === 1 ? 'pin' : 'pins'} standing.` : 'Game complete.';
  document.querySelector('#standing').textContent = remaining;
  document.querySelector('#frame').textContent = frame ? `Frame ${frame}` : 'Final';
  document.querySelector('#roll').textContent = frame ? `Roll ${roll}` : 'Ten frames';
  document.querySelector('#total').textContent = total;
  document.querySelector('#prompt').textContent = frame ? `${remaining}${waiting ? ' Bonus pending.' : ''}` : `${remaining} Score ${total}.`;
}
undo.addEventListener('click', () => { rolls.pop(); render(); if (undo.disabled) buttons[0].focus(); });
document.querySelector('#reset').addEventListener('click', () => { rolls.length = 0; render(); });
render();
