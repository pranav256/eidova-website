const form = document.querySelector('form');
const proof = document.querySelector('#proof');
const lettering = document.querySelector('#name');
const save = document.querySelector('#save');
const saveStatus = document.querySelector('#save-status');

function setPlate() {
  const name = form.elements.reader.value.trim();
  const animal = form.elements.animal.value;
  for (const id of ['owl', 'moth']) {
    document.getElementById(id).setAttribute('display', animal === id ? 'inline' : 'none');
  }
  proof.setAttribute('color', form.elements.ink.value);
  proof.querySelector('title').textContent = `${animal === 'owl' ? 'Night owl' : 'Atlas moth'} bookplate ${name ? `for ${name}` : 'with a blank signature line'}`;
  lettering.textContent = name;
  lettering.setAttribute('font-size', '32');
  const width = lettering.getComputedTextLength();
  if (width > 250) lettering.setAttribute('font-size', String(32 * 250 / width));
  save.href = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(proof));
  saveStatus.textContent = `Artwork ready: ${name || 'blank'} ${animal} in ${form.elements.ink.value === '#d24b1f' ? 'vermilion' : 'fern green'}.`;
}

form.hidden = false;
form.addEventListener('submit', event => {
  event.preventDefault();
  save.focus();
});
form.addEventListener('input', setPlate);
form.addEventListener('reset', () => requestAnimationFrame(setPlate));
setPlate();
