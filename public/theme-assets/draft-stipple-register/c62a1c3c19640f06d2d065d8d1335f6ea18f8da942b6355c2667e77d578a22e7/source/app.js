const inputs = [...document.querySelectorAll('input')];
const values = document.querySelectorAll('output');
const layers = document.querySelectorAll('#column i');
function measure() {
  const valid = inputs.every(el => el.validity.valid);
  const sum = valid ? inputs.reduce((s, el) => s + el.valueAsNumber, 0) : 0;
  inputs.forEach((input,i) => {
    const percentage = sum ? input.valueAsNumber * 100 / sum : 0;
    values[i].value = sum ? percentage.toFixed(1) + '%' : '—';
    layers[i].style.height = percentage + '%';
  });
  document.querySelector('#total').textContent = !valid ? 'Enter 0 to 9999 g in steps of 0.1.' : sum ? 'Total ' + Number(sum.toFixed(1)) + ' g' : 'Add some mass to start.';
}
inputs.forEach(input => input.oninput = measure);
document.querySelector('button').onclick = () => {
  inputs.forEach(input => input.value = input.defaultValue);
  measure();
};
measure();
