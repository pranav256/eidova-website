const q=id=>document.getElementById(id),closed=[true,true];
function draw(){
  const parallel=q('mode').selectedIndex===1,lit=parallel?closed:closed.map(()=>closed.every(Boolean));
  q('branch').setAttribute('d',parallel?'M110 90V300H155M55 209V365H550V300':'M55 209V300H155');
  for(const [i,key] of ['A','B'].entries()){
    const button=q(key.toLowerCase());
    button.textContent='Switch '+key+(closed[i]?' closed':' open');button.setAttribute('aria-pressed',String(closed[i]));
    q('switch'+key).setAttribute('d',closed[i]?'M155 0H229':'M155 0L222 -35');
    q('lamp'+key).setAttribute('fill',lit[i]?'#ee805c':'#f2f1ed');
  }
  q('state').textContent=q('mode').value+' · Lamp A '+(lit[0]?'on':'off')+' · Lamp B '+(lit[1]?'on':'off');
}
['a','b'].forEach((id,i)=>q(id).addEventListener('click',()=>{closed[i]=!closed[i];draw()}));
q('mode').addEventListener('change',draw);q('reset').addEventListener('click',()=>{closed.fill(true);q('mode').selectedIndex=0;draw()});draw();
