const form = document.querySelector('form');
const ink = document.querySelector('#ink');
const angle = document.querySelector('#angle');
const width = document.querySelector('#width');
const preview = document.querySelector('.print');
function draw() {
  const band = width.valueAsNumber;
  const direction = angle.valueAsNumber;
  const stripe = `repeating-linear-gradient(${direction}deg, ${ink.value} 0 ${band}px, #151719 ${band}px ${band*2}px)`;
  const rule = `.stripes {\n  background-image: ${stripe};\n}\n`;
  preview.style.backgroundImage = stripe;
  preview.setAttribute('aria-label',`${ink.selectedOptions[0].text} and black stripes, ${band} pixels wide at ${direction} degrees`);
  document.querySelector('output[for=angle]').value = `${direction}°`;
  document.querySelector('output[for=width]').value = `${band} px`;
  document.querySelector('.source code').textContent = rule;
  document.querySelector('#save').href = 'data:text/css;charset=utf-8,' + encodeURIComponent(rule);
}
form.addEventListener('input',draw);
form.addEventListener('reset',()=>requestAnimationFrame(draw));
draw();
form.hidden = false;
