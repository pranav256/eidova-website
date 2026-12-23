const scheme = matchMedia('(prefers-color-scheme: dark)');
const applyMode = () => { document.body.dataset.mode = scheme.matches ? 'dark' : 'light'; };
applyMode();
scheme.addEventListener('change', applyMode);
const form = document.querySelector('form');
const byId = id => document.getElementById(id);

function plan() {
  const [height,width] = byId('paper').value.split(',').map(Number);
  const [x,y] = byId('print').value.split(',').map(Number);
  const copies = Number(byId('copies').value);
  function grid(w,h) {
    const columns = Math.floor((width-10)/(w+6));
    const rows = Math.floor((height-10)/(h+6));
    return {w,h,columns,rows,count:columns*rows};
  }
  const upright = grid(x,y), across = grid(y,x);
  const {w,h,columns,rows,count} = across.count > upright.count ? across : upright;
  const sheets = count ? Math.ceil(copies/count) : 0;
  byId('amount').value = copies;
  byId('yield').textContent = count;
  byId('sheets').textContent = sheets || '—';
  byId('spare').textContent = count ? sheets*count-copies : '—';
  byId('scale').textContent = `${width} × ${height} mm`;
  byId('fit').textContent = count ? `${columns} across × ${rows} down · ${w!==x?'Rotated':'Upright'}` : 'No fit with bleed. Choose a larger sheet.';
  byId('proof-title').textContent = byId('fit').textContent;
  const pieces = byId('pieces');
  pieces.ownerSVGElement.setAttribute('viewBox',`0 0 ${width} ${height}`);
  pieces.replaceChildren();
  for (let i=0;i<count;i++) {
    const left = (width-columns*(w+6))/2 + (i%columns)*(w+6);
    const top = (height-rows*(h+6))/2 + Math.floor(i/columns)*(h+6);
    const tile = document.createElementNS(pieces.namespaceURI,'g');
    tile.setAttribute('transform',`translate(${left} ${top})`);
    const bleed = document.createElementNS(pieces.namespaceURI,'rect');
    bleed.setAttribute('width',w+6);
    bleed.setAttribute('height',h+6);
    const art = document.createElementNS(pieces.namespaceURI,'use');
    art.setAttribute('href','#art');
    art.setAttribute('width',x);
    art.setAttribute('height',y);
    art.setAttribute('transform',w===x?'translate(3 3)':`translate(${w+3} 3) rotate(90)`);
    tile.append(bleed,art);
    pieces.append(tile);
  }
}
form.addEventListener('input',plan);
form.addEventListener('reset',()=>requestAnimationFrame(plan));
plan();
form.hidden = false;
