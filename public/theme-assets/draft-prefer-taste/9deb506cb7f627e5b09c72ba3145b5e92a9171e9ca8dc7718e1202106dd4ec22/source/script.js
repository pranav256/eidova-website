const appearance = matchMedia('(prefers-color-scheme: dark)');
function applyAppearance() { document.body.dataset.mode = appearance.matches ? 'dark' : 'light'; }
applyAppearance();
appearance.addEventListener('change',applyAppearance);

const shapes = [
  ['Dot','<circle cx="220" cy="117" r="21"/>'],
  ['Bridge','<rect x="151" y="115" width="16" height="19" rx="3"/><rect x="273" y="115" width="16" height="19" rx="3"/><rect x="134" y="105" width="172" height="19" rx="7"/>'],
  ['Shell','<path d="M165 130Q170 64 220 75Q270 64 275 130Z"/><path d="M174 128Q220 103 266 128Z" fill="var(--shade)"/>'],
  ['Loop','<path fill-rule="evenodd" d="M220 86a37 37 0 1 1 0 74a37 37 0 1 1 0-74M220 95a28 28 0 1 1 0 56a28 28 0 1 1 0-56"/><rect x="203" y="79" width="34" height="23" rx="6"/>']
];
const finishes = [['#b78a46','#fff3c1','#6c502e'],['#acb1ae','#ffffff','#525955'],['#4c4b47','#a7a6a3','#201f1d']];
const finish = document.querySelector('select');
const stage = document.querySelector('.stage');
const undo = document.querySelector('#undo');
const history = [0];
function render(){
  const index = history.length;
  const winner = history.at(-1);
  const done = index===shapes.length;
  stage.classList.toggle('done',done);
  ['--metal','--glint','--shade'].forEach((name,i)=>stage.style.setProperty(name,finishes[finish.selectedIndex][i]));
  document.querySelectorAll('figure').forEach((panel,i)=>{
    panel.hidden = done && i===1;
    if(panel.hidden) return;
    const choice = i?index:winner;
    const [name,art] = shapes[choice];
    panel.querySelector('h2').textContent = name;
    panel.querySelector('svg').setAttribute('aria-label',finish.value+' '+name+' pull');
    panel.querySelector('.pull').innerHTML = art;
    const button = panel.querySelector('button');
    button.hidden = done;
    button.textContent = 'Keep '+name;
    button.onclick = () => { history.push(choice); render(); (history.length===4?undo:document.querySelector('.keep')).focus(); };
  });
  document.querySelector('[role=status]').textContent = done?'Your sample is '+shapes[winner][0]+' in '+finish.value+'.':'Comparison '+index+' of 3';
  undo.disabled = index===1;
}
undo.onclick = () => { history.pop(); render(); document.querySelector('.keep').focus(); };
document.querySelector('#restart').onclick = () => { history.length=1; render(); document.querySelector('.keep').focus(); };
finish.onchange = render;
render();
