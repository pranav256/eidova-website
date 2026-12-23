const delay = document.querySelector('#delay');
const temp = document.querySelector('#temp');
function update() {
  const speed = 331 + 0.6 * temp.valueAsNumber;
  const metres = speed * delay.valueAsNumber / 2;
  document.querySelector('#distance').value = metres.toFixed(1) + ' m';
  const seconds = delay.valueAsNumber.toFixed(1);
  document.querySelector('#seconds').textContent = seconds + ' s';
  document.querySelector('#degrees').textContent = temp.value + ' °C';
  delay.setAttribute('aria-valuetext', seconds + (seconds === '1.0' ? ' second' : ' seconds'));
  temp.setAttribute('aria-valuetext', temp.value + (temp.value === '1' ? ' degree Celsius' : ' degrees Celsius'));
  document.querySelector('#speed').textContent = speed.toFixed(1) + ' m/s';
  const x = 690 - metres * .65;
  document.querySelector('#source').setAttribute('transform', 'translate(' + x + ' 0)');
  document.querySelector('#trace').setAttribute('transform', 'translate(' + x + ' 0) scale(' + (800 - x) / 515 + ' 1) translate(-285 0)');
}
delay.addEventListener('input', update);
temp.addEventListener('input', update);
document.querySelector('#reset').addEventListener('click', () => {
  delay.value = '1';
  temp.value = '20';
  update();
});
update();
