const get = id => document.getElementById(id);
const patterns = [[0, 2, 5], [1, 2, 6], [0, 3, 4]];
const delays = [3, 6, 1];
let current = 0;
function draw() {
  const shift = get('shift').valueAsNumber;
  const green = patterns[current];
  const blue = green.map(i => (i + delays[current] + shift) % 8);
  const together = green.filter(i => blue.includes(i)).length;
  const beats = get('beats');
  beats.replaceChildren();
  for (let i = 1; i <= 8; i++) {
    const number = document.createElement('span');
    number.textContent = i;
    beats.append(number);
  }
  for (const row of [green, blue]) {
    for (let i = 0; i < 8; i++) {
      const mark = document.createElement('i');
      if (row.includes(i)) mark.className = row === green ? 'green' : 'blue';
      beats.append(mark);
    }
  }
  const describe = row => row.map(i => i + 1).join(', ');
  beats.setAttribute('aria-label', 'Diamonds at beats ' + describe(green) + '. Dots at beats ' + describe(blue));
  get('offset').textContent = shift + (shift === 1 ? ' beat' : ' beats');
  get('match').value = together === 3 ? 'All three match!' : together + ' of 3 match';
}
get('shift').oninput = draw;
get('change').onclick = () => {
  current = (current + 1) % patterns.length;
  get('shift').value = 0;
  draw();
};
draw();
