const appearance = matchMedia('(prefers-color-scheme: dark)');
function applyAppearance() { document.body.dataset.mode = appearance.matches ? 'dark' : 'light'; }
applyAppearance();
appearance.addEventListener('change',applyAppearance);

const players = [...document.querySelectorAll('input')];
const statusLine = document.querySelector('[role=status]');
const names = () => players.map(input=>input.value.trim());
const restore = document.querySelector('#restore');
let snapshot;
function announceServer() {
  const server = players[5].value.trim();
  statusLine.textContent = server ? server + ' serves now.' : 'Enter a name for position 1.';
}
function place(values) { players.forEach((input,i)=>input.value=values[i]); }
function readTeam() {
  const values = names();
  const invalid = values.findIndex((value,i)=>!value || values.some((other,j)=>i!==j && other.toLowerCase()===value.toLowerCase()));
  if(invalid!==-1){
    statusLine.textContent = 'Give each player a different name. Check the selected position.';
    players[invalid].focus();
    return;
  }
  return values;
}
document.querySelector('#spin').onclick = () => {
  const team = readTeam();
  if(!team) return;
  place([team[3],team[0],team[1],team[4],team[5],team[2]]);
  announceServer();
};
document.querySelector('#save').onclick = () => {
  const team = readTeam();
  if(!team) return;
  snapshot = team;
  document.querySelector('#copy').textContent = 'Front row: '+team.slice(0,3).join(' / ')+'. Back row: '+team.slice(3).join(' / ')+'. Saved until reload.';
  restore.disabled = false;
  statusLine.textContent = 'Lineup saved for this page.';
};
restore.onclick = () => {
  place(snapshot);
  announceServer();
};
document.querySelector('.court').oninput = announceServer;
statusLine.textContent = names()[5]+' serves first.';
