const front = document.querySelector('#front');
const back = document.querySelector('#back');
const turn = document.querySelector('#turn');
const message = document.querySelector('#message');

function fillCard() {
  const stamp = document.querySelector('input:checked');
  document.querySelector('#chosen').setAttribute('href', `#${stamp.value}`);
  document.querySelector('#caption').textContent = stamp.parentElement.textContent.trim();
  document.querySelector('#written').textContent = message.value;
}

function showMessage(show) {
  back.hidden = !show;
  front.hidden = show;
  turn.textContent = show ? 'See picture side ↻' : 'See message side ↻';
}

turn.addEventListener('click', () => showMessage(back.hidden));
document.querySelectorAll('input[name="stamp"]').forEach(stamp => stamp.addEventListener('change', fillCard));
document.querySelector('.writer').addEventListener('input', () => {
  fillCard();
  showMessage(true);
});
const scheme = matchMedia('(prefers-color-scheme: dark)');
function matchPaper() {
  document.documentElement.dataset.mode = scheme.matches ? 'dark' : 'light';
}
scheme.addEventListener('change', matchPaper);
matchPaper();
fillCard();
