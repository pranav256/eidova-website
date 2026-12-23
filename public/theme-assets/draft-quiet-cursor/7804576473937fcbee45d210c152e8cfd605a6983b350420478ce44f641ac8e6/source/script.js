const scheme = matchMedia('(prefers-color-scheme: dark)');
const setMode = () => { document.body.dataset.mode = scheme.matches ? 'dark' : 'light'; };
setMode();
scheme.addEventListener('change',setMode);

const form = document.querySelector('form');
const words = document.querySelector('#words');
const tracking = document.querySelector('#tracking');
const proof = document.querySelector('#result');
const notice = document.querySelector('#notice');
const guidance = notice.textContent;
function update() {
  const text = words.value.trim();
  words.setCustomValidity(text ? '' : 'Enter the words for your sign.');
  proof.textContent = text;
  proof.style.letterSpacing = `${tracking.valueAsNumber/100}em`;
  document.querySelector('output').value = `${tracking.value}%`;
  tracking.setAttribute('aria-valuetext',`${tracking.value} percent`);
  notice.textContent = guidance;
}
form.addEventListener('input',update);
form.addEventListener('submit',event=>{
  event.preventDefault();
  const lines = ['Soft Corner · Lettering brief',words.value.trim(),`Letter spacing ${tracking.value}%`,document.querySelector('#place').value];
  const file = document.createElement('a');
  file.href = 'data:text/plain;charset=utf-8,'+encodeURIComponent(lines.join('\n'));
  file.download = 'lettering-brief.txt';
  file.click();
  notice.textContent = 'Download requested for lettering-brief.txt.';
});
update();
form.hidden = false;
