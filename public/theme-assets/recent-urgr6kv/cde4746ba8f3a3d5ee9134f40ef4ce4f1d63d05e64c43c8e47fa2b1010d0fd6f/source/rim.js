const joint=document.querySelector('select'),lap=document.querySelector('#lap');
let turns=0;
function show(){
  const odd=joint.selectedIndex===1,done=turns===(odd?2:1);
  document.querySelector('#first').textContent=odd?'B':'A';
  document.querySelector('#last').textContent=odd?'A':'B';
  document.querySelector('#join').setAttribute('d',odd?'M566 50Q700 50 743 176M566 176Q700 176 743 50':'M566 50H743M566 176H743');
  document.querySelector('#upper').classList.toggle('ink',turns>0);
  document.querySelector('#lower').classList.toggle('ink',turns===2);
  document.querySelector('#dot').setAttribute('cy',turns===1&&odd?176:50);
  document.querySelector('output').value=done?(odd?'Two laps. Both long sides form one edge on this Möbius strip.':'One lap. The other edge is separate.'):turns?'At B after one lap. Trace the other side.':'Start at A on the top edge.';
  lap.textContent=done?'Trace again':'Trace one lap';
}
function reset(){turns=0;show()}
lap.onclick=()=>{turns=(turns+1)%(joint.selectedIndex===1?3:2);show()};
joint.onchange=document.querySelector('#reset').onclick=reset;
show();
