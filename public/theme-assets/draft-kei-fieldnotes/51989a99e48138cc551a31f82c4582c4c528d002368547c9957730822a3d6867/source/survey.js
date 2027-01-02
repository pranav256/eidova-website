const tiles = [...document.querySelectorAll('.mosaic button')];
const notes = document.querySelectorAll('li span');
const turns = tiles.map(tile => Number(tile.dataset.start));

function render() {
  tiles.forEach((tile, index) => {
    const angle = turns[index] * 90;
    tile.style.setProperty('--turn', `${angle}deg`);
    notes[index].textContent = angle ? `${angle}° offset` : 'Aligned';
    tile.setAttribute('aria-describedby', `note-${index}`);
    notes[index].id = `note-${index}`;
  });
  const fitted = turns.filter(turn => turn === 0).length;
  document.querySelector('output').value = fitted === 3 ? 'All three joints meet.' : `${fitted} of 3 tiles aligned`;
}

tiles.forEach((tile, index) => tile.addEventListener('click', () => {
  turns[index] = (turns[index] + 1) % 4;
  render();
}));
document.querySelector('#reset').addEventListener('click', () => {
  tiles.forEach((tile, index) => { turns[index] = Number(tile.dataset.start); });
  render();
});
render();
