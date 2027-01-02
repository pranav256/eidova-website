const cord = document.querySelector('#cord');
const size = document.querySelector('#size');
const flags = document.querySelector('#flags');
const shapes = [...document.querySelectorAll('.shapes button')];
function draw() {
  const total = Number(cord.value);
  const width = Number(size.value);
  const gap = 10;
  const count = Math.floor((total - 50 + gap) / (width + gap));
  const tie = (total - count * width - (count - 1) * gap) / 2;
  const forked = shapes[1].getAttribute('aria-pressed') === 'true';
  document.querySelector('#length').textContent = total + ' cm';
  cord.setAttribute('aria-valuetext', total + ' centimetres');
  document.querySelector('#quantity').textContent = count + (forked ? ' forked flags' : ' triangles');
  document.querySelector('#ties').textContent = 'Cut each flag ' + width + ' cm wide. Leave ' + tie + ' cm free at each end.';
  flags.ownerSVGElement.setAttribute('viewBox', '0 0 ' + total + ' 58');
  document.querySelector('#line').setAttribute('d', 'M0 9H' + total);
  flags.replaceChildren();
  for (let i = 0; i < count; i++) {
    const flag = document.createElementNS(flags.namespaceURI, 'path');
    flag.setAttribute('transform', 'translate(' + (tie + i * (gap + width)) + ' 9) scale(' + width + ')');
    flag.setAttribute('d', forked ? 'M0 0H1V1.4L.5 1L0 1.4Z' : 'M0 0H1L.5 1.4Z');
    flags.append(flag);
  }
}
shapes.forEach(key => key.addEventListener('click', () => {
  shapes.forEach(button => button.setAttribute('aria-pressed', button === key));
  draw();
}));
cord.addEventListener('input', draw);
size.addEventListener('change', draw);
draw();
