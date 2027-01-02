const preference = matchMedia('(prefers-color-scheme: dark)');
function applyMode() {
  const mode = new URLSearchParams(location.search).get('mode');
  document.documentElement.dataset.mode = ['dark', 'light'].includes(mode) ? mode : preference.matches ? 'dark' : 'light';
}
preference.addEventListener('change', applyMode);
applyMode();

const teams = ['Milk Row','Farriers','Ash Court','Lime Walk','New Steps','Kite Hill','Tin Yard','West Gate'];
const results = [];
const rounds = [...document.querySelectorAll('#bracket section')];
const choices = [...document.querySelectorAll('#choices button')];
const undo = document.querySelector('#undo');
const again = document.querySelector('#again');
function pair(game) {
  return game<4 ? teams.slice(game*2,game*2+2) : [results[(game-4)*2],results[(game-4)*2+1]];
}
function render() {
  const current = results.length;
  const complete = current===7;
  const stage = game => game<4 ? 0 : game<6 ? 1 : 2;
  rounds.forEach(r => r.querySelectorAll('article').forEach(a => a.remove()));
  for (let game=0; game<7; game++) {
    const slip = document.createElement('article');
    slip.setAttribute('aria-label','Match '+(game+1));
    if (game===current) slip.setAttribute('aria-current','step');
    for (const team of pair(game)) {
      const row = document.createElement('div');
      row.textContent = team || 'Awaiting winner';
      if (team && results[game]===team) {
        const stamp = document.createElement('small');
        stamp.textContent = game===6?'CUP':'WON';
        row.append(stamp);
      }
      slip.append(row);
    }
    rounds[stage(game)].append(slip);
  }
  document.querySelector('#match').textContent = complete ? results[6]+' win the cup!' : rounds[stage(current)].querySelector('h2').textContent+' · Match '+(current+1)+' of 7';
  document.querySelector('#hint').textContent = complete ? 'Seven results recorded.' : 'Pick the winning team.';
  document.querySelector('#choices').hidden = complete;
  if (!complete) choices.forEach((button,i) => button.textContent = pair(current)[i]);
  undo.disabled = !current;
  again.hidden = !complete;
}
choices.forEach((button,i) => button.onclick = () => {
  results.push(pair(results.length)[i]);
  render();
  if (results.length===7) again.focus({preventScroll:true});
});
undo.onclick = () => {results.pop(); render(); choices[0].focus({preventScroll:true});};
again.onclick = () => {results.length=0; render(); choices[0].focus({preventScroll:true});};
render();
