const bays = [...document.querySelectorAll('.bays button')];
const cargo = document.querySelector('#cargo');
const message = document.querySelector('output');
const initial = [3, 2, 0, 1, 0];
const stacks = [...initial];
let origin = null;

function render() {
  cargo.replaceChildren();
  let right = 0;
  stacks.forEach((count, index) => {
    right += count * (index + 1);
    const bay = bays[index];
    bay.setAttribute('aria-pressed', String(origin === index));
    bay.querySelector('span').textContent = `${count} ${count === 1 ? 'crate' : 'crates'}`;
    for (let row = 0; row < count; row++) {
      const crate = document.createElementNS(cargo.namespaceURI, 'use');
      crate.setAttribute('href', '#box');
      crate.setAttribute('x', 264 + index * 168);
      crate.setAttribute('y', 171 - row * 52);
      cargo.append(crate);
    }
  });
  document.querySelector('#left').textContent = `${36 - right} N`;
  document.querySelector('#right').textContent = `${right} N`;
  if (origin !== null) message.value = `Move one crate from bay ${origin + 1}. Choose a destination or press the same bay to cancel.`;
  else if (right === 18) message.value = 'Balanced. Each support carries 18 N.';
  else message.value = `${right > 18 ? 'Right' : 'Left'} side heavier by ${Math.abs(36 - 2 * right)} N. Pick a loaded bay.`;
}

bays.forEach((bay, index) => bay.addEventListener('click', () => {
  if (origin === null) {
    if (!stacks[index]) {
      message.value = 'This bay is empty. Pick a loaded bay.';
      return;
    }
    origin = index;
  } else if (origin === index) {
    origin = null;
  } else if (stacks[index] === 3) {
    message.value = `Bay ${index + 1} is full. Choose another destination for the crate from bay ${origin + 1}.`;
    return;
  } else {
    stacks[origin]--;
    stacks[index]++;
    origin = null;
  }
  render();
}));

document.querySelector('#reset').addEventListener('click', () => {
  origin = null;
  stacks.splice(0, stacks.length, ...initial);
  render();
});
render();
