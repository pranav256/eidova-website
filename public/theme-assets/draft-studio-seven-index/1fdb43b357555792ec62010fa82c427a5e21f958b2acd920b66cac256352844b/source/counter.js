const images = [...document.querySelectorAll('#tags button')];
const drawings = document.querySelector('#drawings');
const draft = document.querySelector('#draft');
const example = document.querySelector('#example');
const compare = document.querySelector('#compare');
const drafts = images.map(() => '');
let current = 0;

function updateDraft() {
  const text = draft.value;
  drafts[current] = text;
  const count = [...text].length;
  document.querySelector('#count').textContent = `${count} ${count === 1 ? 'character' : 'characters'}`;
  images[current].querySelector('span').textContent = text.trim() ? 'Drafted' : 'Blank';
  const done = drafts.filter(value => value.trim()).length;
  document.querySelector('#progress').textContent = `${done} of ${images.length} drafted`;
}

function showExample(visible) {
  example.hidden = !visible;
  compare.textContent = visible ? 'Hide example' : 'Show example';
  compare.setAttribute('aria-expanded', String(visible));
}

function openImage(index) {
  current = index;
  images.forEach((image, i) => {
    image.setAttribute('aria-pressed', String(i === current));
    drawings.children[i].style.display = i === current ? 'inline' : 'none';
  });
  const image = images[current];
  const number = image.querySelector('b');
  document.querySelector('#selected').textContent = `Image ${number.textContent} · ${number.nextSibling.textContent.trim()}`;
  example.textContent = image.dataset.example;
  document.querySelector('svg').setAttribute('aria-label', image.dataset.example);
  showExample(false);
  draft.value = drafts[current];
  updateDraft();
}

images.forEach((image, i) => image.addEventListener('click', () => openImage(i)));
draft.addEventListener('input', updateDraft);
compare.addEventListener('click', () => showExample(example.hidden));
openImage(0);
