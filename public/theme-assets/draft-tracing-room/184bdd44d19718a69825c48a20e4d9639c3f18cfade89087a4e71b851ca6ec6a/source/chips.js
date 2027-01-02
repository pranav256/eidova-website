const plates=[[38,232,144,116],[223,53,113,139],[74,175,157,128]];
const slider=document.querySelector('input'),lift=document.querySelector('#lift'),surround=document.querySelector('#surround');
const grey=n=>'rgb('+n+','+n+','+n+')';
let plate=0,revealed=false;
function show(){
  const [left,right,reference]=plates[plate],value=Number(slider.value),difference=value-reference;
  document.querySelector('header span').textContent='Plate '+(plate+1)+' of 3';
  surround.children[0].setAttribute('fill',grey(left));
  surround.children[1].setAttribute('fill',grey(right));
  surround.style.visibility=revealed?'hidden':'visible';
  document.querySelector('#reference').setAttribute('fill',grey(reference));
  document.querySelector('#sample').setAttribute('fill',grey(value));
  document.querySelector('svg').setAttribute('aria-label',revealed?'Two greys on one background':'Two grey squares, each on a different background');
  lift.textContent=revealed?'Restore backgrounds':'Lift backgrounds';
  const comparison=difference===0?'Exact match.':'Your square is '+Math.abs(difference)+' levels '+(difference>0?'lighter.':'darker.');
  document.querySelector('output').value=revealed?'Left '+reference+' · Right '+value+'. '+comparison:'Lift the backgrounds to compare both values.';
}
slider.oninput=show;
lift.onclick=()=>{revealed=!revealed;show()};
document.querySelector('#next').onclick=()=>{plate=(plate+1)%plates.length;revealed=false;slider.value=plates[plate][3];show();slider.focus()};
show();
