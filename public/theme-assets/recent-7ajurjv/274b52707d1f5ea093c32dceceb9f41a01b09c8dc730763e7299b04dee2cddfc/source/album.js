const drawings = document.querySelectorAll('article');
const choices = document.querySelectorAll('input[name="place"]');
const viewer = document.querySelector('dialog');

function selectDrawing(choice) {
  for (const drawing of drawings) drawing.hidden = drawing.id !== choice.getAttribute('aria-controls');
}

for (const choice of choices) choice.addEventListener('change', () => selectDrawing(choice));

document.querySelector('#enlarge').addEventListener('click', () => {
  const drawing = document.querySelector('article:not([hidden])');
  const print = drawing.querySelector('img');
  viewer.querySelector('strong').textContent = drawing.querySelector('h2').textContent;
  viewer.querySelector('img').src = print.src;
  viewer.querySelector('img').alt = print.alt;
  viewer.showModal();
});

selectDrawing(document.querySelector('input[name="place"]:checked'));
document.querySelector('.picker').hidden = false;
