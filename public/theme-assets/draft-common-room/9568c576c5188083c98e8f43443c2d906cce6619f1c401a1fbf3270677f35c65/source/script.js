const scheme = matchMedia('(prefers-color-scheme: dark)');
function appearance() {
  const mode = new URLSearchParams(location.search).get('mode');
  document.documentElement.dataset.mode = ['light', 'dark'].includes(mode) ? mode : scheme.matches ? 'dark' : 'light';
}
appearance();
scheme.addEventListener('change', appearance);

const folders = [
  [['What could you hear from your bedroom window?', 4], ['Who sat where at the dinner table?', 5], ['What did the house smell like on Sundays?', 3]],
  [['How did you get your first job?', 6], ['Which task took the longest to learn?', 5], ['Who made the workday go faster?', 4]],
  [['Where did you go to be alone?', 4], ['What used to stand on the busiest corner?', 6], ['Which shortcut do you still remember?', 3]],
];
const get = id => document.getElementById(id);
const topics = [...document.querySelectorAll('.folders input')];
const list = document.querySelector('ol');
const chosen = [folders[0][0]];
let activeFolder = 0;

function outline() {
  list.replaceChildren();
  get('copy').hidden = true;
  get('select').disabled = !chosen.length;
  const duration = chosen.reduce((total, item) => total + item[1], 0);
  get('duration').textContent = chosen.length ? `About ${duration} minutes` : 'Choose a question to begin.';
  chosen.forEach(([question, minutes], i) => {
    const item = document.createElement('li');
    const prompt = document.createElement('div');
    prompt.textContent = `${question} (${minutes}\u00a0min)`;
    item.append(prompt);
    if (i > 0) {
      const up = document.createElement('button');
      up.type = 'button';
      up.textContent = 'Move up';
      up.setAttribute('aria-label', `Move up question ${i + 1}`);
      up.addEventListener('click', () => {
        [chosen[i], chosen[i - 1]] = [chosen[i - 1], chosen[i]];
        outline();
        const moved = list.children[i - 1];
        moved.tabIndex = -1;
        (i === 1 ? moved : moved.querySelector('button')).focus();
      });
      item.append(up);
    }
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.textContent = 'Remove';
    remove.setAttribute('aria-label', `Remove question ${i + 1}: ${question}`);
    remove.addEventListener('click', () => {
      chosen.splice(i, 1);
      openFolder(activeFolder);
      outline();
      const next = list.children[Math.min(i, chosen.length - 1)];
      (next ? next.lastElementChild : get('prompts').querySelector('input')).focus();
    });
    item.append(remove);
    list.append(item);
  });
}
function openFolder(index) {
  activeFolder = index;
  document.querySelector('legend').textContent = `${topics[index].value} questions`;
  get('prompts').replaceChildren();
  for (const prompt of folders[index]) {
    const label = document.createElement('label');
    const box = document.createElement('input');
    box.type = 'checkbox';
    box.checked = chosen.includes(prompt);
    box.addEventListener('change', () => {
      if (box.checked) chosen.push(prompt);
      else chosen.splice(chosen.indexOf(prompt), 1);
      outline();
    });
    label.append(box, `${prompt[0]} (${prompt[1]} min)`);
    get('prompts').append(label);
  }
}
topics.forEach((topic, i) => topic.addEventListener('change', () => openFolder(i)));
get('select').addEventListener('click', () => {
  get('copy').hidden = false;
  const text = get('text');
  text.value = [get('duration').textContent, ...chosen.map(([question, minutes], i) => `${i + 1}. ${question} (${minutes} min)`)].join('\n');
  text.focus();
  text.select();
});
openFolder(topics.findIndex(topic => topic.checked));
outline();
