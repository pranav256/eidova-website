const scheme = matchMedia('(prefers-color-scheme: dark)');
function appearance() {
  const mode = new URLSearchParams(location.search).get('mode');
  document.documentElement.dataset.mode = ['dark','light'].includes(mode) ? mode : scheme.matches ? 'dark' : 'light';
}
scheme.addEventListener('change', appearance);
appearance();

const get = selector => document.querySelector(selector);
const position=get('#position');
const lift=get('#lift');
function draw(){
  const count=Number(position.value);
  const slider=170+count*34;
  const spread=x=>Math.min(98,Math.max(0,x-slider)*.34);
  const tapes=[];
  const teeth=[];
  for(const side of [-1,1]){
    const points=[0,slider,Math.min(940,slider+98/.34),940];
    const edge=(x,offset)=>180+side*(25+spread(x)+offset);
    const seam=offset=>points.map(x=>x+' '+edge(x,offset)).join('L');
    const end=side===-1?0:360;
    tapes.push('<path d="M'+seam(0)+'V'+end+'H0Z" fill="url(#weave)"/><path d="M'+seam(19)+'" fill="none" stroke="#d7d0b2" stroke-width="3" stroke-dasharray="10 6"/>');
    for(let i=0;i<20;i++){
      const x=170+i*34+(side===-1?8:25);
      teeth.push('<use href="#tooth" transform="translate('+x+' '+edge(x,3)+') scale(1 '+(-side)+')"/>');
    }
  }
  get('#tapes').innerHTML=tapes.join('');
  get('#teeth').innerHTML=teeth.join('');
  get('#pull').setAttribute('transform','translate('+slider+' 0)');
  get('#joined').textContent=count+' of 20 pairs joined';
  get('svg').setAttribute('aria-label','Brass zipper, '+get('#joined').textContent+(lift.getAttribute('aria-pressed')==='true'?', guide exposed':', cover on'));
}
position.oninput=draw;
get('#open').onclick=()=>{position.value=0;draw()};
get('#close').onclick=()=>{position.value=20;draw()};
lift.onclick=()=>{
  const raised=lift.getAttribute('aria-pressed')==='false';
  lift.setAttribute('aria-pressed',String(raised));
  lift.textContent=raised?'Put cover back':'Lift cover';
  get('#cover').style.display=raised?'none':'';
  draw();
};
draw();
