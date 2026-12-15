const readings = [
  [4, 30, '4:06', '5:30'], [10, 15, '10:03', '9:15'], [7, 0, '12:35', '7:12'],
  [11, 45, '12:45', '11:09'], [12, 5, '1:05', '12:01'], [3, 55, '4:55', '3:11']
];
const choices = document.querySelector('#choices');
const next = document.querySelector('#next');
const feedback = document.querySelector('#feedback');
let round = 0;
function showClock() {
  const [hour, minutes, first, second] = readings[round];
  const answer = hour + ':' + String(minutes).padStart(2, '0');
  document.querySelector('#step').textContent = 'Clock ' + (round + 1) + ' of ' + readings.length;
  document.querySelector('#hour').setAttribute('transform', 'rotate(' + (hour * 30 + minutes / 2) + ')');
  document.querySelector('#minute').setAttribute('transform', 'rotate(' + minutes * 6 + ')');
  const position = minutes ? 'between ' + hour + ' and ' + (hour % 12 + 1) : 'on ' + hour;
  document.querySelector('#clock').setAttribute('aria-label', 'Short hand ' + position + ', long hand on ' + (minutes / 5 || 12));
  choices.replaceChildren();
  feedback.textContent = '';
  next.hidden = true;
  const options = [first, second];
  options.splice((round + 1) % 3, 0, answer);
  for (const time of options) {
    const choice = document.createElement('button');
    choice.textContent = time;
    choice.onclick = () => {
      if (time !== answer) {
        feedback.textContent = time.split(':')[0] === String(hour) ? 'Count by fives from 12 to the long hand.' : 'Try the last number the short hand reached.';
        return;
      }
      choice.classList.add('correct');
      for (const item of choices.children) item.disabled = true;
      const last = round === readings.length - 1;
      feedback.textContent = 'Yes, it’s ' + answer + '.' + (last ? ' You read all six clocks!' : '');
      next.textContent = last ? 'Play again' : 'Next clock';
      next.hidden = false;
      next.focus();
    };
    choices.append(choice);
  }
}
next.onclick = () => {
  round = (round + 1) % readings.length;
  showClock();
  choices.firstElementChild.focus();
};
showClock();
