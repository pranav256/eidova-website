const line = document.querySelector('#line');
const tracking = document.querySelector('#tracking');
const proof = document.querySelector('textPath');
const print = document.querySelector('button');
function update() {
  const text = line.value.trim().toUpperCase();
  proof.textContent = text;
  proof.style.letterSpacing = tracking.value / 21 + 'em';
  proof.removeAttribute('textLength');
  if (proof.getComputedTextLength() > 864) proof.setAttribute('textLength','864');
  print.disabled = !text;
  document.querySelector('output').value = text ? tracking.value + ' drawing units' : 'Enter an inscription to print.';
}
line.oninput = tracking.oninput = update;
print.onclick = () => window.print();
document.fonts.ready.then(update);
update();
