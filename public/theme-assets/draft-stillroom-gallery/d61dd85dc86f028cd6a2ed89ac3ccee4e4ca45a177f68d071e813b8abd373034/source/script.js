const frame = document.querySelector('#frame');
const lift = document.querySelector('#lift');
const tone = document.querySelector('#tone');
const toggle = document.querySelector('#toggle');
const shapes = document.querySelectorAll('[data-frame]');
let selected = shapes[0];
let visible = true;
function draw() {
  for (const button of shapes) {
    button.setAttribute('aria-pressed', button === selected);
    document.getElementById(button.dataset.frame).setAttribute('display', button === selected ? 'inline' : 'none');
  }
  frame.setAttribute('display', visible ? 'inline' : 'none');
  frame.setAttribute('stroke', tone.value);
  frame.setAttribute('transform', 'translate(0 ' + -Number(lift.value) + ')');
  toggle.textContent = visible ? 'Remove glasses' : 'Put glasses on';
  const label = visible ? selected.textContent + ' in ' + tone.selectedOptions[0].text : 'No glasses';
  document.querySelector('#result').value = label;
  document.querySelector('#portrait').textContent = 'Illustrated portrait. ' + label;
}
shapes.forEach(button => button.addEventListener('click', () => { selected = button; visible = true; draw(); }));
toggle.addEventListener('click', () => { visible = !visible; draw(); });
for (const field of [tone,lift]) field.addEventListener('input', () => { visible = true; draw(); });
draw();
