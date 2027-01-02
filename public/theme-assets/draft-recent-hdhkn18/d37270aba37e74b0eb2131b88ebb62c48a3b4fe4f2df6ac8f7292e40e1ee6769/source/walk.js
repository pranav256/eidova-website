const scheme = matchMedia('(prefers-color-scheme: dark)');
function setMode() {
  document.documentElement.dataset.mode = scheme.matches ? 'dark' : 'light';
}
setMode();
scheme.addEventListener('change', setMode);

const route = document.querySelector('.stops');
const controls = document.querySelector('.controls');
const stops = [...route.querySelectorAll('input')];
const next = document.querySelector('#next');
const back = document.querySelector('#back');
let current = 0;

function goToStop(index) {
  current = (index + stops.length) % stops.length;
  stops[current].checked = true;
  stops.forEach((stop, i) => {
    document.getElementById(stop.value).hidden = i !== current;
  });
  document.querySelector('.view').style.setProperty('--place', `${(current + 0.5) * 100 / stops.length}%`);
  controls.querySelector('output').value = `Stop ${current + 1} of ${stops.length}`;
  back.textContent = current === 0 ? 'Last stop' : 'Previous';
  next.textContent = current === stops.length - 1 ? 'Start again' : 'Next stop';
}

route.addEventListener('change', event => goToStop(stops.indexOf(event.target)));
back.addEventListener('click', () => goToStop(current - 1));
next.addEventListener('click', () => goToStop(current + 1));
goToStop(0);
route.hidden = false;
controls.hidden = false;
