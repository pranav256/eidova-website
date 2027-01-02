const cues = [
  ['014 / The list','ADA: Every dawn it goes like this. First the milk float, then the bell, then the train.\n\n[Glass bottles clatter on the cobbles.]'],
  ['027 / A gap','[Six seconds of missing tape.]\n\nADA: That means I have just a minute to get to the gate. Has the post come yet?'],
  ['083 / At the gate','[A train rattles across the bridge.]\n\nJON: You got here in time. Look, a letter. I set off when the bell rang a minute ago.']
];
const reasons = ['The bottles place the milk float at 014. Try the sound that follows it.','Correct. The bell falls between the milk float and the train. Jon heard it a minute before the train crossed the bridge.','The train is still on the tape at 083. Which sound warned Ada that it was coming?'];
const keys = [...document.querySelectorAll('#keys button')];
const answers = [...document.querySelectorAll('#answers button')];
const reply = document.querySelector('#reply');
const start = reply.textContent;
const visited = new Set();
function read(index) {
  visited.add(index);
  keys.forEach((key,i) => key.setAttribute('aria-pressed',i === index));
  document.querySelectorAll('use').forEach((el,i) => el.setAttribute('transform','rotate('+(index*27+i*38)+')'));
  document.querySelector('#scene').textContent = cues[index][0];
  document.querySelector('#transcript').textContent = cues[index][1];
  document.querySelector('#read').textContent = visited.size+' of 3 read';
  answers.forEach(button => button.disabled = visited.size < 3);
  if (visited.size === 3 && reply.textContent === start) reply.textContent = 'Choose the sound that fits both clues.';
}
keys.forEach((key,i) => key.onclick = () => read(i));
answers.forEach((answer,i) => answer.onclick = () => {
  answers.forEach(button => button.setAttribute('aria-pressed',button === answer));
  reply.textContent = reasons[i];
});
document.querySelector('#rewind').onclick = () => {
  visited.clear();
  answers.forEach(button => button.setAttribute('aria-pressed',false));
  reply.textContent = start;
  read(0);
};
read(0);
