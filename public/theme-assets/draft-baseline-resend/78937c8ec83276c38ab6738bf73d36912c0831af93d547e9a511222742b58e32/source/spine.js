const input=document.querySelector('input'),result=document.querySelector('output');
const columns=document.querySelector('#columns'),sum=document.querySelector('#sum'),digit=document.querySelector('strong');
function update(){
  const code=input.value.replace(/[\s-]/g,'');
  columns.replaceChildren();sum.textContent='';digit.textContent='?';
  if(!/^97[89]\d{9,10}$/.test(code)){
    result.value='Use 12 or 13 digits starting with 978 or 979.';return;
  }
  let total=0;
  for(let i=0;i<12;i++){
    const weight=i%2===0?1:3,product=Number(code[i])*weight;
    const column=document.createElement('span');
    column.textContent=code[i]+'\n×'+weight+'\n'+product;
    columns.append(column);total+=product;
  }
  const check=(10-total%10)%10;
  digit.textContent=String(check);
  sum.textContent='Sum of products · '+total+' + '+check+' = '+(total+check);
  result.value=code.length===12?'Add '+check+' to the end.':Number(code[12])===check?'The final digit matches.':'Expected '+check+' in place of '+code[12]+'.';
}
input.oninput=update;
document.querySelector('button').onclick=()=>{input.value=input.defaultValue;update();input.focus()};
update();
