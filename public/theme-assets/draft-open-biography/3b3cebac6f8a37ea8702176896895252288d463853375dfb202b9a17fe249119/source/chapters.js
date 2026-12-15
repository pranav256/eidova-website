const scheme = matchMedia('(prefers-color-scheme: dark)');
function appearance() { const mode = new URLSearchParams(location.search).get('mode'); document.documentElement.dataset.mode = ['light','dark'].includes(mode) ? mode : scheme.matches ? 'dark' : 'light'; document.querySelector('#evening').setAttribute('aria-pressed', String(document.documentElement.dataset.mode === 'dark')); }
scheme.addEventListener('change', appearance); appearance();

const chapters = [
  ['The flour hatch', document.querySelector('#story').textContent, document.querySelector('#trace').textContent, document.querySelector('#scene').textContent],
  ['A room for two', 'When Kit and Nell arrived with one suitcase between them, Ada’s son put two narrow beds in the loft. The twins watched for their mother’s bus from a window cut into the roof.', 'The baker’s hatch has become a window again. Look for the new dormer above the door.', 'A little gabled dormer now rises above two matching ground floor windows'],
  ['The last puncture', 'Nell came back to the lane with a box of spanners. She built a lean-to and fixed bicycles there until the late bus brought the last customers home.', 'The low roof on the right sheltered a rack of spare wheels.', 'The cottage has a dormer and a low workshop with a striped shutter on the right'],
  ['Lunch on the verge', 'The new residents found a stack of seasoned planks in the shed. They carried a table out to the grass one Sunday. It has stayed there through two winters and a wedding.', 'The long table stands directly below the old bread counter.', 'A long table and a terracotta pot stand beside the path to the house and workshop']
];
const year = document.querySelector('#year');
const next = document.querySelector('#next');
function readChapter() {
  const index = year.selectedIndex;
  const [title, story, trace, description] = chapters[index];
  document.querySelector('#elevation').dataset.year = year.value;
  document.querySelector('#scene').textContent = description;
  document.querySelector('#chapter').textContent = `${year.value}. ${title}`;
  document.querySelector('#story').textContent = story;
  document.querySelector('#trace').textContent = trace;
  next.textContent = index === chapters.length - 1 ? 'Read again from 1908' : `Continue to ${year.options[index + 1].value}`;
}
year.addEventListener('change', readChapter);
next.addEventListener('click', () => {
  year.selectedIndex = (year.selectedIndex + 1) % chapters.length;
  readChapter();
});
document.querySelector('#evening').addEventListener('click', event => {
  const evening = document.documentElement.dataset.mode === 'light';
  document.documentElement.dataset.mode = evening ? 'dark' : 'light';
  const url = new URL(location.href);
  url.searchParams.set('mode', document.documentElement.dataset.mode);
  history.replaceState(history.state, '', url); scheme.removeEventListener('change', appearance);
  event.currentTarget.setAttribute('aria-pressed', String(evening));
});
readChapter();
