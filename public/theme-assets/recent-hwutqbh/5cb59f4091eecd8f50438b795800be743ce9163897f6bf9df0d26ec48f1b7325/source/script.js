const preference = matchMedia('(prefers-color-scheme: dark)');
function applyMode() {
  const mode = new URLSearchParams(location.search).get('mode');
  document.documentElement.dataset.mode = ['dark', 'light'].includes(mode) ? mode : preference.matches ? 'dark' : 'light';
}
preference.addEventListener('change', applyMode);
applyMode();

const cues = [
  {start:3,goal:[5,1],mirrors:[[1,3,1],[1,1,1]]},
  {start:1,goal:[5,0],mirrors:[[2,1,0],[2,3,0],[5,3,1]]},
  {start:2,goal:[6,3],mirrors:[[1,2,1],[1,0,1],[4,0,0],[4,3,0]]}
];
const select = document.querySelector('select');
const next = document.querySelector('#next');
const rack = document.querySelector('#mirrors');
let cue, mirrors;
const centre = cell => 50 + cell*100;
function light() {
  const [gx,gy] = cue.goal;
  let x=0, y=cue.start, dx=1, dy=0;
  const path = [[12,centre(y)]];
  const hits = [];
  while (x>=0 && x<7 && y>=0 && y<5 && (x!==gx || y!==gy)) {
    const i = mirrors.findIndex(([a,b]) => a===x && b===y);
    if (i!==-1) {
      path.push([centre(x),centre(y)]);
      hits.push(i+1);
      [dx,dy] = mirrors[i][2] ? [dy,dx] : [-dy,-dx];
    }
    x+=dx;
    y+=dy;
  }
  const won = x===gx && y===gy;
  path.push([centre(x),centre(y)]);
  document.querySelector('#beam').setAttribute('points',path.join(' '));
  const lamp = document.querySelector('#lamp');
  lamp.setAttribute('cx',centre(gx));
  lamp.setAttribute('cy',centre(gy));
  lamp.setAttribute('fill',won ? '#ffe9fa' : 'url(#glass)');
  document.querySelector('#origin').setAttribute('cy',centre(cue.start));
  next.hidden = !won;
  next.textContent = select.selectedIndex===2 ? 'First cue' : 'Next cue';
  const edge = x<0 ? 'left' : x>6 ? 'right' : y<0 ? 'top' : 'bottom';
  document.querySelector('#status').textContent = (won ? 'Globe lit!' : 'Light exits at the '+edge+'.')+' Path through mirrors '+hits.join(', ')+'. Globe at column '+(gx+1)+', row '+(gy+1)+'.';
}
function start() {
  cue = cues[select.selectedIndex];
  mirrors = cue.mirrors.map(m=>m.slice());
  rack.replaceChildren();
  mirrors.forEach((m,i) => {
    const button = document.createElement('button');
    button.textContent = i+1;
    button.style.left = (m[0]+.5)*100/7+'%';
    button.style.top = (m[1]+.5)*20+'%';
    const label = () => {
      button.setAttribute('aria-pressed',String(Boolean(m[2])));
      button.setAttribute('aria-label','Mirror '+(i+1)+', column '+(m[0]+1)+', row '+(m[1]+1)+(m[2]?', falling':', rising'));
    };
    button.onclick = () => {m[2]=1-m[2]; label(); light();};
    label();
    rack.append(button);
  });
  light();
}
select.onchange = start;
next.onclick = () => {select.selectedIndex=(select.selectedIndex+1)%3; start(); rack.firstChild.focus();};
document.querySelector('#reset').onclick = start;
start();
