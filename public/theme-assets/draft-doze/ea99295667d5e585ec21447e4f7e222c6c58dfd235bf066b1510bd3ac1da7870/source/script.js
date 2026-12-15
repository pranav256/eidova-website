const mode = matchMedia('(prefers-color-scheme: dark)');
function followMode() {
  document.documentElement.dataset.mode = mode.matches ? 'dark' : 'light';
}
followMode();
mode.addEventListener('change', followMode);

const get = id => document.getElementById(id);
function arrange() {
  const wall = get('wall').valueAsNumber;
  const width = Number(get('sofa').value);
  const table = get('table').checked;
  const total = width + (table ? 45 : 0);
  const gap = wall - total;
  get('room').setAttribute('transform', 'translate(' + (470 - wall) / 2 + ' 0)');
  get('rule').setAttribute('width', wall);
  get('edges').setAttribute('d', 'M0 188V23H' + wall + 'V188');
  get('set').setAttribute('transform', 'translate(' + (470 - total) / 2 + ' 100)');
  get('set').style.setProperty('--cloth', ['var(--dz-pink)', 'var(--dz-coral)', 'var(--dz-blue)'][get('sofa').selectedIndex]);
  get('plinth').setAttribute('width', width);
  get('third').style.display = width >= 210 ? '' : 'none';
  get('fourth').style.display = width >= 270 ? '' : 'none';
  get('end').setAttribute('x', width - 17);
  get('stand').style.display = table ? '' : 'none';
  get('stand').setAttribute('transform', 'translate(' + width + ' 0)');
  get('length').textContent = wall + ' cm';
  get('needed').textContent = total + ' cm required';
  get('fit').classList.toggle('short', gap < 0);
  get('fit').value = gap === 0 ? 'Exact fit' : Math.abs(gap) + (gap < 0 ? ' cm too wide' : ' cm to spare');
  get('drawing').textContent = get('sofa').selectedOptions[0].textContent + (table ? ' with table. ' : '. ') + get('fit').value;
}
document.querySelector('.options').addEventListener('input', arrange);
arrange();
