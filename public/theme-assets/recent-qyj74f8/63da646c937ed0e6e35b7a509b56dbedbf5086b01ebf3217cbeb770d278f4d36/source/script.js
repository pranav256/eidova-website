const get = id => document.getElementById(id);
const text = get('text');
const special = new Map([[' ','Space'],['\u00a0','No-break space'],['\u200b','Zero-width space'],['\n','New line'],['\t','Tab'],['\u200d','Zero-width joiner']]);
const hex = c => 'U+' + c.codePointAt(0).toString(16).toUpperCase().padStart(4,'0');
let points = [], current = 0;
function select(i) {
  current=i;
  const c=points[i];
  get('glyph').textContent=c ? special.get(c) || (/\p{Mark}/u.test(c) ? '◌'+c : /[\p{Cc}\p{Cf}\p{Z}]/u.test(c) ? 'Invisible' : c) : '∅';
  get('code').textContent=c ? hex(c) : 'Enter some text';
  get('position').textContent=c ? `${i+1} of ${points.length}` : '';
  get('back').disabled=i===0;
  get('forward').disabled=i>=points.length-1;
  [...get('strip').children].forEach((b,j)=>b.setAttribute('aria-pressed',String(j===i)));
}
function inspect(){
  points=Array.from(text.value);
  get('strip').replaceChildren(...points.map((c,i)=>{
    const b=document.createElement('button');
    b.textContent=/[\p{C}\p{Z}]/u.test(c)?'·':/\p{Mark}/u.test(c)?'◌'+c:c;
    b.setAttribute('aria-label',`${i+1}, ${hex(c)}`);
    b.onclick=()=>select(i);
    return b;
  }));
  select(0);
}
get('back').onclick=()=>select(current-1);
get('forward').onclick=()=>select(current+1);
text.oninput=inspect;
get('spaces').onclick=()=>{text.value='a b\u00a0c\u200bd';inspect();select(5)};
get('accents').onclick=()=>{text.value=text.defaultValue;inspect();select(4)};
get('clear').onclick=()=>{text.value='';inspect();text.focus()};
inspect();
select(4);
