const dark = matchMedia('(prefers-color-scheme: dark)');
function setAppearance() {
  const mode = new URLSearchParams(location.search).get('mode');
  document.body.dataset.mode = ['light', 'dark'].includes(mode) ? mode : dark.matches ? 'dark' : 'light';
}
setAppearance();
dark.addEventListener('change', setAppearance);

const studies = document.querySelector('.studies');
const views = document.querySelector('.views');
const list = document.querySelector('#walk ol');
const save = document.querySelector('#save');
const route = [];
const stops = [...studies.querySelectorAll('article')].map(article => ({
  name: article.querySelector('h2').textContent,
  prompt: article.querySelector('.prompt').textContent,
  minutes: parseInt(article.querySelector('time').textContent, 10),
  button: article.querySelector('button')
}));

function renderWalk() {
  const minutes = route.reduce((sum, stop) => sum + stop.minutes, 0);
  const length = route.length;
  const summary = `${length} ${length === 1 ? 'stop' : 'stops'} · ${minutes} min of drawing`;
  document.querySelector('#count').textContent = length;
  document.querySelector('#total').textContent = length ? summary : 'Add a sketch above to start your walk.';
  for (const stop of stops) {
    const selected = route.includes(stop);
    stop.button.textContent = selected ? 'Remove stop' : 'Add to walk';
    stop.button.setAttribute('aria-label', `${stop.button.textContent} · ${stop.name}`);
    stop.button.closest('article').classList.toggle('selected', selected);
  }

  const lines = ['Draw Bracken Quay · Slipway Sketch Club', summary, ''];
  list.replaceChildren(...route.map((stop, index) => {
    const row = document.querySelector('template').content.firstElementChild.cloneNode(true);
    const title = `${stop.name} · ${stop.minutes} min`;
    row.querySelector('h3').textContent = title;
    row.querySelector('p').textContent = stop.prompt;
    lines.push(`${index + 1}. ${title}`, stop.prompt, '');
    const [earlier, later, remove] = row.querySelectorAll('button');
    earlier.disabled = index === 0;
    later.disabled = index === length - 1;
    for (const button of [earlier, later, remove]) {
      button.setAttribute('aria-label', `${button.textContent} · ${stop.name}`);
    }
    function move(delta) {
      route.splice(index, 1);
      route.splice(index + delta, 0, stop);
      renderWalk();
      const buttons = list.children[index + delta].querySelectorAll('button');
      const sameDirection = buttons[delta === -1 ? 0 : 1];
      (sameDirection.disabled ? buttons[delta === -1 ? 1 : 0] : sameDirection).focus();
    }
    earlier.addEventListener('click', () => move(-1));
    later.addEventListener('click', () => move(1));
    remove.addEventListener('click', () => {
      route.splice(index, 1);
      renderWalk();
      const next = list.children[index] || list.lastElementChild;
      (next ? next.querySelector('button:last-child') : document.querySelector('#return')).focus();
    });
    return row;
  }));
  save.hidden = !length;
  save.href = `data:text/plain;charset=utf-8,${encodeURIComponent(lines.join('\n'))}`;
}

for (const stop of stops) {
  stop.button.hidden = false;
  stop.button.addEventListener('click', () => {
    const index = route.indexOf(stop);
    if (index === -1) route.push(stop);
    else route.splice(index, 1);
    renderWalk();
  });
}
for (const button of views.children) {
  button.addEventListener('click', () => {
    studies.dataset.view = button.dataset.view;
    for (const choice of views.children) choice.setAttribute('aria-pressed', choice === button);
  });
}
studies.dataset.view = 'board';
views.hidden = false;
document.querySelector('.walk-link').hidden = false;
document.querySelector('#walk').hidden = false;
renderWalk();
