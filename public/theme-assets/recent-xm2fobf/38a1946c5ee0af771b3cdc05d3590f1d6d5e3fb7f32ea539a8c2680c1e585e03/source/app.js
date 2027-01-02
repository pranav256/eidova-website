const boat=document.querySelector('#boat');
const line=document.querySelector('#line');
const status=document.querySelector('#status');
const red='#e8312f', blue='#123c95', yellow='#ffda14', white='#fff', black='#111';
const bands=(deg,...colors)=>`linear-gradient(${deg}deg,${colors.map((c,i)=>`${c} ${i*100/colors.length}% ${(i+1)*100/colors.length}%`).join(',')})`;
const quarters=(a,b)=>`conic-gradient(${a} 0 25%,${b} 25% 50%,${a} 50% 75%,${b} 75%)`;
const cross=(a,b,angle)=>[angle,angle+90].map(d=>bands(d,'transparent','transparent',a,'transparent','transparent')).join(',')+','+b;
const center=(a,b)=>`linear-gradient(${a},${a}) center/50% 50% no-repeat,${b}`;
const flags={A:bands(90,white,blue),B:red,C:bands(180,blue,white,red,white,blue),D:bands(180,yellow,blue,blue,yellow),E:bands(180,blue,red),F:`conic-gradient(from 45deg,${red} 0 100%)`,G:bands(90,yellow,blue,yellow,blue,yellow,blue),H:bands(90,white,red),I:`radial-gradient(circle,${black} 37%,${yellow} 38%)`,J:bands(180,blue,white,blue),K:bands(90,yellow,blue),L:quarters(black,yellow),M:cross(white,blue,45),N:`${quarters(white,blue)} 0 0/50% 50%`,O:bands(45,yellow,red),P:center(white,blue),Q:yellow,R:cross(yellow,red,0),S:center(blue,white),T:bands(90,red,white,blue),U:quarters(white,red),V:cross(red,white,45),W:`linear-gradient(${red},${red}) center/34% 34% no-repeat,linear-gradient(${white},${white}) center/68% 68% no-repeat,${blue}`,X:cross(blue,white,0),Y:bands(45,yellow,red,yellow,red,yellow,red,yellow,red,yellow,red),Z:`conic-gradient(from 45deg,${blue} 0 25%,${red} 25% 50%,${black} 50% 75%,${yellow} 75%)`};
function flag(letter){
  const patch=document.createElement('i');
  patch.style.background=flags[letter];
  if(letter==='A'||letter==='B')patch.style.clipPath='polygon(0 0,100% 0,70% 50%,100% 100%,0 100%)';
  if(letter==='F')patch.style.background=`${[45,135,225,315].map(angle=>`linear-gradient(${angle}deg,${white} 25%,transparent 25%)`).join(',')},${red}`;
  return patch;
}
function show(){
  const original=boat.value;
  const letters=original.replace(/[^a-z]/gi,'').toUpperCase();
  if(original!==letters){
    const start=boat.selectionStart??original.length;
    const end=boat.selectionEnd??start;
    const cleanBefore=original.slice(0,start).replace(/[^a-z]/gi,'').length;
    const cleanSelection=original.slice(start,end).replace(/[^a-z]/gi,'').length;
    boat.value=letters;
    boat.setSelectionRange(cleanBefore,cleanBefore+cleanSelection);
  }
  line.replaceChildren();
  for(const letter of letters){
    const tile=document.createElement('div');tile.append(flag(letter),letter);line.append(tile);
  }
  status.textContent=/[^a-z]/i.test(original)?'Use letters A to Z only.':letters.length===8?'All eight flags are up. Remove a letter to add another.':letters.length?`${letters} · ${letters.length} of 8 flags`:'Type a name or pick a flag below.';
}
for(const letter of Object.keys(flags)){
  const button=document.createElement('button');
  button.append(flag(letter),letter);
  button.addEventListener('click',()=>{if(boat.value.length<8)boat.value+=letter;show()});
  document.querySelector('#keys').append(button);
}
boat.addEventListener('input',show);
document.querySelector('#clear').addEventListener('click',()=>{boat.value='';show();boat.focus()});
show();
