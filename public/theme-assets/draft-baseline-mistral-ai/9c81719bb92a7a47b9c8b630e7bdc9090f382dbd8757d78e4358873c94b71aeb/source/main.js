const loops = [...document.querySelectorAll('input')];
const routes = document.querySelectorAll('svg g[stroke-width] path');
const printButton = document.querySelector('#print');
function update() {
  const active = loops.filter(loop => loop.checked);
  loops.forEach((loop, i) => routes[i].classList.toggle('chosen', loop.checked));
  const minutes = active.reduce((total, loop) => total + Number(loop.value), 0);
  const names = active.map(loop => loop.parentElement.querySelector('b').textContent);
  document.querySelector('output').value = active.length ? names.join(' / ') + ' — ' + minutes + ' minutes' : 'Choose at least one loop.';
  printButton.disabled = !active.length;
}
document.querySelector('form').addEventListener('change', update);
printButton.addEventListener('click', () => window.print());
update();