const q=id=>document.getElementById(id),input=q('number'),list=document.querySelector('ol');
const cells=Array.from({length:63},(_,i)=>{const cell=document.createElement('span');cell.textContent=i+1;q('grid').append(cell);return cell});
let low,high,answer;
function render(clue,done=false){
  const used=list.children.length;
  q('turn').textContent=used+' of 6 used';
  input.min=low;input.max=high;input.disabled=q('guess').disabled=q('mid').disabled=done;
  q('message').textContent=done?clue:clue+` Remaining range ${low} to ${high}.`;
  cells.forEach((cell,i)=>cell.className=done&&i+1===answer?'found':i+1<low||i+1>high?'out':'');
}
function start(){low=1;high=63;answer=1+Math.floor(Math.random()*63);list.replaceChildren();input.value=32;render('Ready.')}
   q('mid').addEventListener('click',()=>{input.value=Math.floor((low+high)/2);input.focus()});
document.querySelector('form').addEventListener('submit',e=>{
  e.preventDefault();const guess=input.valueAsNumber;
  if(input.disabled||!Number.isInteger(guess)||guess<low||guess>high){q('message').textContent=`Enter an integer from ${low} to ${high}. No turn used.`;return}
  const clue=guess===answer?'Found it!':guess<answer?'Higher':'Lower';
  const item=document.createElement('li');item.textContent=guess+' · '+clue;list.append(item);
  if(guess===answer){low=high=answer;render('Found it! The answer was '+answer+'.',true);return}
  if(guess<answer)low=guess+1;else high=guess-1;
  if(list.children.length===6){render('Out of tries. The number was '+answer+'.',true);return}
  input.value='';render(clue+'.');input.focus();
});
q('reset').addEventListener('click',start);start();
