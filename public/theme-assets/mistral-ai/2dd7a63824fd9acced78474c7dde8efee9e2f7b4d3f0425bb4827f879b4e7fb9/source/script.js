const form = document.querySelector('form');
const get = id => document.getElementById(id);
const boardPrices = {40:3,60:4,80:5};

function estimate() {
  const length = Number(form.elements.namedItem('length').value);
  const count = Number(get('boxes').value);
  const litres = length * 25 * 20 * count / 1000;
  const bags = Math.ceil(litres / 20);
  const boards = 4 * count;
  const items = [
    ['sides',`${boards} side boards · ${length} cm`,boards * boardPrices[length]],
    ['ends',`${boards} end boards · 25 cm`,boards * 2],
    ['bases',`${count} base ${count === 1 ? 'kit' : 'kits'}`,count * 9],
    ['bags',`${bags} ${bags === 1 ? 'bag' : 'bags'} of soil · 20 litres each`,bags * 6]
  ];
  let total = 0;
  for (const [id,label,price] of items) {
    get(id).textContent = label;
    get(id).nextElementSibling.textContent = `€${price}`;
    total += price;
  }
  get('cost').value = `€${total}`;
  get('size').textContent = `${length} × 25 × 20 cm`;
  get('volume').textContent = `${count} ${count === 1 ? 'box' : 'boxes'} · ${litres} litres of soil in total`;
  get('box').setAttribute('transform',`translate(360 0) scale(${.55 + length / 140} 1) translate(-360 0)`);
}
form.addEventListener('change',estimate);
get('reset-plan').onclick = () => {
  form.reset();
  estimate();
};
estimate();
