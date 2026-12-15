const mode = matchMedia('(prefers-color-scheme: dark)');
function followMode() {
  const requested = new URLSearchParams(location.search).get('mode');
  document.documentElement.dataset.mode = ['light','dark'].includes(requested) ? requested : mode.matches ? 'dark' : 'light';
}
followMode();
mode.addEventListener('change', followMode);

const steps = [
  [75, 31, 'Lava cools', 'Lava flows down the volcano. It loses heat and hardens into dark basalt, a type of igneous rock.'],
  [150, 57, 'Grains settle', 'Water and weather break the basalt into grains. The river carries them to shore. As more layers pile up, pressure and mineral cement turn the grains into sedimentary rock.'],
  [117, 85, 'Layers change', 'Burial brings heat and pressure. Minerals change while the rock stays solid. The result is metamorphic rock.'],
  [48, 98, 'Rock melts', 'Deeper underground, some of the rock melts into magma. When magma reaches the surface it becomes lava, ready to cool again.']
];
const get = id => document.getElementById(id);
let current = 0;
function show(index) {
  current = (index + steps.length) % steps.length;
  const [x, y, event, story] = steps[current];
  get('pin').setAttribute('transform', 'translate(' + x + ' ' + y + ')');
  get('number').textContent = current + 1;
  get('alt').textContent = event + ' on the mountain cutaway';
  get('position').textContent = 'Change ' + (current + 1) + ' of ' + steps.length;
  get('event').textContent = event;
  get('story').textContent = story;
  document.querySelectorAll('.steps i').forEach((bar, i) => bar.classList.toggle('current', i === current));
}
get('prev').onclick = () => show(current - 1);
get('next').onclick = () => show(current + 1);
show(0);
