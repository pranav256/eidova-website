const form = document.querySelector('form');
const count = document.querySelector('#count');
const bays = document.querySelector('#bays');
const prices = { doors: 170, shelves: 120, drawers: 220 };
const choices = ['doors','shelves','drawers','shelves'].map((initial,index) => {
  const label = document.createElement('label');
  const selector = document.createElement('select');
  label.textContent = `Bay ${index+1}`;
  for (const name of Object.keys(prices)) {
    selector.add(new Option(name[0].toUpperCase()+name.slice(1), name, name === initial, name === initial));
  }
  label.append(selector);
  bays.append(label);
  return selector;
});

function render() {
  const size = Number(count.value);
  const span = 161 * size + 15;
  const finish = form.elements.wood.value;
  const parts = choices.slice(0,size).map(select => select.value);
  const total = parts.reduce((sum,part) => sum + prices[part],400);
  choices.forEach((select,index) => { select.parentElement.hidden = index >= size; });
  document.querySelector('#case').setAttribute('transform', `translate(${430-span/2} 313)`);
  document.querySelector('#leg').setAttribute('transform',`translate(${span})`);
  document.querySelector('#shadow').setAttribute('cx',span/2);
  document.querySelector('#shadow').setAttribute('rx',span/2+31);
  document.querySelector('#body').setAttribute('width',span);
  document.querySelector('#lid').setAttribute('width',span);
  document.querySelector('figure').dataset.finish = finish;
  document.querySelector('#fronts').replaceChildren(...parts.map((part,index) => {
    const front = document.createElementNS('http://www.w3.org/2000/svg','use');
    front.setAttribute('href',`#${part}`);
    front.setAttribute('x',10+index*161);
    front.setAttribute('y',11);
    return front;
  }));
  document.querySelector('#dimensions').textContent = `${size*50} × 42 × 70 cm`;
  document.querySelector('#description').textContent = `${finish} cabinet, ${size*50} cm wide. From left to right, ${parts.join(', ')}.`;
  document.querySelector('output').textContent = `$${total}`;
  const costs = parts.map(part => `${part} $${prices[part]}`);
  document.querySelector('#breakdown').textContent = `Frame $400 + ${costs.join(' + ')} = $${total}`;
}
form.addEventListener('change',render);
form.addEventListener('reset',()=> requestAnimationFrame(render));
render();
form.hidden = false;
