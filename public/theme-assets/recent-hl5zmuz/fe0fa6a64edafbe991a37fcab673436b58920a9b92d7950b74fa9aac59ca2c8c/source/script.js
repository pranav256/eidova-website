const get = id => document.getElementById(id);
const form = get('cut');
const drawing = get('drawing');

function assemble() {
  const {crown,sail,tail} = form.elements;
  get('rays').setAttribute('display',crown.value==='rays' ? 'inline' : 'none');
  get('upper').setAttribute('fill',crown.value==='rays' ? '#4e7bff' : `url(#${crown.value})`);
  get('lower').setAttribute('fill',sail.value==='plain' ? '#fffdf4' : `url(#${sail.value})`);
  for (const piece of tail) get(piece.value).setAttribute('display',piece.checked ? 'inline' : 'none');
  const description = `${crown.value} / ${sail.value} / ${tail.value}`;
  get('caption').textContent = description;
  drawing.setAttribute('aria-label','Diamond kite with panels and tail in this order. '+description);
  get('save').href = 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(drawing));
}
form.onchange = assemble;
form.onreset = () => requestAnimationFrame(assemble);
assemble();
