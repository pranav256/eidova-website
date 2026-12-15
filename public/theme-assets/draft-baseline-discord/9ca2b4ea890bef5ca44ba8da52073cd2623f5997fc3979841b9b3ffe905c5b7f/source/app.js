const expression = document.querySelector('#expression');
const step = document.querySelector('#step');
const back = document.querySelector('#back');
const feedback = document.querySelector('#feedback');
const steps = document.querySelector('#history');
const stack = document.querySelector('#stack');
const tape = document.querySelector('#tape');
const operators = new Map([['+', (a,b) => a+b], ['-', (a,b) => a-b], ['*', (a,b) => a*b], ['/', (a,b) => a/b]]);
let tokens;
let cursor;
function display(target, items, tag) {
  target.replaceChildren();
  for (const text of items) {
    const node = document.createElement(tag);
    node.textContent = text;
    target.append(node);
  }
}
function render() {
  const values = [];
  const history = [];
  let error = '';
  for (const token of tokens.slice(0,cursor)) {
    if (/^-?(?:\d+\.?\d*|\.\d+)$/.test(token) && Number.isFinite(Number(token))) {
      values.push(Number(token));
      history.push('Push ' + token);
      continue;
    }
    if (!operators.has(token)) { error = 'Use decimal numbers and +, -, * or /.'; break; }
    if (values.length < 2) { error = 'This operator needs two numbers.'; break; }
    const b = values.at(-1);
    const a = values.at(-2);
    if (token === '/' && b === 0) { error = 'Division by zero. Edit the expression.'; break; }
    const result = operators.get(token)(a,b);
    if (!Number.isFinite(result)) { error = 'Result too large. Use smaller numbers.'; break; }
    values.splice(-2, 2, result);
    history.push(a + ' ' + token + ' ' + b + ' = ' + result);
  }
  display(tape,tokens,'span');
  display(stack,values.slice().reverse(),'li');
  display(steps,history,'li');
  [...stack.children].forEach((row,i) => row.dataset.position = values.length - i);
  const next = tape.children[history.length];
  if (next) next.setAttribute('aria-current','step');
  back.disabled = cursor === 0;
  step.disabled = !!error || cursor >= tokens.length;
  feedback.textContent = error || (!tokens.length ? 'Enter an expression.' : next ? 'Next instruction is ' + next.textContent + '.' : values.length === 1 ? 'Result is ' + values[0] + '.' : 'Too many values left. Add another operator.');
}
function reset() {
  tokens = expression.value.trim().split(/\s+/).filter(Boolean);
  cursor = 0;
  render();
}
expression.oninput = reset;
step.onclick = () => { cursor++; render(); if (step.disabled) back.focus(); };
back.onclick = () => { cursor--; render(); if (back.disabled) step.focus(); };
document.querySelector('#reset').onclick = () => { reset(); expression.focus(); };
reset();
