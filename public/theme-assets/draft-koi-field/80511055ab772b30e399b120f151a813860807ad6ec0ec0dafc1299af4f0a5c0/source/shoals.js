const pools=[...document.querySelectorAll('section button')],undo=document.querySelector('#undo');
const positions=[[1,1,0,-1,-1]];
function draw(note){
  const row=positions.at(-1),gap=row.indexOf(0),count=positions.length-1;
  const canMove=row.map((fish,index)=>[1,2].includes((gap-index)*fish));
  const complete=row.join() === '-1,-1,0,1,1';
  pools.forEach((pool,i)=>{
    const fish=row[i];
    pool.classList.toggle('left',fish===-1);
    pool.disabled=!fish;
    pool.querySelector('span').textContent=fish===1?'→':fish===-1?'←':'○';
    pool.setAttribute('aria-label','Pool '+(i+1)+(fish===1?', coral fish facing right':fish===-1?', blue fish facing left':', open'));
    pool.onclick=()=>{
      if(!canMove[i]){draw('That fish cannot reach pool '+(gap+1)+'. Try another.');return}
      const next=row.slice();next[gap]=fish;next[i]=0;
      positions.push(next);draw();pools[gap].focus();
    };
  });
  document.querySelector('strong').textContent=count+(count===1?' move':' moves');
  undo.disabled=!count;
  document.querySelector('output').value=complete?'Both pairs crossed in '+count+' moves.':!canMove.some(Boolean)?'No forward moves left. Undo a move to try again.':note||'Pool '+(gap+1)+' is open. Choose a fish.';
}
undo.onclick=()=>{positions.pop();draw()};
document.querySelector('#restart').onclick=()=>{positions.length=1;draw();pools[1].focus()};
draw();
