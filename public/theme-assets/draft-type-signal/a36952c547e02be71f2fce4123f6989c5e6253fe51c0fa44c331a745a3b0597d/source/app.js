const poem = document.querySelector('#words');
const words = poem.textContent.trim().split(' ');
const initial = [4, 7, 12, 15];
const endings = new Set(initial);
const compare = document.querySelector('#compare');
const draft = document.querySelector('#first');
poem.replaceChildren();
const breaks = words.slice(0, -1).map((word, index) => {
  const button = document.createElement('button');
  const line = document.createElement('br');
  button.textContent = word;
  button.setAttribute('aria-label', `Break after ${word}, word ${index + 1}`);
  button.addEventListener('click', () => {
    const breakAfter = index + 1;
    if (!endings.delete(breakAfter)) endings.add(breakAfter);
    render();
  });
  poem.append(button, ' ', line);
  return {button, line};
});
poem.append(words.at(-1));
function render() {
  breaks.forEach(({button, line}, i) => {
    button.setAttribute('aria-pressed', String(endings.has(i + 1)));
    line.hidden = !endings.has(i + 1);
  });
  const body = words.map((word, i) => word + (endings.has(i + 1) ? '\n' : ' ')).join('').trim();
  document.querySelector('#count').value = endings.size ? `${endings.size + 1} lines` : '1 line';
  document.querySelector('#save').href = `data:text/plain;charset=utf-8,${encodeURIComponent(body)}`;
  return body;
}
draft.querySelector('p').textContent = render();
compare.addEventListener('click', () => {
  draft.hidden = !draft.hidden;
  compare.setAttribute('aria-expanded', String(!draft.hidden));
  compare.textContent = draft.hidden ? 'Compare drafts' : 'Hide first draft';
  if (!draft.hidden) draft.scrollIntoView({block:'nearest'});
});
document.querySelector('#reset').addEventListener('click', () => {
  endings.clear();
  initial.forEach(index => endings.add(index));
  render();
});
document.querySelector('#night').addEventListener('click', event => {
  const dark = document.documentElement.dataset.mode === 'light';
  document.documentElement.dataset.mode = dark ? 'dark' : 'light';
  event.currentTarget.setAttribute('aria-pressed', String(dark));
});
