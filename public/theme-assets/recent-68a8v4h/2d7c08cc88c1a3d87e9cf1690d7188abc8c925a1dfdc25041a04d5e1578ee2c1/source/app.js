const lengthControl = document.querySelector('#length');
const phase = document.querySelector('#phase');
const bobs = document.querySelectorAll('.bob');
function draw() {
  const duration = 2 * Math.PI / Math.sqrt(9.81);
  const time = phase.valueAsNumber / 100 * duration;
  const metres = lengthControl.valueAsNumber / 100;
  [1, metres].forEach((length, index) => {
    const angle = 12 * Math.cos(time * Math.sqrt(9.81 / length));
    const bob = bobs[index];
    bob.setAttribute('transform', 'rotate(' + angle + ')');
    bob.querySelector('line').setAttribute('y2', length * 200);
    bob.querySelector('circle').setAttribute('cy', length * 200);
  });
  document.querySelector('#period').value = 'Silver · ' + (duration * Math.sqrt(metres)).toFixed(2) + ' s';
  document.querySelector('#time').value = time.toFixed(2) + ' s';
  document.querySelector('#cm').value = lengthControl.value + ' cm';
}
phase.oninput = lengthControl.oninput = draw;
document.querySelector('button').onclick = () => { lengthControl.value = '100'; draw(); };
draw();
