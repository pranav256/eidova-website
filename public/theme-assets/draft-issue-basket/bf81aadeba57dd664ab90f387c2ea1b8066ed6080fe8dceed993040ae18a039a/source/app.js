const form = document.querySelector('form');
const term = document.querySelector('#term');
const pages = document.querySelector('#pages');
const proof = document.querySelector('#line');
const statusLine = document.querySelector('#status');
const select = document.querySelector('#select');
function clearProof(message) {
  proof.textContent = '';
  document.querySelector('#letter').textContent = '';
  statusLine.textContent = message;
  select.disabled = true;
}
function format() {
  const heading = term.value.trim();
  const tokens = pages.value.trim().split(/[,\s]+/);
  if (!heading || tokens.some(v => !/^[1-9]\d{0,3}$/.test(v))) {
    clearProof('Use a heading and individual pages from 1 to 9999.');
    return;
  }
  const sorted = [...new Set(tokens.map(Number))].sort((a,b) => a - b);
  const ranges = [];
  for (let i = 0; i < sorted.length; i++) {
    const first = sorted[i];
    while (sorted[i + 1] === sorted[i] + 1) i++;
    const last = sorted[i];
    if (last - first >= 2) ranges.push(first + '–' + last);
    else if (first !== last) ranges.push(first,last);
    else ranges.push(first);
  }
  document.querySelector('#letter').textContent = Array.from(heading)[0].toLocaleUpperCase();
  proof.textContent = heading + ', ' + ranges.join(', ');
  statusLine.textContent = sorted.length === 1 ? '1 distinct page' : sorted.length + ' distinct pages';
  select.disabled = false;
}
form.oninput = () => clearProof('Format the updated entry to see the proof.');
form.onsubmit = event => { event.preventDefault(); format(); };
select.onclick = () => {
  const range = document.createRange();
  range.selectNodeContents(proof);
  const selection = window.getSelection();
  selection.removeAllRanges();
  selection.addRange(range);
  statusLine.textContent = 'Entry selected. Use your copy command.';
};
format();
