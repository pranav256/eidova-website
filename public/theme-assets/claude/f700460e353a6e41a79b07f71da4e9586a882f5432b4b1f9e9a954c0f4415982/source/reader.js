const letters = [...document.querySelectorAll('.paper article')];
const links = document.querySelectorAll('.spread nav a');
const size = document.querySelector('.spread button');

function openLetter() {
  const current = letters.find(letter => `#${letter.id}` === location.hash);
  if (location.hash && !current && letters.some(letter => letter.hidden)) return;
  const selected = current ?? letters[0];
  for (const letter of letters) letter.hidden = letter !== selected;
  for (const link of links) {
    if (link.hash === `#${selected.id}`) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
  if (current) {
    current.focus({ preventScroll: true });
    current.scrollIntoView({ block: 'start' });
  }
}

window.addEventListener('hashchange', openLetter);
openLetter();
size.hidden = false;
size.addEventListener('click', () => {
  const large = document.querySelector('.paper').classList.toggle('large');
  size.setAttribute('aria-pressed', String(large));
});
