const hills=[[0,119],[110,312],[288,85],[432,303],[586,143],[730,316],[860,171]],streams=['Alder','Stone','Fern'];
const slider=document.querySelector('input');
function drain(){
  const x=Number(slider.value),i=hills.findIndex(point=>point[0]>=x);
  const [x0,y0]=hills[i-1],[x1,y1]=hills[i];
  const y=y0+(x-x0)*(y1-y0)/(x1-x0);
  const j=Math.floor((i-1)/2),divide=x===x1&&i%2===0;
  document.querySelector('#cloud').setAttribute('transform','translate('+x+' 0)');
  document.querySelector('#fall').setAttribute('d','M'+x+' 60V'+y);
  const routes=divide?[hills[i-1],hills[i+1]]:[hills[2*j+1]];
  document.querySelector('#run').setAttribute('d',routes.map(to=>'M'+x+' '+y+'L'+to).join(' '));
  const answer=divide?'Divide · '+streams[j]+' or '+streams[j+1]:'Drains to '+streams[j]+' Stream';
  document.querySelector('output').value=answer;
  slider.setAttribute('aria-valuetext',x+' · '+answer);
}
slider.oninput=drain;
document.querySelectorAll('button').forEach(b=>b.onclick=()=>{slider.value=b.value;drain();slider.focus()});
drain();
