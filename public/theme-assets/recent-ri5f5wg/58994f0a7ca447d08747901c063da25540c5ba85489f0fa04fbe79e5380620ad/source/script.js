const get = id => document.getElementById(id);
const shapes = [[2,4,5,4,2],[5,3,1,3,5],[1,2,3,4,5]];
const choice = document.querySelector('select');
const moves = [];
const heights = [6,6,6,6,6];
heights.forEach((_,i) => {
  const key = document.createElement('button');
  key.textContent = 'Cut '+(i+1);
  key.onclick = () => { moves.push(i); heights[i]--; show(); };
  get('cuts').append(key);
});
function show() {
  const goal = shapes[choice.selectedIndex];
  get('target').textContent = 'Aim for '+goal.join(' · ');
  get('tree').textContent = 'Stem heights '+heights.join(', ');
  const branches = [], rings = [];
  let matches = 0;
  heights.forEach((h,i) => {
    const x = 50+100*i;
    const y = n => 309-42*n;
    const key = get('cuts').children[i];
    key.disabled = h === 1;
    key.setAttribute('aria-label','Cut '+(i+1)+', height '+h+', target '+goal[i]);
    branches.push('<path d="M'+x+' 319V'+y(h)+'" stroke="var(--twig)" stroke-width="10"/>');
    for (let n=1;n<=h;n++) branches.push('<use href="#leaf" transform="translate('+x+' '+y(n)+') rotate('+(n*46+i*33)+')"/>');
    const hit = h === goal[i];
    matches += Number(hit);
    rings.push('<g transform="translate('+x+' '+y(goal[i])+')"><circle r="43" fill="none" stroke="var(--twig)" stroke-width="3" stroke-dasharray="'+(hit?'none':'4 6')+'"/><circle r="17" fill="white"/><text fill="var(--twig)" text-anchor="middle" y="7" font-size="21">'+h+'</text></g>');
  });
  get('branches').innerHTML = branches.join('');
  get('rings').innerHTML = rings.join('');
  get('back').disabled = !moves.length;
  get('score').textContent = matches === 5 ? 'Shape complete in '+moves.length+' cuts.' : heights.some((h,i) => h < goal[i]) ? 'Too short. Undo a cut.' : matches+' of 5 stems match.';
}
get('back').onclick = () => { heights[moves.pop()]++; show(); };
choice.onchange = get('reset').onclick = () => { moves.length = 0; heights.fill(6); show(); };
show();
