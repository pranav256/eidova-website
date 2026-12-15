const diameter = document.querySelector('#diameter');
const less = document.querySelector('#less');
const more = document.querySelector('#more');
const keep = document.querySelector('#keep');
const comparison = document.querySelector('#comparison');
let reference = null;

function measure() {
  const mm = diameter.valueAsNumber;
  const valid = diameter.validity.valid;
  const size = valid ? mm : 17.5;
  document.querySelector('#band').setAttribute('transform', `translate(240 249) scale(${.68 + (size - 12) / 32})`);
  document.querySelector('#dimension').textContent = valid ? `${mm.toFixed(1)} mm` : '';
  document.querySelector('#length').value = valid ? `${(mm * Math.PI).toFixed(1)} mm` : '—';
  less.disabled = !valid || mm <= 12;
  more.disabled = !valid || mm >= 26;
  keep.disabled = !valid && reference === null;
  keep.textContent = reference === null ? 'Keep this reading' : 'Clear comparison';
  comparison.textContent = '';
  if (!valid) {
    comparison.textContent = 'Enter 12 to 26 mm in steps of 0.1.';
  } else if (reference !== null) {
    const difference = Math.PI * (mm - reference);
    const change = difference === 0 ? 'Change the diameter to compare.' : `${Math.abs(difference).toFixed(1)} mm ${difference > 0 ? 'longer' : 'shorter'} around.`;
    comparison.textContent = `First diameter ${reference.toFixed(1)} mm. ${change}`;
  }
}
diameter.addEventListener('input', measure);
less.addEventListener('click', () => { diameter.stepDown(); measure(); });
more.addEventListener('click', () => { diameter.stepUp(); measure(); });
keep.addEventListener('click', () => {
  reference = reference === null ? diameter.valueAsNumber : null;
  measure();
});
measure();
