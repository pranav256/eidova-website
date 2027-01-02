const inputs=[...document.querySelectorAll('select')],time=s=>Math.floor(s/60)+':'+String(s%60).padStart(2,'0');
function render(){
  const sides={A:0,B:0};
  for(const input of inputs){const [m,s]=input.previousElementSibling.textContent.split(':').map(Number);sides[input.value]+=m*60+s}
  for(const key of ['A','B'])document.getElementById('side'+key).textContent='Side '+key+' · '+time(sides[key]);
  const long=sides.A>1080?'A':sides.B>1080?'B':null;
  document.querySelector('#status').textContent=long?`Side ${long} is ${time(sides[long]-1080)} over. Move a song to the other side.`:'Both sides fit. The running order is ready.';
}
document.querySelector('#tracks').addEventListener('change',render);
document.querySelector('button').addEventListener('click',()=>{inputs.forEach((x,i)=>x.selectedIndex=i>3?1:0);render()});render();
