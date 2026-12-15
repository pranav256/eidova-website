const people = document.querySelector('#people');
const serving = document.querySelector('#serving');
const capacity = document.querySelector('#capacity');
const next = document.querySelector('#next');
const back = document.querySelector('#back');
const basket = document.querySelector('#batch');
let round = 0;

function arrange() {
  const total = Number(people.value) * Number(serving.value);
  const size = Number(capacity.value);
  const rounds = Math.ceil(total / size);
  const pieces = Math.min(total - round * size, size);
  document.querySelector('#wrappers').textContent = total;
  document.querySelector('#filling').textContent = `${total * 15} g`;
  document.querySelector('#rounds').textContent = rounds;
  document.querySelector('#batch-label').textContent = `Basket ${round + 1} of ${rounds} holds ${pieces}.`;
  document.querySelector('#basket-title').textContent = `Steamer with ${pieces} of ${size} places filled`;
  next.disabled = round === rounds - 1;
  back.disabled = round === 0;
  const ring = Math.min(8, size);
  basket.replaceChildren();
  for (let i = 0; i < pieces; i++) {
    const item = document.createElementNS('http://www.w3.org/2000/svg', 'use');
    item.setAttribute('href', '#dumpling');
    const position = i < ring ? `rotate(${i * 360 / ring}) translate(0 -121)` : `translate(0 ${i === ring ? -35 : 35})`;
    item.setAttribute('transform', `translate(210 210) ${position}`);
    basket.append(item);
  }
}
document.querySelector('fieldset').addEventListener('change', () => {
  round = 0;
  arrange();
});
next.addEventListener('click', () => {
  round++;
  arrange();
  if (next.disabled) back.focus();
});
back.addEventListener('click', () => {
  round--;
  arrange();
  if (back.disabled) next.focus();
});
arrange();
