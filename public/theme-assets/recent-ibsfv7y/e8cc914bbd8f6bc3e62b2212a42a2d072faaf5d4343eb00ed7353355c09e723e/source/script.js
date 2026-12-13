const cards = [...document.querySelectorAll('figure')];
const rack = document.querySelector('.rail');
const message = document.querySelector('#note');
const nameField = document.querySelector('#to');
let current = 0;

function step(delta) {
  current = (current + delta + cards.length) % cards.length;
  cards.forEach((card, index) => {
    card.className = ['current','next','previous'][(index - current + cards.length) % cards.length];
    card.setAttribute('aria-hidden',String(index !== current));
  });
  const title = cards[current].querySelector('figcaption').textContent.split(' · ')[1];
  document.querySelector('#selection').textContent = title;
  document.querySelector('#number').textContent = `${current+1} of ${cards.length}`;
  document.querySelector('#number').setAttribute('aria-label',`${title}, ${current+1} of ${cards.length}`);
}

function proof() {
  document.querySelector('#length').textContent = `${message.value.length} / 220`;
  document.querySelector('#recipient').textContent = nameField.value;
  document.querySelector('#message').textContent = message.value;
}

document.querySelector('#prev').addEventListener('click', () => step(-1));
document.querySelector('#next').addEventListener('click', () => step(1));
document.querySelector('.stepper').addEventListener('keydown',event => {
  if (event.key === 'ArrowRight') step(1);
  if (event.key === 'ArrowLeft') step(-1);
});
rack.addEventListener('pointerdown', event => {
  if (!event.isPrimary || event.button !== 0) return;
  rack.setPointerCapture(event.pointerId);
  const start = event.clientX;
  rack.onpointerup = end => {
    if (Math.abs(end.clientX - start) > 35) step(end.clientX < start ? 1 : -1);
  };
  rack.onlostpointercapture = () => { rack.onpointerup = null; };
});
document.querySelector('#write').addEventListener('input',proof);
window.addEventListener('beforeprint',proof);
step(0);
proof();
document.querySelector('.stepper').hidden = false;
