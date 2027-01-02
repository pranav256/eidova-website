const get = id => document.getElementById(id);
const form = document.querySelector('form');
let batch;
let options;
function grid(width,height) {
  const columns = Math.floor(60/width);
  return {width,height,columns,slots:columns*Math.floor(40/height)};
}
function show(index) {
  const {width,height,columns,slots} = options[index];
  const other = options[1-index].slots;
  get('flat').setAttribute('aria-pressed',String(index===0));
  get('rotated').setAttribute('aria-pressed',String(index===1));
  const group = get('parcels');
  group.replaceChildren();
  for (let i=0; i<Math.min(batch,slots); i++) {
    const x = i%columns*width*10, y = Math.floor(i/columns)*height*10;
    const box = document.createElementNS(group.namespaceURI,'path');
    box.setAttribute('d',`M${x+2} ${y+2}h${width*10-4}v${height*10-4}h${4-width*10}ZM${x+2} ${y+2}l${width*10-4} ${height*10-4}`);
    group.append(box);
  }
  get('capacity').textContent = slots;
  get('trays').textContent = slots ? Math.ceil(batch/slots) : '—';
  get('last').textContent = slots ? `${batch%slots || slots} of ${slots}` : '—';
  get('advice').textContent = slots ? `Each box occupies ${width} × ${height} cm. The other orientation fits ${other} per tray.` : other ? 'No fit in this direction. Try the other orientation.' : 'This box is too large for the tray. Enter smaller dimensions.';
}
function calculate() {
  const width = get('width').valueAsNumber, height = get('height').valueAsNumber;
  batch = get('count').valueAsNumber;
  options = [grid(width,height),grid(height,width)];
  get('flat').disabled = get('rotated').disabled = false;
  show(options[1].slots > options[0].slots ? 1 : 0);
}
form.onsubmit = event => { event.preventDefault(); calculate(); };
form.oninput = () => {
  get('flat').disabled = get('rotated').disabled = true;
  get('advice').textContent = 'Showing the previous plan. Calculate trays to apply these edits.';
};
get('sample').onclick = () => { form.reset(); calculate(); };
get('flat').onclick = () => show(0);
get('rotated').onclick = () => show(1);
calculate();
