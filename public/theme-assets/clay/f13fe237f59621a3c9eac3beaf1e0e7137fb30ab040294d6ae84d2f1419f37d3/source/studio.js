const studio = document.querySelector('#studio');
const ring = document.querySelector('.ring');
const order = [...document.querySelectorAll('#order li')];
const feedback = document.querySelector('#feedback');
const undo = document.querySelector('#undo');
const names = new Map([...studio.querySelectorAll('input')].map(input => [input.value, input.parentElement.textContent.trim()]));
const patterns = {
  orchard: ['plum', 'pine', 'milk', 'plum', 'honey', 'milk'],
  dune: ['honey', 'brick', 'milk', 'milk'],
  tide: ['pine', 'milk', 'pine', 'plum', 'milk', 'milk'],
};
const historyStack = [];
let colours = order.map(item => item.textContent.toLowerCase());
let glaze = studio.querySelector('input:checked').value;

function render() {
  const counts = new Map();
  colours.forEach((colour, index) => {
    const bead = ring.children[index];
    bead.className = colour;
    bead.setAttribute('aria-label', `Bead ${index + 1}, ${names.get(colour)}. Apply ${names.get(glaze)}`);
    order[index].textContent = names.get(colour);
    counts.set(colour, (counts.get(colour) ?? 0) + 1);
  });
  document.querySelector('#counts').textContent = [...counts].map(([colour, total]) => `${total} ${names.get(colour)}`).join(', ');
  document.querySelector('#chosen').textContent = names.get(glaze);
  undo.disabled = historyStack.length === 0;
}

function change(next, message) {
  if (colours.every((colour, index) => colour === next[index])) {
    feedback.textContent = 'Those colours are already in place.';
    return;
  }
  historyStack.push(colours);
  colours = next;
  render();
  feedback.textContent = message;
}

order.forEach((item, index) => {
  const bead = document.createElement('button');
  bead.type = 'button';
  bead.textContent = String(index + 1);
  bead.style.setProperty('--angle', `${index * 360 / order.length}deg`);
  bead.addEventListener('click', () => {
    const next = [...colours];
    next[index] = glaze;
    change(next, `Bead ${index + 1} is now ${names.get(glaze)}.`);
  });
  ring.append(bead);
});

studio.querySelector('fieldset').addEventListener('change', event => {
  glaze = event.target.value;
  render();
  feedback.textContent = `Choose a bead to apply ${names.get(glaze)}.`;
});
for (const button of studio.querySelectorAll('[data-pattern]')) {
  button.addEventListener('click', () => {
    const repeat = patterns[button.dataset.pattern];
    change(order.map((item, index) => repeat[index % repeat.length]), `${button.textContent} applied. Undo restores your previous design.`);
  });
}
undo.addEventListener('click', () => {
  colours = historyStack.pop();
  render();
  feedback.textContent = 'Previous design restored.';
});
document.querySelector('#export').addEventListener('click', () => {
  const lines = colours.map((colour, index) => `${index + 1}. ${names.get(colour)}`);
  const text = ['Loop & Kiln', 'String clockwise from the top.', ...lines, '', document.querySelector('#counts').textContent].join('\n');
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
  link.download = 'loop-and-kiln.txt';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
  feedback.textContent = 'Check your downloads for loop-and-kiln.txt. You can also copy the bead list below.';
});
render();
studio.hidden = false;
