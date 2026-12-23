const scheme = matchMedia('(prefers-color-scheme: dark)');
function appearance() {
  const mode = new URLSearchParams(location.search).get('mode');
  document.documentElement.dataset.mode = ['dark','light'].includes(mode) ? mode : scheme.matches ? 'dark' : 'light';
}
scheme.addEventListener('change', appearance);
appearance();

const controls = [...document.querySelectorAll('input')];
const studies = [[2,7],[3,8],[5,10]];
const preset = document.querySelector('#study');
const plate = document.querySelector('#plate');
function draw() {
  const [m,n] = controls.map(input => Number(input.value));
  const dots = [];
  // The grain field is deterministic so the same settings reproduce the same print.
  let seed = 427;
  function random() {
    seed = seed*16807 % 2147483647;
    return seed/2147483647;
  }
  const wave = (a,t) => Math.cos(a*Math.PI*t);
  for (let i=0; i<54000; i++) {
    const x = random(), y = random();
    const amplitude = wave(m,x)*wave(n,y) - wave(n,x)*wave(m,y);
    if (Math.abs(amplitude)<.115) dots.push('M'+(9+x*482).toFixed(1)+' '+(9+y*482).toFixed(1)+'h.1');
  }
  document.querySelector('#grain').setAttribute('d',dots.join(''));
  plate.setAttribute('aria-label','Still lines for waves '+m+' and '+n);
  document.querySelector('#pair').textContent = m+' / '+n;
  controls.forEach(input => input.previousElementSibling.textContent=input.value);
  const index = studies.findIndex(([a,b]) => a===m && b===n);
  preset.selectedIndex = index < 0 ? 3 : index;
  document.querySelector('#save').href = 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(plate.outerHTML);
}
function choose(i) {
  controls.forEach((input,j) => input.value = studies[i][j]);
  draw();
}
preset.onchange=() => choose(preset.selectedIndex);
controls.forEach(input => input.oninput=draw);
document.querySelector('#reset').onclick=() => choose(0);
draw();
