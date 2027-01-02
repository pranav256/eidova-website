const dark = matchMedia('(prefers-color-scheme: dark)');
function setMode() {
  document.body.dataset.mode = dark.matches ? 'dark' : 'light';
}
setMode();
dark.addEventListener('change', setMode);

const get = selector => document.querySelector(selector);
const prints = [...document.querySelectorAll('.print')];
const choices = [...document.querySelectorAll('.index button')];
const notes = [
  get('#description').textContent,
  'Market Hall · A supper at the fruit stalls. The spokes of two sliced oranges frame a handbill shaped like a produce label.',
  'Shed Cinema · A midnight screening of short films. Each strip of pink stock cuts through a different corner of the black frame.'
];
const titles = prints.map(print => print.querySelector('b').textContent);
const collection = new Set();
let current = 0;

function show(index, revisit = false) {
  current = index;
  prints.forEach((print,i) => {
    print.hidden = i !== index;
    choices[i].setAttribute('aria-pressed', String(i === index));
  });
  get('#title').textContent = titles[index];
  get('#number').textContent = `Edition 0${index + 1} / 03`;
  get('#description').textContent = notes[index];
  get('#prev').disabled = index === 0;
  get('#next').disabled = index === prints.length - 1;
  get('#save').setAttribute('aria-pressed', String(collection.has(index)));
  get('#feedback').textContent = '';
  if (revisit) {
    get('#title').focus({preventScroll:true});
    prints[index].scrollIntoView({block:'start'});
  }
}
choices.forEach((choice,index) => choice.addEventListener('click', () => show(index,true)));
get('#prev').addEventListener('click', () => {
  show(current - 1);
  if (get('#prev').disabled) get('#next').focus();
});
get('#next').addEventListener('click', () => {
  show(current + 1);
  if (get('#next').disabled) get('#prev').focus();
});

function toggle(index) {
  const adding = !collection.has(index);
  if (adding) collection.add(index);
  else collection.delete(index);
  get('#feedback').textContent = `${titles[index]} ${adding ? 'collected' : 'removed'}.`;
  get('#count').textContent = collection.size;
  get('#empty').hidden = collection.size > 0;
  get('#save').setAttribute('aria-pressed', String(collection.has(current)));
  const list = get('#saved');
  list.replaceChildren();
  for (const id of collection) {
    const item = document.createElement('li');
    const revisit = document.createElement('button');
    revisit.textContent = titles[id];
    revisit.addEventListener('click', () => show(id,true));
    const remove = document.createElement('button');
    remove.textContent = 'Remove';
    remove.setAttribute('aria-label', `Remove ${titles[id]}`);
    remove.addEventListener('click', () => {
      toggle(id);
      (list.querySelector('button') || get('#collection-title')).focus();
    });
    item.append(revisit, remove);
    list.append(item);
  }
}
get('#save').addEventListener('click', () => toggle(current));
