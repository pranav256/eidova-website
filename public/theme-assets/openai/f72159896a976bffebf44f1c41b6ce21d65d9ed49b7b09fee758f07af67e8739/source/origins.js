const entries = [
  ['haiku','Japanese','She wrote a haiku about the sound of a kettle cooling.','A haiku is a short poem. In its home language, the traditional poem counts sound units called on, which differ from English syllables.'],
  ['kindergarten','German','Our son starts kindergarten in September.','Kinder means children and Garten means garden. Friedrich Fröbel used the garden as an image for a place where young children grow through play.'],
  ['opera','Italian','My first opera lasted longer than the last train home.','Opera means work. In opera in musica, a work set to music, the opening word came to stand for the whole performance.'],
  ['graffiti','Italian','By morning the wall was covered in blue graffiti.','Graffiti is the plural of graffito, a scratched inscription. English often treats the plural as a single mass noun.'],
  ['tsunami','Japanese','The museum marks the height of the tsunami on its wall.','Tsu means harbour and nami means wave. Out at sea the wave can be difficult to notice before it rises in shallow water.'],
  ['zeitgeist','German','The costumes capture the zeitgeist of the sixties.','Zeit means time and Geist means spirit. Together they describe the ideas and feelings that mark a particular age.']
];
const word = document.querySelector('#word');
const next = document.querySelector('#next');
const again = document.querySelector('#again');
const choices = document.querySelectorAll('[role=group] button');
const response = document.querySelector('#response');
const index = document.querySelector('dl');
const progress = document.querySelector('#progress');
let current = 0;

function show() {
  const [term,,sentence] = entries[current];
  document.querySelector('#position').textContent = `Word ${current+1} of ${entries.length}`;
  word.textContent = term;
  document.querySelector('#sentence').textContent = sentence;
  response.textContent = 'Choose a language to reveal the story.';
  next.hidden = true;
  for (const choice of choices) {
    choice.disabled = false;
    choice.classList.remove('answer');
  }
}

for (const choice of choices) {
  choice.addEventListener('click', () => {
    const [term,language,,story] = entries[current];
    if (choice.textContent !== language) {
      response.textContent = `Try another language. ${term} did not enter English from ${choice.textContent}.`;
      return;
    }
    choice.classList.add('answer');
    for (const button of choices) button.disabled = true;
    response.textContent = `${language} is right. ${story}`;
    const heading = document.createElement('dt');
    const description = document.createElement('dd');
    heading.textContent = `${term} · ${language}`;
    description.textContent = story;
    index.append(heading,description);
    progress.textContent = `${current+1} of ${entries.length} matched.`;
    next.hidden = false;
    again.hidden = current !== entries.length-1;
    next.textContent = current === entries.length-1 ? 'Read all six stories ↓' : 'Next word →';
    next.focus();
  });
}
next.addEventListener('click', () => {
  if (current === entries.length-1) {
    document.querySelector('#list').focus();
    return;
  }
  current++;
  show();
  word.focus();
});
again.addEventListener('click', () => {
  current = 0;
  index.replaceChildren();
  progress.textContent = 'Your matches will appear here.';
  again.hidden = true;
  show();
  word.focus();
});
show();
