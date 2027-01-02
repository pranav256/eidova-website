const forks = [
  ['Where shall we start?', ['wood', 'Pine woods', 15, 'Follow the amber blazes. Look for cones opened by squirrels.'], ['dunes', 'High dunes', 25, 'Take the boardwalk to the crest. Look for gulls in the updraft.']],
  ['What catches your eye?', ['stream', 'Stepping stones', 20, 'Follow the brook to the stone crossing. Look for ripples behind the rocks.'], ['field', 'Poppy meadow', 15, 'Cross the stile and trace the field edge. Count the poppies in one patch.']],
  ['One last stop?', ['tower', 'Beacon Point', 30, 'Climb to the lighthouse. Follow the coast path back to the jetty.'], ['pond', 'Stillwater Pool', 10, 'Pause among the reeds. Follow the plank path back to the jetty.']],
];
const answers = [];
const question = document.querySelector('#question');
const choices = document.querySelector('#choices');
const route = document.querySelector('#route');
const back = document.querySelector('#back');
const restart = document.querySelector('#restart');

function render() {
  const step = answers.length;
  const fork = forks[step];
  back.hidden = restart.hidden = !step;
  route.hidden = Boolean(fork);
  choices.hidden = !fork;
  document.querySelector('#step').textContent = fork ? `Choice ${step + 1} of 3` : 'Your Little Bay walk';
  document.querySelector('#hint').textContent = step ? answers.map(item => item[1]).join(' / ') : 'Pick a landscape for your walk around Little Bay.';
  if (fork) {
    question.textContent = fork[0];
    [...choices.children].forEach((button, i) => {
      const [image, name] = fork[i + 1];
      button.querySelector('use').setAttribute('href', `#${image}`);
      button.querySelector('span').textContent = name;
    });
  } else {
    question.textContent = `${answers.reduce((total, item) => total + item[2], 0)} minutes on foot`;
    route.replaceChildren();
    for (const [image, name, minutes, note] of answers) {
      const row = document.createElement('li');
      const art = choices.querySelector('svg').cloneNode(true);
      art.querySelector('use').setAttribute('href', `#${image}`);
      const title = document.createElement('h2');
      title.textContent = `${name}, ${minutes} min`;
      const detail = document.createElement('p');
      detail.textContent = note;
      row.append(art, title, detail);
      route.append(row);
    }
  }
  question.focus({ preventScroll: true });
}

[...choices.children].forEach((button, i) => button.addEventListener('click', () => {
  answers.push(forks[answers.length][i + 1]);
  render();
}));
back.addEventListener('click', () => { answers.pop(); render(); });
restart.addEventListener('click', () => { answers.length = 0; render(); });
