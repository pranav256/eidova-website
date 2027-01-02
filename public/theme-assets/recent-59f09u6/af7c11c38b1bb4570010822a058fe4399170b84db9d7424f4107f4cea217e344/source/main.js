const form = document.querySelector('form');
function draw() {
  const [length,width,height] = [...form.querySelectorAll('input')].map(input => {
    input.previousElementSibling.textContent = input.value + ' cm';
    return input.valueAsNumber;
  });
  const scale = Math.min(360/(length+2*height),280/(width+2*height));
  const l=length*scale, w=width*scale, h=height*scale;
  const x=200-l/2, y=160-w/2;
  document.querySelector('path').setAttribute('d',
    'M'+x+' '+(y-h)+'h'+l+'v'+h+'h'+h+'v'+w+'h-'+h+'v'+h+'h-'+l+'v-'+h+'h-'+h+'v-'+w+'h'+h+'Z');
  const rect = document.querySelector('rect');
  for(const [key,value] of Object.entries({x,y,width:l,height:w})) rect.setAttribute(key,value);
  const area = length*width+' cm²';
  const label = document.querySelector('text');
  label.textContent = area;
  label.ownerSVGElement.setAttribute('aria-label', `Cross-shaped blank with four flaps. The dashed base covers ${area}.`);
  document.querySelector('output').value = (length+2*height)+' × '+(width+2*height)+' cm';
  document.querySelector('article p').textContent = 'Remove a '+height+' × '+height+' cm square at each corner of the sheet.';
}
form.oninput = draw;
form.onreset = () => requestAnimationFrame(draw);
draw();
