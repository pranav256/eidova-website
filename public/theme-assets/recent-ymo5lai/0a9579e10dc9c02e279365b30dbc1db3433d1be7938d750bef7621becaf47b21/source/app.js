const stages=[
  ['A growing bend','The outside bank wears away. Sediment builds up on the inside. The channel begins to swing out across the floodplain.','M-20 289Q116 302 184 228C267 136 334 108 422 196S553 295 703 267',''],
  ['A narrow neck','The river curves back on itself. The strips of land between the two sides of the bend become narrower.','M-20 289Q173 306 285 268C360 240 194 209 241 123C286 47 443 68 447 157C451 224 328 234 404 264Q520 294 703 267',''],
  ['A new shortcut','High water crosses the narrow neck. The main current takes the shorter route. Water can still enter the old loop at both ends.','M-20 289Q173 306 285 268C360 240 194 209 241 123C286 47 443 68 447 157C451 224 328 234 404 264Q520 294 703 267','M275 271Q345 263 414 267'],
  ['A separate lake','Sediment blocks the entrances to the old channel. The curved water left behind is an oxbow lake.','M281 196C167 66 444 21 447 143Q448 173 406 198','M-20 289Q173 306 285 268Q345 263 404 264Q520 294 703 267']
];
const q=id=>document.getElementById(id),buttons=[...document.querySelectorAll('#stages button')];let active=0;
function show(i){
  active=i;const [title,description,bend,cut]=stages[i];
  q('bend').setAttribute('d',bend);q('cut').setAttribute('d',cut);q('sand').setAttribute('d',bend+cut);
  q('mapname').textContent=`Survey 0${i+1} / ${title}`;
  q('lesson').querySelector('h2').textContent=title;q('lesson').querySelector('p').textContent=description;
  q('answer').textContent='';buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
}
buttons.forEach((b,i)=>b.addEventListener('click',()=>show(i)));
q('check').addEventListener('click',()=>q('answer').textContent=active===3?'Correct. Land separates both ends of the lake from the river.':'Still connected. Look for a gap at both ends of the bend.');show(0);
