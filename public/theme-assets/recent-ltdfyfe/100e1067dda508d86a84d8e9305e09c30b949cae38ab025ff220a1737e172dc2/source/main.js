const pieces = document.querySelectorAll('.objects button');
const [title, material, story] = document.querySelector('#note').children;
const notes = [
  [title.textContent, material.textContent, story.textContent],
  ['Loop vase', 'Porcelain, 25 cm', 'I joined two curved halves around a paper ring. A thin orange band marks the join at the neck.'],
  ['High bowl', 'Black stoneware, 16 cm', 'A narrow foot lifts the bowl off the table. I left the orange rim bare of the dark outer glaze.']
];
pieces.forEach((piece, index) => piece.addEventListener('click', () => {
  for (const other of pieces) other.setAttribute('aria-pressed', String(other === piece));
  [title.textContent, material.textContent, story.textContent] = notes[index];
}));
