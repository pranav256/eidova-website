const get = id => document.getElementById(id);
const scheme = matchMedia('(prefers-color-scheme: dark)');
function appearance() { document.documentElement.dataset.mode = scheme.matches ? 'dark' : 'light'; }
scheme.onchange = appearance;
appearance();
const groups = [' ','.?!','ABC','DEF','GHI','JKL','MNO','PQRS','TUV','WXYZ'];
let message = '', key = '', index = 0;
function show() {
  get('line').textContent = message || '…';
  get('line').classList.toggle('editing',Boolean(key));
  get('count').textContent = message.length+' / 36';
  get('task').textContent = message==='HELLO' ? 'You wrote “hello”. Try your own note.' : message.length===36 ? 'Full draft. Delete a letter to make room.' : key ? `Selected ${message.at(-1)}. Tap ${key} again to change it.` : 'Choose a number to start a letter.';
  get('erase').disabled = !message;
}
function press(value) {
  if (value==='Delete') { message = message.slice(0,-1); key = ''; }
  else if (value==='Next') key = '';
  else if (value===key) {
    index = (index+1)%groups[key].length;
    message = message.slice(0,-1)+groups[key][index];
  } else if (message.length<36) {
    message += groups[value][0];
    index = 0;
    key = value==='0' ? '' : value;
  }
  show();
}
for (const value of ['1','2','3','4','5','6','7','8','9','Delete','0','Next']) {
  const button = document.createElement('button');
  button.textContent = value==='Next' ? 'Keep letter' : value;
  if (groups[value]) {
    const letters = document.createElement('span');
    letters.textContent = value==='0' ? 'Space' : groups[value];
    button.append(letters);
  }
  button.onclick = () => press(value);
  get('keys').append(button);
}
document.addEventListener('keydown',event=>{
  if(event.ctrlKey || event.metaKey || event.altKey) return;
  const action = {Backspace:'Delete',ArrowRight:'Next'}[event.key];
  if(!action && !/^\d$/.test(event.key)) return;
  event.preventDefault();
  press(action || event.key);
});
get('erase').onclick = () => { message = key = ''; show(); get('keys').firstChild.focus(); };
show();
