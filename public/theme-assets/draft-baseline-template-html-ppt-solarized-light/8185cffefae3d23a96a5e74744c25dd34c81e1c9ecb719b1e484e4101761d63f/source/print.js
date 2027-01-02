const options = document.querySelector('#options');
const plate = document.querySelector('#plate');
const fern = plate.querySelector('#fern');
const umbels = plate.querySelector('#umbels');
const inks = { Indigo: ['#052d64', '#268bd2'], Lagoon: ['#073642', '#2aa198'], Berry: ['#501539', '#d33682'] };
const specimens = { fern: ['Fern', 'I'], umbels: ['Wild carrot', 'II'], pair: ['Fern and wild carrot', 'III'] };

// Each pair of leaflets follows the tangent of the same curved stem.
function frond(transform) {
  const group = document.createElementNS(plate.namespaceURI, 'g');
  group.setAttribute('transform', transform);
  const stem = document.createElementNS(plate.namespaceURI, 'path');
  stem.setAttribute('d', 'M-4 0Q-35 -270 94 -427Q-29 -268 4 0Z');
  group.append(stem);
  for (let i = 0; i < 22; i++) {
    const t = .157 + i * .039;
    const x = -64 * t + 158 * t * t;
    const y = -540 * t + 113 * t * t;
    const angle = Math.atan2(316 * t - 64, 540 - 226 * t) * 180 / Math.PI;
    const size = .16 + Math.sin(t * Math.PI) * 1.32;
    for (const side of [-1, 1]) {
      const leaflet = document.createElementNS(plate.namespaceURI, 'use');
      leaflet.setAttribute('href', '#leaf');
      leaflet.setAttribute('transform', `translate(${x} ${y + side * 3}) rotate(${angle}) scale(${side * size} ${size * .69})`);
      group.append(leaflet);
    }
  }
  fern.append(group);
}

frond('translate(219 554) rotate(-28) scale(.88)');
frond('translate(223 551) rotate(29) scale(.73)');
frond('translate(212 552) rotate(1) scale(1.15)');

function updatePrint() {
  const { specimen, ink } = options.elements;
  const [name, number] = specimens[specimen.value];
  const [deep, pale] = inks[ink.value];
  plate.querySelector('#deep').setAttribute('stop-color', deep);
  plate.querySelector('#pale').setAttribute('stop-color', pale);
  fern.setAttribute('display', specimen.value === 'umbels' ? 'none' : 'inline');
  umbels.setAttribute('display', specimen.value === 'fern' ? 'none' : 'inline');
  fern.setAttribute('transform', specimen.value === 'pair' ? 'translate(186 115) scale(.72)' : '');
  umbels.setAttribute('transform', specimen.value === 'pair' ? 'translate(-20 55) scale(.9)' : '');
  const signature = plate.querySelector('#signature');
  signature.textContent = document.querySelector('#name').value;
  signature.setAttribute('font-size', '21');
  const width = signature.getComputedTextLength();
  if (width > 350) signature.setAttribute('font-size', String(21 * 350 / width));
  plate.querySelector('#number').textContent = `Plate ${number}`;
  const description = `${name} · ${ink.value} wash`;
  plate.querySelector('#description').textContent = description;
  document.querySelector('#caption').textContent = description;
}

options.addEventListener('input', updatePrint);
options.addEventListener('reset', () => requestAnimationFrame(updatePrint));
options.addEventListener('submit', event => {
  event.preventDefault();
  updatePrint();
  const artwork = new XMLSerializer().serializeToString(plate);
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([artwork], { type: 'image/svg+xml' }));
  link.download = `leaflight-${options.elements.specimen.value}-${options.elements.ink.value.toLowerCase()}.svg`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
});
updatePrint();
