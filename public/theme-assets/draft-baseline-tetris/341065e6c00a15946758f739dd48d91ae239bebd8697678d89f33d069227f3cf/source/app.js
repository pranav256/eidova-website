const puzzles=[['00100','01110','11111','00100','00100'],['01110','10001','11111','10001','10001'],['01010','11111','11111','01110','00100']];
const grid=document.querySelector('#board'), status=document.querySelector('#status'), check=document.querySelector('#check');
const cells=[], labels=[];
let puzzle=0,complete=false;
const run=line=>(line.match(/1+/g)||[]).map(part=>part.length).join(' ')||'0';
const clues=rows=>[...rows,...rows.map((_,x)=>rows.map(row=>row[x]).join(''))].map(run);
function review(submit=false){
  const target=clues(puzzles[puzzle]);
  const actual=clues(puzzles[puzzle].map((_,y)=>cells.slice(5*y,5*y+5).map(cell=>cell.getAttribute('aria-pressed')==='true'?'1':'0').join('')));
  const count=target.filter((item,i)=>item===actual[i]).length;
  labels.forEach((label,i)=>{label.textContent=target[i];label.classList.toggle('done',target[i]===actual[i])});
  complete=submit&&count===10;
  check.textContent=complete?(puzzle===2?'Play again':'Next picture'):'Check picture';
  status.textContent=complete?['An arrow pointing up.','The letter A.','A heart. All three solved.'][puzzle]:`${count} of 10 lines match.${submit?' Check the unmarked clues.':''}`;
  document.querySelector('#number').textContent=`Picture ${puzzle+1} of 3`;
}
for(let y=-1;y<5;y++)for(let x=-1;x<5;x++){
  if(x<0||y<0){
    const label=document.createElement('span');
    if(x>=0||y>=0)labels[x<0?y:5+x]=label;
    grid.append(label);
  }else{
    const cell=document.createElement('button');
    cell.setAttribute('aria-label',`Row ${y+1}, column ${x+1}`);
    cell.setAttribute('aria-pressed','false');
    cell.addEventListener('click',()=>{cell.setAttribute('aria-pressed',String(cell.getAttribute('aria-pressed')!=='true'));review()});
    cells.push(cell);grid.append(cell);
  }
}
function clear(){for(const cell of cells)cell.setAttribute('aria-pressed','false');review();cells[0].focus()}
check.addEventListener('click',()=>{if(complete){puzzle=(puzzle+1)%3;clear()}else review(true)});
document.querySelector('#clear').addEventListener('click',clear);
review();
