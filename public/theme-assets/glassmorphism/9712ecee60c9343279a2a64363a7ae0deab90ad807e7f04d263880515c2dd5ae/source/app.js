const radius = document.querySelector('#radius');
const choices = document.querySelectorAll('fieldset button');
const group = document.querySelector('#split');
let count = 8;
function compare() {
  const r = radius.valueAsNumber;
  const factor = Math.cbrt(count);
  const small = r / factor;
  const area = 4 * Math.PI * r * r;
  const columns = count === 8 ? 4 : 2;
  const step = small * 41;
  document.querySelector('#size').value = `${r} cm`;
  document.querySelector('#single').setAttribute('transform', `translate(160 122) scale(${r * .19})`);
  group.replaceChildren();
  for (let i = 0; i < count; i++) {
    const bubble = document.createElementNS(group.namespaceURI, 'use');
    const x = 540 + (i % columns - (columns - 1) / 2) * step;
    const y = 122 + (Math.floor(i / columns) - (count / columns - 1) / 2) * step;
    bubble.setAttribute('href', '#sphere');
    bubble.setAttribute('transform', `translate(${x} ${y}) scale(${small * .19})`);
    group.append(bubble);
  }
  choices.forEach(button => button.setAttribute('aria-pressed', String(+button.textContent === count)));
  document.querySelector('#description').textContent = `One sphere of radius ${r} cm beside ${count} spheres of radius ${small.toFixed(2)} cm each.`;
  document.querySelector('#area').textContent = `${area.toFixed(1)} cm²`;
  document.querySelector('#many').textContent = `${count} bubbles`;
  document.querySelector('#total').textContent = `${(area * factor).toFixed(1)} cm²`;
  document.querySelector('#result').textContent = `${Math.round((factor - 1) * 100)}% more film. Each new radius is ${small.toFixed(2)} cm.`;
}
choices.forEach(button => button.addEventListener('click', () => { count = +button.textContent; compare(); }));
radius.addEventListener('input', compare);
document.querySelector('#reset').addEventListener('click', () => { count = 8; radius.value = radius.defaultValue; compare(); });
compare();
