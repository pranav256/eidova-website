const signals = [
  [1,'M214 221L162 141L213 80M286 221L338 141L287 80','M213 80L265 26M287 80L235 26','Arms raised with the wands crossed'],
  [2,'M214 221L99 260M286 221L401 260','M99 260L39 281M401 260L461 281','Both arms are extended and patting down'],
  [0,'M214 221H137V141M286 221H363V141','M137 141L163 82M363 141L337 82','Elbows bent with forearms moving toward the head']
];
const get = id => document.getElementById(id);
const choices = [...get('answers').children];
let round = 0;
function show() {
  const [,arms,wands,pose] = signals[round];
  get('round').textContent = `Signal ${round+1} of 3`;
  get('sleeves').setAttribute('d',arms);
  get('wands').setAttribute('d',wands);
  get('pose').textContent = pose;
  get('message').textContent = '';
  get('next').hidden = true;
  choices.forEach(button => button.disabled = false);
}
choices.forEach((button,i) => button.onclick = () => {
  if (i !== signals[round][0]) {
    get('message').textContent = signals[round][3]+'. Try another answer.';
    return;
  }
  get('message').textContent = round === 2 ? 'All three signals matched.' : `Correct. ${signals[round][3]}.`;
  choices.forEach(choice => choice.disabled = true);
  get('next').textContent = round === 2 ? 'Practice again' : 'Next signal';
  get('next').hidden = false;
  get('next').focus();
});
get('next').onclick = () => {
  round = (round+1) % signals.length;
  show();
  choices[0].focus();
};
show();
