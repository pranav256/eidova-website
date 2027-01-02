const scheme = matchMedia('(prefers-color-scheme: dark)');
function appearance() {
  const mode = new URLSearchParams(location.search).get('mode');
  document.documentElement.dataset.mode = ['dark','light'].includes(mode) ? mode : scheme.matches ? 'dark' : 'light';
}
scheme.addEventListener('change', appearance);
appearance();

const get = selector => document.querySelector(selector);
const levels=[[5,3,4],[7,4,2]];
const jugs=[...document.querySelectorAll('section')];
const historyList=get('ol');
let sizes=levels[0];
let amounts=[0,sizes[1]];
const moves=[];
function render(){
  const won=amounts.includes(sizes[2]);
  get('h1 span').textContent=sizes[2]+' litres';
  jugs.forEach((container,i)=>{
    const jug=container.querySelector('.jug');
    jug.style.height=sizes[i]/7*100+'%';
    jug.firstElementChild.style.height=amounts[i]/sizes[i]*100+'%';
    container.querySelector('b').textContent=amounts[i]+' of '+sizes[i]+' L';
    const buttons=container.querySelectorAll('button');
    buttons[0].disabled=won||amounts[i]===sizes[i];
    buttons[1].disabled=won||!amounts[i];
    buttons[2].disabled=won||!amounts[i]||amounts[1-i]===sizes[1-i];
  });
  get('[role=status]').textContent=(won?'Solved! ':'')+'Moves: '+moves.length+' · Left '+amounts[0]+' L · Right '+amounts[1]+' L';
  get('#undo').disabled=!moves.length;
}
jugs.forEach((container,i)=>container.querySelectorAll('button').forEach((button,action)=>{
  button.onclick=()=>{
    moves.push([...amounts]);
    if(action===0) amounts[i]=sizes[i];
    else if(action===1) amounts[i]=0;
    else {
      const pour=Math.min(amounts[i],sizes[1-i]-amounts[1-i]);
      amounts[i]-=pour;
      amounts[1-i]+=pour;
    }
    const item=document.createElement('li');
    item.textContent=button.textContent+' · '+amounts.join(' L / ')+' L';
    historyList.append(item);
    render();
  };
}));
get('#undo').onclick=()=>{amounts=moves.pop();historyList.lastChild.remove();render()};
get('#reset').onclick=get('select').onchange=()=>{
  sizes=levels[Number(get('select').value)];
  amounts=[0,sizes[1]];
  moves.length=0;
  historyList.replaceChildren();
  render();
};
render();
