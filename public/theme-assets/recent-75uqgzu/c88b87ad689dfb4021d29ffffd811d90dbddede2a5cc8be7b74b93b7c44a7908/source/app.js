const cuts = [[1, 3], [0, 5], [2, 4]];
const descriptions = [
  ['a gold lamp', 'a dark lamp'], ['a mountain print', 'a circular print'],
  ['horizontal cushion stripes', 'vertical cushion stripes'], ['a suitcase on the right of the bench', 'a suitcase on the left of the bench'],
  ['a flask on the table', 'no flask'], ['a mug with its handle on the right', 'a mug with its handle on the left']
];
const props = [...document.querySelectorAll('input')];
const shots = document.querySelectorAll('.take');
const message = document.querySelector('#message');
const check = document.querySelector('#check');
const next = document.querySelector('#next');
let cut = 0;
function show() {
  document.querySelector('#count').textContent = 'Cut ' + (cut + 1) + ' of ' + cuts.length;
  shots.forEach((shot, take) => {
    const parts = [...shot.querySelectorAll('use')].slice(1);
    const caption = parts.map((part, index) => {
      const changed = take === 1 && cuts[cut].includes(index);
      part.setAttribute('href', '#prop' + index + (changed ? 'b' : 'a'));
      return descriptions[index][Number(changed)];
    });
    const text = (take ? 'Take B shows ' : 'Take A shows ') + caption.join(', ') + '.';
    shot.setAttribute('aria-label', text);
    document.querySelector(take ? '#after' : '#before').textContent = text;
  });
  for (const box of props) {
    box.disabled = false;
    box.checked = false;
  }
  check.hidden = false;
  next.hidden = true;
  message.textContent = '';
}
for (const box of props) box.onchange = () => { message.textContent = ''; };
check.onclick = () => {
  if (props.filter(box => box.checked).length !== 2) {
    message.textContent = 'Select exactly two props.';
    return;
  }
  const matches = cuts[cut].filter(index => props[index].checked).length;
  if (matches < 2) {
    message.textContent = matches ? 'One match. Look at the other props again.' : 'Neither changed. Compare the two takes again.';
    return;
  }
  const last = cut === cuts.length - 1;
  message.textContent = 'Correct. Take B has ' + cuts[cut].map(index => descriptions[index][1]).join(' and ') + '.' + (last ? ' All three cuts checked.' : '');
  for (const box of props) box.disabled = true;
  next.textContent = last ? 'Play again' : 'Next cut';
  check.hidden = true;
  next.hidden = false;
  next.focus();
};
next.onclick = () => {
  cut = (cut + 1) % cuts.length;
  show();
  const heading = document.querySelector('h1');
  heading.tabIndex = -1;
  heading.focus();
};
show();
