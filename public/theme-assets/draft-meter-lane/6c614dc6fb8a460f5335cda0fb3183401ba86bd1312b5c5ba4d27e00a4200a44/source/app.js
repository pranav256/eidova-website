const q=id=>document.getElementById(id),count=q('count'),base=q('base');
function show(){
  const n=Number(count.value),gain=10*Math.log10(n);
  q('n').textContent=n;q('level').textContent=base.value+' dB';
  q('total').textContent=(Number(base.value)+gain).toFixed(1)+' dB';
  q('gain').textContent=n===1?'One fan alone':`+${gain.toFixed(1)} dB over one fan`;
  q('double').disabled=n>4;
  [...q('room').children].forEach((fan,i)=>fan.classList.toggle('on',i<n));
}
for(const input of [count,base])input.addEventListener('input',show);
q('double').addEventListener('click',()=>{count.value=Number(count.value)*2;show()});
q('one').addEventListener('click',()=>{count.value=1;show()});show();
