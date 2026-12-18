const wall = document.querySelector('#wall');
const original = [...wall.children];
const notes = ['Ochre stair carries the gaze up and right. Its steps sharpen the diagonal in the neighboring sails.', 'Signal flags cuts across the two heavier silhouettes. Its unprinted paper leaves a pause between them.', 'Garden gate anchors the center with a dark arch. The sails and stairs seem to lean into it.'];
function describe() {
  document.querySelector('[role=status]').textContent = notes[wall.children[1].dataset.print];
}
for (const print of original) print.querySelector('button').onclick = event => {
  const order = [...wall.children];
  const i = order.indexOf(print), j = (i+1)%3;
  [order[i], order[j]] = [order[j], order[i]];
  wall.replaceChildren(...order);
  event.currentTarget.focus();
  describe();
};
document.querySelector('#reset').onclick = () => { wall.replaceChildren(...original); describe(); };
describe();
