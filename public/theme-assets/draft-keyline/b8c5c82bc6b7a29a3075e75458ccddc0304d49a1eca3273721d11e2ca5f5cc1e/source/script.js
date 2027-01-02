const get = id => document.getElementById(id);
const form = document.querySelector('form');
function draw() {
  const n = +get('steps').value, rise = +get('rise').value, tread = +get('depth').value;
  const scale = +get('scale').value;
  for (const id of ['steps','rise','depth']) get(id+'Out').value = get(id).value + (id === 'steps' ? '' : ' mm');
  const width = tread * n, height = rise * n;
  const k = Math.min(568 / width, 370 / height);
  const w = width*k, h = height*k, left = (get('flight').ownerSVGElement.viewBox.baseVal.width-w)/2, top = 416-h;
  const path = 'M0 ' + height + ('v-' + rise + 'h' + tread).repeat(n) + 'V' + height + 'Z';
  get('flight').setAttribute('d',path);
  get('flight').setAttribute('transform','translate('+left+' '+top+') scale('+k+')');
  get('flight').setAttribute('vector-effect','non-scaling-stroke');
  get('hatch').setAttribute('patternTransform','scale('+(1/k)+')');
  get('dims').setAttribute('d','M'+(left-28)+' '+top+'v'+h+'m-9 0h18m-18 -'+h+'h18M'+left+' 440h'+w+'m0 -8v16m-'+w+' -16v16');
  get('vertical').setAttribute('transform','translate('+(left-50)+' '+(416-h/2)+') rotate(-90)');
  get('horizontal').setAttribute('x',left+w/2);
  const mm = size => +(size/scale).toFixed(2);
  get('vertical').textContent = mm(height)+' mm';
  get('horizontal').textContent = mm(width)+' mm';
  const label = mm(width)+' × '+mm(height)+' mm at 1/'+scale;
  get('size').textContent = label;
  get('title').textContent = n+' steps, '+label;
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="'+mm(width)+'mm" height="'+mm(height)+'mm" viewBox="0 0 '+width+' '+height+'"><title>'+get('title').textContent+'</title><path d="'+path+'" fill="none" stroke="#2549dd" stroke-width="'+scale*.25+'"/></svg>';
  get('save').href = 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
}
form.oninput = draw;
form.onreset = () => requestAnimationFrame(draw);
draw();
