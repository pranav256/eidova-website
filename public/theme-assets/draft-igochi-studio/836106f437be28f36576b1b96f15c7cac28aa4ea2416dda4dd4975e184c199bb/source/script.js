const cloth = document.querySelector('#cloth');
const pieces = [...document.querySelectorAll('#pieces button')];
const stamps = [...document.querySelectorAll('#tile use')];
const ink = document.querySelector('#ink');
const mode = document.querySelector('#mode');
const statusLine = document.querySelector('#status');
const start = [0, 90, 270, 0];
const turns = [...start];

function printCloth() {
  const palette = getComputedStyle(document.documentElement);
  const inkColour = palette.getPropertyValue(`--${ink.value}`).trim();
  const inkName = ink.selectedOptions[0].textContent;
  cloth.style.setProperty('--linen', palette.getPropertyValue('--cloth').trim());
  cloth.setAttribute('fill', inkColour);
  document.querySelector('#colour').textContent = inkName;
  const descriptions = [];
  pieces.forEach((button, i) => {
    const name = button.dataset.piece;
    const angle = turns[i];
    const x = 50 + (i % 2) * 100;
    const y = 50 + Math.floor(i / 2) * 100;
    stamps[i].setAttribute('transform', `rotate(${angle} ${x} ${y})`);
    button.setAttribute('aria-label', `${name} ${angle}°: rotate 90 degrees clockwise`);
    button.innerHTML = `<svg viewBox="0 0 100 100" aria-hidden="true" fill="${inkColour}"><use href="#${name.toLowerCase()}" transform="rotate(${angle} 50 50)"/></svg><span>${name} ${angle}°</span>`;
    descriptions.push(`${name} ${angle}°`);
  });
  document.querySelector('#description').textContent = `${inkName} print. ${descriptions.join(', ')}.`;
  const tile = cloth.cloneNode(true);
  tile.setAttribute('viewBox', '0 0 200 200');
  tile.querySelector('#print').setAttribute('width','200');
  tile.querySelector('#print').setAttribute('height','200');
  document.querySelector('#save').href = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(tile.outerHTML);
}

pieces.forEach((button,i) => button.addEventListener('click', () => {
  turns[i] = (turns[i] + 90) % 360;
  printCloth();
  statusLine.textContent = `${button.dataset.piece} turned to ${turns[i]} degrees.`;
}));
ink.addEventListener('change', () => {
  printCloth();
  statusLine.textContent = `Printed with ${ink.selectedOptions[0].textContent}.`;
});
document.querySelector('#reset').addEventListener('click', () => {
  turns.splice(0,4,...start);
  ink.value = 'moss';
  printCloth();
  statusLine.textContent = 'Original pattern restored.';
});
mode.addEventListener('click', () => {
  const dark = document.body.dataset.mode !== 'dark';
  document.body.dataset.mode = dark ? 'dark' : 'light';
  mode.setAttribute('aria-pressed', String(dark));
});
printCloth();
