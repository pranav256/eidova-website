const sequence = document.querySelector('#sequence');
const original = [...sequence.children];
const correct = ['ferry', 'bell', 'bridge', 'dawn'];
const feedback = document.querySelector('#feedback');
const ending = document.querySelector('#ending');

function update() {
  [...sequence.children].forEach((item, index, items) => {
    item.querySelector('.position').textContent = String(index + 1).padStart(2, '0');
    item.querySelector('[data-move="-1"]').disabled = index === 0;
    item.querySelector('[data-move="1"]').disabled = index === items.length - 1;
  });
}
sequence.addEventListener('click', event => {
  const button = event.target.closest('button[data-move]');
  if (!button || button.disabled) return;
  const item = button.closest('li');
  const earlier = button.dataset.move === '-1';
  const neighbor = earlier ? item.previousElementSibling : item.nextElementSibling;
  if (!neighbor) return;
  if (earlier) sequence.insertBefore(item, neighbor);
  else sequence.insertBefore(neighbor, item);
  ending.hidden = true;
  update();
  (button.disabled ? item.querySelector(`button[data-move="${earlier ? '1' : '-1'}"]`) : button).focus();
  feedback.textContent = `${item.querySelector('h3').textContent} is now fragment ${[...sequence.children].indexOf(item) + 1} of 4. Check the crossing when you are ready.`;
});
document.querySelector('#check').addEventListener('click', () => {
  const items = [...sequence.children];
  const matches = items.filter((item, index) => item.dataset.event === correct[index]).length;
  if (matches !== 4) {
    const hints = ['The ferry leaves at nine, before the midnight bell.', 'After the ferry, the midnight bell sends the traveler to the bridge.', 'The loose board is crossed after midnight, while the eastern sky is black.', 'The lantern reaches the far bank at first light.'];
    const first = items.findIndex((item, index) => item.dataset.event !== correct[index]);
    feedback.textContent = `${matches} of 4 fragments in place. ${hints[first]} Your order is kept so you can revise it.`;
    return;
  }
  const assembled = document.querySelector('#assembled');
  assembled.replaceChildren(...items.map(item => {
    const paragraph = document.createElement('p');
    paragraph.textContent = item.querySelector('article > p').textContent;
    return paragraph;
  }));
  ending.hidden = false;
  feedback.textContent = 'All four fragments follow the night. The recovered reading is open below.';
});
document.querySelector('#reset').addEventListener('click', () => {
  sequence.replaceChildren(...original);
  ending.hidden = true;
  document.querySelector('#assembled').replaceChildren();
  feedback.textContent = 'Original scattered order restored. Read the time clues and begin again.';
  update();
});
update();
