const scheme = matchMedia('(prefers-color-scheme: dark)');
function appearance() {
  const mode = new URLSearchParams(location.search).get('mode');
  document.documentElement.dataset.mode = ['dark','light'].includes(mode) ? mode : scheme.matches ? 'dark' : 'light';
}
scheme.addEventListener('change', appearance);
appearance();

const get = selector => document.querySelector(selector);
const stories=[
  ['3A','Ruth, the baker','I was rolling tomorrow’s dough. The sound came up from below. No one on this floor was playing.','M16 62H84Q80 39 65 43Q56 25 44 37Q19 32 16 62'],
  ['3B','Tom, the tailor','A little click comes after every verse. It reminds me of a needle catching the same groove.','M40 63H60L56 43Q77 25 57 16H43Q23 25 44 43Z'],
  ['2A','Mai, the printer','The notes were at the height of my windows. I leaned out and saw a little turntable spinning next door.','M15 61V27H85V61ZM27 27V8H72V27M32 45H69V65H32Z'],
  ['2B','Jo, the collector','I spent the evening arranging old sleeves. One came with a handwritten dedication to the whole street.','M9 58H91V65H9ZM22 58V18H34V58H39V11H52V58H58L67 20L82 24L73 58Z'],
  ['1A','Ida, the gardener','I know these walls. The pipes that carried the music only run up the B side of the building.','M35 63L27 36H73L65 63ZM50 39Q11 33 20 11Q48 14 50 39Q51 4 81 9Q83 34 50 39'],
  ['1B','Alex, the night porter','I had just closed the doors at street level. The tune started somewhere above me.','M15 61H85V52H15ZM23 49Q22 16 49 16Q77 16 77 49ZM44 14V8H56V14Z']
];
const visited=new Set();
const guess=get('#guess');
const statusLine=get('[role=status]');
const windows=stories.map(([address,name,story,shape],i)=>{
  const button=document.createElement('button');
  button.innerHTML='<svg viewBox="0 0 100 70" aria-hidden="true"><path d="'+shape+'" fill="currentColor" fill-rule="evenodd"/></svg>'+address;
  button.setAttribute('aria-label','Visit '+address);
  button.onclick=()=>visit(i);
  get('.house').append(button);
  guess.add(new Option(address,address));
  return button;
});
function visit(i){
  visited.add(i);
  windows.forEach((b,j)=>{b.setAttribute('aria-pressed',String(i===j));b.dataset.read=visited.has(j)});
  const [address,name,story]=stories[i];
  get('small').textContent='Apartment '+address;
  get('h2').textContent=name;
  get('blockquote').textContent='“'+story+'”';
  get('#count').textContent=visited.size+' of 6 visited';
  get('form button').disabled=visited.size<3;
  statusLine.textContent=visited.size<3?'Visit at least three apartments before you answer.':'';
}
get('form').onsubmit=e=>{
  e.preventDefault();
  statusLine.textContent=guess.value==='2B'?'You found Jo in 2B. The turntable was on Mai’s floor, on the B side. Jo played the record once more for the whole street.':'Try another window. Look for the floor and the side of the building.';
};
get('#again').onclick=()=>{visited.clear();guess.selectedIndex=0;visit(0)};
visit(0);
