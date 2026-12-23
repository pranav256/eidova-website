const cells=[...document.querySelectorAll('.board button')],holes=[0,6,13,11];
const pieces=[],picked=[],undo=document.querySelector('#undo');
let board=0;
function render(note){
  cells.forEach((cell,i)=>{
    const gap=i===holes[board],number=pieces.findIndex(piece=>piece.includes(i))+1;
    cell.disabled=gap||number>0;
    cell.classList.toggle('gap',gap);
    if(number)cell.dataset.piece=number;else delete cell.dataset.piece;
    cell.textContent=gap?'×':number|| (picked.includes(i)?'✓':'');
    cell.setAttribute('aria-pressed',String(picked.includes(i)));
    const position='Row '+(1+Math.floor(i/4))+', column '+(1+i%4);
    cell.setAttribute('aria-label',position+(gap?', gap':number?', piece '+number:', open'));
  });
  document.querySelectorAll('li').forEach((item,i)=>item.classList.toggle('used',i<pieces.length));
  undo.disabled=!pieces.length&&!picked.length;
  document.querySelector('#count').textContent=pieces.length+' of 5 placed';
  document.querySelector('output').value=note||(pieces.length===5?'Board complete. All five pieces fit.':picked.length?'Selected '+picked.length+' of 3 squares.':'Choose a corner to begin.');
}
cells.forEach((cell,i)=>cell.onclick=()=>{
  if(picked.includes(i))picked.splice(picked.indexOf(i),1);else picked.push(i);
  if(picked.length<3){render();return}
  const fits=values=>Math.max(...values)-Math.min(...values)===1;
  const valid=fits(picked.map(n=>n%4))&&fits(picked.map(n=>Math.floor(n/4)));
  const shape=picked.splice(0);
  if(!valid){render('Try again. Keep all three in a two by two square.');return}
  pieces.push(shape);render(pieces.length<5?'Piece placed. Choose the next three squares.':'');
  (cells.find(c=>!c.disabled)||document.querySelector('#new')).focus();
});
undo.onclick=()=>{if(picked.length)picked.pop();else pieces.pop();render('Move undone.')};
function reset(){pieces.length=0;picked.length=0;render();cells.find(c=>!c.disabled).focus()}
document.querySelector('#restart').onclick=reset;
document.querySelector('#new').onclick=()=>{board=(board+1)%holes.length;reset()};
render();
