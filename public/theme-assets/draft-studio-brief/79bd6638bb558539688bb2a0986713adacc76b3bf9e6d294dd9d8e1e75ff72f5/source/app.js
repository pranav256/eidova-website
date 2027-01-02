const crowns = {
  pillbox: ['The pillbox', 'A short, flat crown with a rounded shoulder.', 'M203 263L210 141C210 87 427 87 431 141L439 253Q320 284 203 263Z'],
  cloche: ['The cloche', 'The dome curves down to meet the band.', 'M203 263C198 10 431 4 439 253Q320 284 203 263Z'],
  boat: ['The boat', 'An oval block makes a low, straight profile.', 'M203 263L179 185Q308 145 460 179L439 253Q320 284 203 263Z']
};
const select = selector => document.querySelector(selector);
const brim = select('#brim');
function fit() {
  const [title, copy, path] = crowns[select('[name=shape]:checked').value];
  const width = brim.valueAsNumber;
  select('#name').textContent = title;
  select('#description').textContent = copy;
  select('#measure').value = `${width} mm`;
  select('.crown').setAttribute('d', path);
  select('.brim').setAttribute('transform', `translate(330 0) scale(${0.54 + width / 100} 1) translate(-330 0)`);
  select('#hat-title').textContent = `${title} with a ${width} millimetre brim`;
  select('#fit-note').textContent = `${title} · ${width} mm. ${width < 35 ? 'The brim barely clears the band.' : width < 55 ? 'The crown and brim share the outline.' : 'The broad brim casts the most shade.'}`;
}
select('.bench').addEventListener('input', fit);
fit();
