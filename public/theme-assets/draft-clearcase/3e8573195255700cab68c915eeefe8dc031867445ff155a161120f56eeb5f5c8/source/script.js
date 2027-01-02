const preference = matchMedia('(prefers-color-scheme: dark)');
function matchAppearance() {
  document.documentElement.dataset.mode = ['light', 'dark'].includes(new URLSearchParams(location.search).get('mode')) ? new URLSearchParams(location.search).get('mode') : (preference.matches ? 'dark' : 'light');
}
matchAppearance();
preference.addEventListener('change', matchAppearance);

const get = id => document.getElementById(id);
const names = ['Arlo', 'Bea', 'Cam', 'Dev', 'Eli'];
const splits = [[329,405,318,284], [341,361,322,289], [330,371,309,277], [321,393,312,282], [328,357,327,268]];
const choices = ['Backstroke', 'Breaststroke', 'Butterfly', 'Freestyle'].map((stroke, i) => {
  const label = document.createElement('label');
  label.textContent = stroke;
  const select = document.createElement('select');
  select.id = 'leg' + i;
  select.setAttribute('aria-label', stroke);
  names.forEach((name, j) => select.add(new Option(name + ' · ' + (splits[j][i] / 10).toFixed(1) + ' s', j)));
  select.selectedIndex = i;
  select.onchange = () => update(false);
  label.append(select);
  get('roster').append(label);
  return select;
});
const clock = time => Math.floor(time / 600) + ':' + (time % 600 / 10).toFixed(1).padStart(4, '0');
let saved;
function update(save) {
  const team = choices.map(field => field.selectedIndex);
  const duplicates = team.filter((id, i) => team.indexOf(id) !== i);
  choices.forEach((field, i) => field.setAttribute('aria-invalid', duplicates.includes(team[i])));
  get('save').disabled = duplicates.length > 0;
  if (duplicates.length) {
    get('total').value = 'Check lineup';
    get('comparison').textContent = 'Choose each swimmer once. Repeated names include ' + names[duplicates[0]] + '.';
    return;
  }
  const total = team.reduce((time, id, i) => time + splits[id][i], 0);
  if (save) {
    saved = total;
    get('saved').textContent = 'Saved at ' + clock(total) + ' with ' + team.map(id => names[id]).join(', ') + '.';
  }
  get('total').value = clock(total);
  const difference = total - saved;
  get('comparison').textContent = !saved ? 'Save this team to compare another lineup.' : difference === 0 ? 'Same time as the saved team.' : (Math.abs(difference) / 10).toFixed(1) + (difference < 0 ? ' s faster' : ' s slower') + ' than the saved team.';
}
get('save').onclick = () => update(true);
update(false);
