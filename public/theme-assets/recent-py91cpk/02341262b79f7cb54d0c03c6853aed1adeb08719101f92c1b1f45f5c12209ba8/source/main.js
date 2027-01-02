const page = document.querySelector('#page');
const words = page.textContent.split(' ').map(word => {
  const key = document.createElement('button');
  key.textContent = word;
  key.setAttribute('aria-pressed', 'false');
  key.onclick = () => {
    key.setAttribute('aria-pressed', key.matches('[aria-pressed=false]'));
    read();
  };
  return key;
});
page.replaceChildren(...words);
function read() {
  const text = words.filter(w => w.matches('[aria-pressed=false]')).map(w => w.textContent);
  document.querySelector('[role=status]').textContent = text.join(' ') || 'Select a crossed word to start again.';
}
document.querySelector('#reset').onclick = () => {
  words.forEach(w => w.setAttribute('aria-pressed', 'false'));
  read();
};
read();
