const get = id => document.getElementById(id);
const essay = get('essay');
const list = document.querySelector('ol');
const entries = new Set();
let passage = '';
function preview(text) {
  passage = text.trim();
  get('excerpt').hidden = !passage;
  get('excerpt').textContent = passage;
  get('save').disabled = !passage || entries.has(passage);
  get('status').textContent = entries.has(passage) ? 'Already in your book.' : '';
}
document.addEventListener('selectionchange',() => {
  const range = getSelection();
  if (!range || range.isCollapsed || !essay.contains(range.anchorNode) || !essay.contains(range.focusNode)) return;
  get('paragraph').value = '';
  preview(range.toString());
});
get('paragraph').onchange = event => {
  getSelection()?.removeAllRanges();
  const item = essay.children[Number(event.target.value)-1];
  preview(item ? item.textContent : '');
};
get('save').onclick = () => {
  if (!passage || entries.has(passage)) return;
  const text = passage;
  entries.add(text);
  const li = document.createElement('li');
  const flower = document.createElementNS('http://www.w3.org/2000/svg','svg');
  flower.setAttribute('viewBox','-50 -50 100 100');
  flower.setAttribute('aria-hidden','true');
  const use = document.createElementNS(flower.namespaceURI,'use');
  use.setAttribute('href','#bloom');
  flower.append(use);
  const button = document.createElement('button');
  button.textContent = 'Remove passage';
  button.onclick = () => {
    const next = (li.nextElementSibling || li.previousElementSibling)?.querySelector('button');
    li.remove();
    entries.delete(text);
    get('count').textContent = entries.size;
    preview(passage);
    get('status').textContent = 'Passage removed.';
    (next || get('paragraph')).focus();
  };
  li.append(flower,text,button);
  list.append(li);
  get('paragraph').value = '';
  preview('');
  get('count').textContent = entries.size;
  get('status').textContent = 'Passage saved for this visit.';
  get('paragraph').focus();
};
