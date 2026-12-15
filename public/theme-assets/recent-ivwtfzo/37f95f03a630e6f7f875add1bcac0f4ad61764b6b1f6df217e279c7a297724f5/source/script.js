const get = id => document.getElementById(id);
const puzzles = [
  ['Cold','Warm',[
    ['A long piece of string.','cord','card','core'],['A rectangle from a deck.','card','care','cart'],['To look after someone.','care','cake','cure'],['A potter’s goods, in the singular.','ware','wire','wore'],['Pleasantly heated.','warm','worm','warn']]],
  ['Head','Tail',[
    ['What a wound does as it gets better.','heal','hear','heel'],['A blue-green colour.','teal','meal','seal'],['To share a secret.','tell','till','team'],['The opposite of short.','tall','toll','fall'],['A long part of a kite.','tail','till','sail']]],
  ['Cats','Dogs',[
    ['Folding beds at camp.','cots','cuts','coat'],['Parts of a clock that mesh.','cogs','cops','cups'],['Four-legged friends that bark.','dogs','digs','logs']]]
];
const progress = [0,0,0];
let current = 0;
function button(label,action) {
  const b = document.createElement('button');
  b.textContent = label;
  b.onclick = action;
  return b;
}
function render() {
  const [start,end,rungs] = puzzles[current];
  const i = progress[current];
  [...get('puzzles').children].forEach((b,j)=>b.setAttribute('aria-pressed',String(j===current)));
  get('goal').textContent = `${start} to ${end}`;
  get('steps').replaceChildren();
  const words = [start.toLowerCase(),...rungs.slice(0,i).map(row=>row[1])];
  for (const [j,word] of words.entries()) {
    const li = document.createElement('li');
    for(const [k,letter] of [...word].entries()){
      const span = document.createElement(j && letter!==words[j-1][k] ? 'strong' : 'span');
      span.textContent = letter;
      li.append(span);
    }
    get('steps').append(li);
  }
  get('choices').replaceChildren();
  get('undo').disabled = i===0;
  get('feedback').textContent = '';
  if (i===rungs.length) {
    get('clue').textContent = 'Ladder complete';
    get('feedback').textContent = `${i} changes from ${start} to ${end}.`;
    return;
  }
  const [clue,...options] = rungs[i];
  get('clue').textContent = clue;
  const answer = options[0];
  options.push(...options.splice(0,(i+current+1)%3));
  options.forEach(word=>get('choices').append(button(word,()=>{
    if (word!==answer) {
      get('feedback').textContent = `Try another word for “${clue}”`;
      return;
    }
    progress[current]++;
    render();
    (get('choices').firstChild || get('restart')).focus();
  })));
}
puzzles.forEach(([start,end],i)=>get('puzzles').append(button(`${start} to ${end}`,()=>{current=i;render();})));
get('undo').onclick = () => { progress[current]--; render(); if(!progress[current])get('choices').firstChild.focus(); };
get('restart').onclick = () => { progress[current]=0;render();get('choices').firstChild.focus(); };
render();
