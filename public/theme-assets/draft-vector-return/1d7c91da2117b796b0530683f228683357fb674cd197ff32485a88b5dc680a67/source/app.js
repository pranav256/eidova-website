const plans = [
  {start: [1, 2, 2, 1], target: [3, 2, 2, 3]},
  {start: [1, 0, 0, 2], target: [1, 3, 3, 2]},
  {start: [2, 3, 1, 0], target: [2, 2, 1, 2]}
];
const sheet = document.querySelector('#sheet');
const heights = [...document.querySelectorAll('.heights select')];
const model = document.querySelector('#model');
const centres = [[240, 275], [308, 309], [172, 309], [240, 343]];
const profiles = ['Front', 'Right'].map(name => {
  const view = document.createElement('div');
  const diagram = document.createElement('div');
  diagram.className = 'diagram';
  diagram.setAttribute('aria-hidden', 'true');
  const caption = document.createElement('p');
  view.append(name, diagram, caption);
  document.querySelector('#profiles').append(view);
  return {diagram, caption};
});
function draw() {
  const values = heights.map(select => Number(select.value));
  model.replaceChildren();
  values.forEach((height, i) => {
    const [x, y] = centres[i];
    for (let z = 0; z < height; z++) {
      const block = document.createElementNS(model.namespaceURI, 'use');
      block.setAttribute('href', '#cube');
      block.setAttribute('x', x);
      block.setAttribute('y', y - 72 * z);
      model.append(block);
    }
  });
  const [bl, br, fl, fr] = values;
  const projections = [Math.max(bl, fl), Math.max(br, fr), Math.max(fl, fr), Math.max(bl, br)];
  const {target} = plans[sheet.selectedIndex];
  profiles.forEach(({diagram, caption}, i) => {
    const col = i * 2;
    diagram.replaceChildren();
    for (let level = 3; level > 0; level--) {
      for (const j of [col, col + 1]) {
        const cell = document.createElement('span');
        cell.classList.toggle('wanted', target[j] >= level);
        cell.classList.toggle('filled', projections[j] >= level);
        diagram.append(cell);
      }
    }
    caption.textContent = `Now ${projections[col]}, ${projections[col + 1]}. Goal ${target[col]}, ${target[col + 1]}.`;
  });
  document.querySelector('#description').textContent = `Stack heights. Back ${bl} and ${br}. Front ${fl} and ${fr}.`;
  document.querySelector('figcaption').textContent = `${model.childElementCount} cubes in the model`;
  const matches = projections.filter((value, i) => value === target[i]).length;
  document.querySelector('[role=status]').textContent = matches === 4 ? 'Both views match. Try another drawing.' : `${matches} of 4 columns match.`;
}
function reset() {
  heights.forEach((select, i) => { select.value = plans[sheet.selectedIndex].start[i]; });
  draw();
}
heights.forEach(select => {
  for (let n = 0; n <= 3; n++) select.add(new Option(n, n));
  select.addEventListener('change', draw);
});
sheet.addEventListener('change', reset);
document.querySelector('#reset').addEventListener('click', reset);
document.querySelector('#mode').addEventListener('click', event => {
  const dark = document.documentElement.dataset.mode === 'light';
  document.documentElement.dataset.mode = dark ? 'dark' : 'light';
  event.currentTarget.setAttribute('aria-pressed', String(dark));
});
reset();
