const sets = [
  [['Fern', 'teal', 'gold'], ['Berry', 'violet', 'rose'], ['Bark', 'umber', 'rose', 'gold']],
  [['Storm', 'teal', 'violet'], ['Sunset', 'rose', 'gold'], ['Plum', 'umber', 'violet', 'rose']]
];
const rates = {teal: .29, gold: .88, violet: .46, rose: .68, umber: .18};
const select = document.querySelector('select');
const water = document.querySelector('#water');
const samples = document.querySelector('#samples');
const list = document.querySelector('dl');
const labels = document.querySelectorAll('svg text');
function element(tag, attributes) {
  const node = document.createElementNS(samples.namespaceURI, tag);
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
  samples.append(node);
  return node;
}
function draw() {
  const height = water.valueAsNumber;
  const front = 353 - height * 3;
  document.querySelector('#front').setAttribute('transform', `translate(0 ${front})`);
  document.querySelector('output').value = `${height} mm`;
  water.setAttribute('aria-valuetext', `${height} millimetres`);
  samples.replaceChildren();
  list.replaceChildren();
  sets[select.selectedIndex].forEach(([name, ...inks], index) => {
    const x = 100 + index * 185;
    labels[index].textContent = name;
    element('rect', {x: x - 72, y: front, width: 144, height: height * 3 + 40, fill: 'var(--wet)'});
    const readings = inks.map((colour, i) => {
      const mm = height * rates[colour];
      const band = element('g', {transform: `translate(${x} ${353 - mm * 3}) scale(${.35 + height / 155} ${.67 + height / 95})`, fill: `var(--${colour})`});
      for (const [scale, opacity] of [[1.16, .19], [1, .45], [.78, .84]]) {
        const stain = document.createElementNS(samples.namespaceURI, 'use');
        stain.setAttribute('href', '#wash');
        stain.setAttribute('opacity', opacity);
        stain.setAttribute('transform', `rotate(${(index - i) * 3}) scale(${scale})`);
        band.append(stain);
      }
      return `${colour} ${mm.toFixed(1)} mm`;
    });
    const title = document.createElement('dt');
    const details = document.createElement('dd');
    title.textContent = name;
    details.textContent = height ? readings.join(', ') : 'Dry ink at the starting line';
    list.append(title, details);
  });
  document.querySelector('#description').textContent = `${select.value} inks with the water line at ${height} mm. ${[...list.children].map(node => node.textContent).join('. ')}.`;
}
water.addEventListener('input', draw);
select.addEventListener('change', draw);
document.querySelector('#dry').addEventListener('click', () => { water.value = 0; draw(); water.focus(); });
draw();
