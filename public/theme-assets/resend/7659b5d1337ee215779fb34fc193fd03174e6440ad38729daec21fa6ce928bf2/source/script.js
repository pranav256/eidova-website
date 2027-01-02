const preference = matchMedia('(prefers-color-scheme: dark)');
function applyMode() {
  const mode = new URLSearchParams(location.search).get('mode');
  document.documentElement.dataset.mode = ['dark', 'light'].includes(mode) ? mode : preference.matches ? 'dark' : 'light';
}
preference.addEventListener('change', applyMode);
applyMode();

const fields = [...document.querySelectorAll('#edit input,#edit textarea')];
const lines = [...document.querySelectorAll('#lines>*')];
const sizes = [...document.querySelectorAll('.sizes button')];
const sample = document.querySelector('article');
const note = document.querySelector('[role=status]');
let pair = '';
function measure() {
  const clipped = lines.flatMap((line,i) => line.scrollWidth>line.clientWidth ? [['sender','subject','preview'][i]] : []);
  document.querySelector('output').textContent = sample.offsetWidth+' pixels wide. '+(clipped.length ? 'Clipped text in '+clipped.join(' and ')+'.' : 'All three lines fit.');
}
function update() {
  const [sender,subject,preview] = fields.map(field => field.value.trim());
  lines.forEach((line,i) => line.textContent = [sender,subject,preview][i] || ['No sender','No subject','No preview'][i]);
  document.querySelector('#avatar').textContent = [...sender][0]?.toUpperCase() || '·';
  pair = subject+'\n'+preview;
  document.querySelector('#save').href = 'data:text/plain;charset=utf-8,'+encodeURIComponent(sender+'\n'+pair);
  document.querySelector('#copy').disabled = !subject && !preview;
  note.textContent='Local preview only. No mail is sent.';
  measure();
}
function resize(index) {
  sizes.forEach((b,i) => b.setAttribute('aria-pressed',String(i===index)));
  sample.style.maxWidth = ['min(14rem, 72%)','min(20rem, 87%)','100%'][index];
  measure();
}
sizes.forEach((button,i) => button.onclick = () => resize(i));
fields.forEach(field => field.oninput=update);
document.querySelector('#copy').onclick = async () => {
  try {
    await navigator.clipboard.writeText(pair);
    note.textContent='Subject and preview copied.';
  } catch {
    note.textContent='Clipboard access unavailable. Use Save draft to keep a text file.';
  }
};
window.addEventListener('resize',measure);
resize(1);
update();
