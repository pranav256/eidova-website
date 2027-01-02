const seeds = document.querySelectorAll('.seeds button');
const tree = document.querySelector('#tree');
const pairs = document.querySelector('#pairs');
const undo = document.querySelector('#undo');
const reset = document.querySelector('#reset');
const step = document.querySelector('#step');
const splits = [];
let root = {value:36};

function factors(number) {
  const choices = [];
  for (let a = 2; a * a <= number; a++) {
    if (number % a === 0) choices.push([a,number/a]);
  }
  return choices;
}

function split(branch, values) {
  branch.children = values.map(value=>({value}));
  splits.push(branch);
}

function render(focus = false) {
  const leaves = [];
  let active;
  function plot(branch) {
    const node = document.createElement('div');
    const number = document.createElement('span');
    node.className = 'node';
    number.textContent = branch.value;
    node.append(number);
    if (branch.children) {
      const forks = document.createElement('div');
      forks.className = 'forks';
      forks.append(...branch.children.map(plot));
      node.append(forks);
    } else {
      leaves.push(branch.value);
      if (!factors(branch.value).length) number.className = 'prime';
      else if (!active) {
        active = branch;
        number.className = 'active';
      }
    }
    return node;
  }
  tree.replaceChildren(plot(root));
  document.querySelector('#equation').textContent = leaves.length === 1 ? `Starting number ${root.value}` : `${root.value} = ${leaves.join(' × ')}`;
  for (const button of seeds) button.setAttribute('aria-pressed',String(Number(button.textContent) === root.value));
  undo.disabled = reset.disabled = !splits.length;
  pairs.replaceChildren();
  if (active) {
    step.textContent = `Split ${active.value}`;
    for (const pair of factors(active.value)) {
      const button = document.createElement('button');
      button.textContent = pair.join(' × ');
      button.addEventListener('click', () => { split(active,pair);render(true); });
      pairs.append(button);
    }
  } else {
    step.textContent = leaves.length === 1 ? `${root.value} is already prime.` : `All ${leaves.length} leaves are prime.`;
  }
  if (focus) (pairs.firstElementChild ?? undo).focus();
}

for (const button of seeds) button.addEventListener('click', () => {
  root = {value:Number(button.textContent)};
  splits.length = 0;
  render();
});
undo.addEventListener('click', () => {
  delete splits.pop().children;
  render(true);
});
reset.addEventListener('click', () => {
  root = {value:root.value};
  splits.length = 0;
  render(true);
});
split(root,[4,9]);
render();
