const trees = [
  {
    name: 'Red maple', place: 'By the west gate, beside the bicycle rack.',
    signs: ['Watch for red flowers before the first leaves appear.', 'Look for pairs of winged seeds beneath the branches.', 'Check which leaves turn scarlet first.', 'Look for clusters of round red buds on bare twigs.'],
    check: 'Check for compacted soil beside the bike rack.'
  },
  {
    name: 'White oak', place: 'At the crest of the hill, north of the footpath.',
    signs: ['Look for soft pink leaves opening at the branch tips.', 'Count the rounded lobes on one fallen leaf.', 'Look for acorns with shallow, knobbly caps.', 'Notice how many dry leaves still hang from the lower branches.'],
    check: 'Look for exposed roots on the downhill side.'
  },
  {
    name: 'River birch', place: 'At the pond bend, just south of the bridge.',
    signs: ['Look for slender hanging flowers called catkins.', 'Check for yellow leaves during dry spells.', 'Look for gold leaves along the water’s edge.', 'Notice the cinnamon curls of bark without peeling them.'],
    check: 'Check the bank for erosion from the path.'
  }
];
const visits = [
  ['March', 'Check for broken branches after winter. Flag pruning needs for the crew.'],
  ['April', 'Check for dry soil under the mulch. Water only if needed.'],
  ['May', 'Check that spring mulch stays clear of the trunk.'],
  ['June', 'Feel beneath the mulch. Water slowly if the soil is dry.'],
  ['July', 'Check for early leaf drop and review soil moisture after heat.'],
  ['August', 'Check for storm damage and report split branches.'],
  ['September', 'Check soil after the summer heat. Water if dry.'],
  ['October', 'Look for mulch piled against the bark.'],
  ['November', 'Mark damaged branches for a winter pruning review.'],
  ['December', 'Check for damaged tree guards from the path.'],
  ['January', 'Look for cracked branches after ice and report pruning needs.'],
  ['February', 'Check for standing water after the thaw.']
];

const season = document.querySelector('#season');
const choices = [...document.querySelectorAll('[name=tree]')];
const pins = document.querySelectorAll('.park button');
const list = document.querySelector('#months');
const heading = document.querySelector('#name');
const completed = new Set();

function updateCopy() {
  const boxes = [...list.querySelectorAll('input')];
  const done = boxes.filter(box => box.checked).length;
  document.querySelector('#count').textContent = `${done} of ${boxes.length} tasks complete`;
  const lines = [heading.textContent, document.querySelector('#location').textContent];
  for (const item of list.children) {
    lines.push('', item.querySelector('h3').textContent);
    for (const label of item.querySelectorAll('label')) {
      lines.push(`${label.control.checked ? '[x]' : '[ ]'} ${label.textContent}`);
    }
  }
  const download = document.querySelector('#save');
  download.href = `data:text/plain;charset=utf-8,${encodeURIComponent(lines.join('\n'))}`;
  download.hidden = false;
}

function display(index) {
  choices[index].checked = true;
  pins.forEach((pin, i) => pin.setAttribute('aria-pressed', String(i === index)));
  const tree = trees[index];
  const quarter = season.selectedIndex;
  document.querySelector('#location').textContent = tree.place;
  heading.textContent = `${tree.name} in ${season.value.toLowerCase()}`;
  document.querySelector('#observations').textContent = tree.signs[quarter];
  list.replaceChildren();
  const checks = [tree.check, tree.signs[quarter], 'Record any change since your first visit.'];
  checks.forEach((check, i) => {
    const [month, visit] = visits[quarter * 3 + i];
    const item = document.createElement('li');
    const title = document.createElement('h3');
    title.textContent = month;
    item.append(title);
    [visit, check].forEach((task, j) => {
      const label = document.createElement('label');
      const box = document.createElement('input');
      box.type = 'checkbox';
      box.value = `${index}-${month}-${j}`;
      box.checked = completed.has(box.value);
      label.append(box, task);
      item.append(label);
    });
    list.append(item);
  });
  updateCopy();
}

list.addEventListener('change', ({ target }) => {
  if (target.checked) completed.add(target.value);
  else completed.delete(target.value);
  updateCopy();
});
const selected = () => choices.findIndex(choice => choice.checked);
choices.forEach((choice, i) => choice.addEventListener('change', () => display(i)));
pins.forEach((pin, i) => pin.addEventListener('click', () => display(i)));
season.addEventListener('change', () => display(selected()));
display(selected());
