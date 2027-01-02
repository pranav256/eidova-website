const entries=[
['Lustre','Metallic or glassy?','Rotate the specimen in diffuse light. Note how the surface returns light, not its colour.','Galena','Bright metallic faces often accompany cubic cleavage.'],
['Streak','What colour is the powder?','Use an unglazed porcelain plate. The powder may differ from the outside.','Hematite','A reddish-brown streak is a useful clue, not a complete identification.'],
['Hardness','Which reference can scratch it?','Compare gently with a fingernail, copper coin or steel point. Do not damage a display piece.','Gypsum','A fingernail can scratch gypsum. The Mohs scale is comparative.'],
['Cleavage','Does it split along flat planes?','Look for repeated smooth faces and their angles.','Calcite','Three cleavage directions meet at angles that are not right angles.'],
['Fracture','How did the broken surface curve?','Conchoidal surfaces curve like small shells; uneven fracture looks rough.','Quartz','Quartz commonly breaks with curved conchoidal surfaces.'],
['Density','Does the piece feel unusually heavy?','Compare equal volumes. Density measures how much mass fits in that space.','Barite','Barite feels heavier than a similar piece of quartz. Its name comes from the Greek word for heavy.'],
];
let index=0;
const $=id=>document.getElementById(id);
function show(){const [,q,h,rock,note]=entries[index];$('position').textContent=String(index+1).padStart(2,'0');$('question').textContent=q;$('explain').textContent=h;$('rock').textContent=rock;$('result').textContent=note;document.querySelectorAll('[data-key]').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)));$('prev').disabled=index===0;$('next').disabled=index===entries.length-1;$('next').textContent=index===entries.length-1?'End of key':'Next observation'}
$('prev').addEventListener('click',()=>{index--;show()});$('next').addEventListener('click',()=>{index++;show()});document.querySelectorAll('[data-key]').forEach((b,i)=>b.addEventListener('click',()=>{index=i;show()}));show();
