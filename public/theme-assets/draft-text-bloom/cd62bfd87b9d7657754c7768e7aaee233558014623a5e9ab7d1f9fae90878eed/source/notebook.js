const search=document.querySelector('#find'),only=document.querySelector('[type=checkbox]');
const entries=[...document.querySelectorAll('article')].map(element=>{
  const paragraph=element.querySelector('p');
  return {element,paragraph,parts:paragraph.textContent.split(/([a-z]+)/i)};
});
const samples=document.querySelectorAll('.samples button');
function find(){
  const word=search.value.trim().toLowerCase();
  let occurrences=0,dates=0;
  for(const {element,paragraph,parts} of entries){
    let found=false;
    paragraph.replaceChildren(...parts.map((text,i)=>{
      if(i%2===0||text.toLowerCase()!==word)return text;
      const match=document.createElement('mark');match.textContent=text;
      found=true;occurrences++;return match;
    }));
    if(found)dates++;
    element.hidden=Boolean(word&&only.checked&&!found);
  }
  samples.forEach(b=>b.setAttribute('aria-pressed',String(b.textContent===word)));
  only.disabled=!word;
  if(!word)only.checked=false;
  document.querySelector('#empty').hidden=!word||dates>0;
  document.querySelector('output').value=!word?'All '+entries.length+' entries':occurrences===0?'No matches. Try one word.':occurrences+(occurrences===1?' match':' matches')+' on '+dates+(dates===1?' date':' dates');
}
search.oninput=only.onchange=find;
samples.forEach(b=>b.onclick=()=>{search.value=b.textContent;find()});
document.querySelector('#clear').onclick=()=>{search.value='';find();search.focus()};
find();
