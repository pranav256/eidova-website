const scheme = matchMedia('(prefers-color-scheme: dark)');
function setAppearance() {
  document.documentElement.dataset.mode = scheme.matches ? 'dark' : 'light';
}
setAppearance();
scheme.addEventListener('change', setAppearance);

const sizes = {
  Dome: '42 cm wide, 25 cm tall',
  Drum: '29 cm wide, 27 cm tall',
  Pear: '31 cm wide, 31 cm tall',
};
const studio = document.querySelector('#workbench');
const fixture = document.querySelector('#fixture');
const current = document.querySelector('#current');
const pinned = document.querySelector('#pinned');
const pin = document.querySelector('#pin');
const restore = document.querySelector('#restore');
const clear = document.querySelector('#clear');
const compare = document.querySelector('#compare');
const message = document.querySelector('#status');
let saved;

function choice() {
  return { profile: studio.elements.profile.value, finish: studio.elements.finish.value };
}

function isPinned(design) {
  return saved?.profile === design.profile && saved.finish === design.finish;
}

function updateSheet(article, { profile, finish }) {
  article.dataset.glass = finish;
  article.querySelector('use').setAttribute('href', `#${profile}`);
  article.querySelector('strong').textContent = `${profile} in ${finish}`;
  article.querySelector('p').textContent = sizes[profile];
}

function render() {
  const design = choice();
  const { profile, finish } = design;
  fixture.dataset.glass = finish;
  fixture.querySelector('.body').setAttribute('href', `#${profile}`);
  fixture.querySelector('.window').setAttribute('href', `#${profile}`);
  fixture.querySelector('.lines').setAttribute('href', `#${profile}-lines`);
  document.querySelector('#lamp-title').textContent = `${profile} in ${finish} glass`;
  document.querySelector('#chosen').textContent = `${profile} in ${finish}`;
  document.querySelector('#measure').textContent = sizes[profile];
  updateSheet(current, design);
  pinned.hidden = clear.hidden = !saved;
  restore.hidden = compare.hidden = !saved || isPinned(design);
  if (!saved) {
    pin.textContent = 'Pin this design';
    message.textContent = '';
    return;
  }
  const same = isPinned(design);
  pin.textContent = same ? 'Unpin design' : 'Replace pin';
  message.textContent = `${saved.profile} in ${saved.finish} pinned.${same ? ' Try another form or glass.' : ''}`;
}

studio.addEventListener('change', render);
pin.addEventListener('click', () => {
  const design = choice();
  saved = isPinned(design) ? undefined : design;
  if (saved) updateSheet(pinned, saved);
  render();
});
restore.addEventListener('click', () => {
  studio.elements.profile.value = saved.profile;
  studio.elements.finish.value = saved.finish;
  render();
  studio.querySelector('input:checked').focus();
});
clear.addEventListener('click', () => {
  saved = undefined;
  render();
  pin.focus();
});
render();
pin.hidden = false;
