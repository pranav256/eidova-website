const shapes = {
  bird: ['A folded paper bird flying above the sea', '78,182 203,164 236,73 320,159 458,60 409,198 510,168 375,262 203,164'],
  bell: ['A bell with a swinging clapper', '289,55 334,55 333,91 390,143 414,231 467,267 134,267 196,225 217,141 289,91 289,55 289,91 333,91'],
  key: ['A long key with two teeth and a diamond-shaped bow', '95,163 190,68 286,163 190,258 95,163 286,163 491,163 491,231 450,231 450,196 409,196 409,233']
};
const path = document.querySelector('#path');
const lights = document.querySelector('#lights');
const trace = document.querySelector('#trace');
const reveal = document.querySelector('#reveal');
const choices = document.querySelector('fieldset');
let steps = [];

function draw(count) {
  const visible = steps.slice(0, count);
  const complete = count === steps.length;
  path.setAttribute('points', visible.join(' '));
  lights.replaceChildren();
  for (const point of new Set(steps)) {
    const [x, y] = point.split(',');
    for (const radius of [18, 4]) {
      const star = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      star.setAttribute('cx', x);
      star.setAttribute('cy', y);
      star.setAttribute('r', radius);
      star.setAttribute('fill', radius === 18 ? 'url(#halo)' : 'white');
      star.setAttribute('opacity', visible.includes(point) ? '1' : '.33');
      lights.append(star);
    }
  }
  document.querySelector('#progress').textContent = complete ? `${new Set(steps).size} stars · Full path` : `Step ${count} of ${steps.length}`;
  trace.textContent = complete ? 'Trace one star at a time' : 'Next star';
  trace.onclick = () => draw(complete ? 1 : count + 1);
  reveal.hidden = complete;
}

function selectFigure() {
  const id = choices.querySelector(':checked').value;
  const article = document.getElementById(id);
  document.querySelector('#map-title').textContent = shapes[id][0];
  document.querySelector('#name').textContent = article.querySelector('h3').textContent;
  document.querySelector('#story').textContent = article.querySelector('p').textContent;
  document.querySelector('#read').href = `#${id}`;
  steps = shapes[id][1].split(' ');
  draw(steps.length);
}

choices.hidden = false;
document.querySelector('.map-controls').hidden = false;
choices.addEventListener('change', selectFigure);
reveal.addEventListener('click', () => { draw(steps.length); trace.focus(); });
window.addEventListener('pageshow', selectFigure);
selectFigure();
