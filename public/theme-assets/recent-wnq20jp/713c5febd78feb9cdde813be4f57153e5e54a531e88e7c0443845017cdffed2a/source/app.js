const shutter = document.querySelector('#seconds');
const lamp = document.querySelector('#lamp');
const frames = document.querySelector('#frames');
const keep = document.querySelector('#keep');
const notice = document.querySelector('#notice');
let exposureNumber = 0;
function expose() {
  const time = shutter.valueAsNumber;
  const rate = Number(lamp.value);
  const length = time * 146;
  const dash = rate ? `${73 / rate} ${73 / rate}` : 'none';
  for (const line of document.querySelectorAll('#trail path')) {
    line.setAttribute('d', `M949 212Q${949 - length / 2} 234 ${949 - length} 212`);
    line.setAttribute('pathLength', String(length));
    line.setAttribute('stroke-dasharray', dash);
  }
  document.querySelector('#duration').value = `${time} s`;
  document.querySelector('#distance').textContent = `${time * 4} metres recorded. ` + (rate ? `${time * rate} pulses, ${4 / rate} metres apart.` : 'One continuous trail.');
  const match = frames.querySelector(`[data-frame="${time}-${rate}"]`);
  keep.disabled = Boolean(match) || frames.childElementCount === 3;
  keep.textContent = match ? 'Exposure kept' : frames.childElementCount === 3 ? 'Sheet full' : 'Keep exposure';
}
shutter.addEventListener('input', expose);
lamp.addEventListener('change', expose);
keep.addEventListener('click', () => {
  const frame = document.createElement('figure');
  frame.dataset.frame = `${shutter.value}-${lamp.value}`;
  const caption = document.createElement('figcaption');
  caption.textContent = `${shutter.value} s, ${lamp.selectedOptions[0].textContent.toLowerCase()}`;
  const clip = document.querySelector('#frame svg').cloneNode(true);
  const prefix = `kept-${++exposureNumber}-`;
  const ids = new Map([...clip.querySelectorAll('[id]')].map(node => [node.id, prefix + node.id]));
  for (const node of clip.querySelectorAll('*')) {
    for (const attribute of [...node.attributes]) {
      let value = attribute.value.replace(/url\(#([^)]+)\)/g, (match, id) => ids.has(id) ? `url(#${ids.get(id)})` : match);
      if (['href', 'xlink:href'].includes(attribute.name) && value.startsWith('#') && ids.has(value.slice(1))) value = '#' + ids.get(value.slice(1));
      if (attribute.name === 'id') value = ids.get(value);
      node.setAttribute(attribute.name, value);
    }
  }
  clip.removeAttribute('aria-labelledby');
  clip.setAttribute('aria-label', document.querySelector('#distance').textContent);
  const remove = document.createElement('button');
  remove.textContent = 'Remove';
  remove.setAttribute('aria-label', `Remove ${caption.textContent}`);
  remove.addEventListener('click', () => {
    frame.remove();
    refresh();
    (frames.querySelector('button') || shutter).focus();
  });
  frame.append(clip, caption, remove);
  frames.append(frame);
  refresh();
  shutter.focus({preventScroll:true});
});
function refresh() {
  notice.textContent = `${frames.childElementCount} of 3 exposures kept.`;
  expose();
}
expose();
