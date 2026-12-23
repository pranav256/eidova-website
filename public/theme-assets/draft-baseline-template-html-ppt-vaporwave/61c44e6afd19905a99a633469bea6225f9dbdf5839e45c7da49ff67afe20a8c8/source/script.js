const pages = document.querySelectorAll('article');
const index = document.querySelectorAll('nav button');
const previous = document.querySelector('#before');
const next = document.querySelector('#after');
const dark = matchMedia('(prefers-color-scheme: dark)');
function appearance() {
  const requested = new URLSearchParams(location.search).get('mode');
  document.documentElement.dataset.mode = ['light', 'dark'].includes(requested) ? requested : (dark.matches ? 'dark' : 'light');
}
dark.addEventListener('change',appearance);
appearance();

let current = 0;
function turn(page) {
  if (page < 0 || page >= pages.length) return;
  const control = document.activeElement;
  pages[current].hidden = true;
  index[current].removeAttribute('aria-current');
  current = page;
  pages[current].hidden = false;
  index[current].setAttribute('aria-current','step');
  previous.disabled = current === 0;
  next.disabled = current === pages.length - 1;
  if (control === previous && previous.disabled) next.focus();
  if (control === next && next.disabled) previous.focus();
  document.querySelector('#place').textContent = `${current+1} of ${pages.length} · ${pages[current].querySelector('h2').textContent}`;
}
previous.onclick = () => turn(current - 1);
next.onclick = () => turn(current + 1);
index.forEach((button,i) => button.onclick = () => {
  turn(i);
  pages[i].scrollIntoView({block:'nearest'});
});
document.addEventListener('keydown',event => {
  if (event.altKey || event.metaKey || event.ctrlKey || event.shiftKey) return;
  if (event.key === 'ArrowLeft') turn(current - 1);
  if (event.key === 'ArrowRight') turn(current + 1);
});
