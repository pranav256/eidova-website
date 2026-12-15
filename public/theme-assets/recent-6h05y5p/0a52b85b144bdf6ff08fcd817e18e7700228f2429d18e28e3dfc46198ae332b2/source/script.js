const light = document.querySelector('#light');
const shadow = document.querySelector('#shadow');
const pieces = document.querySelectorAll('[name="piece"]');
const notes = document.querySelectorAll('#index dl div');

function project() {
  const step = light.valueAsNumber;
  const caption = step === 0 ? 'Shadow straight ahead' : `Shadow to the ${step > 0 ? 'left' : 'right'}`;
  shadow.setAttribute('transform', `matrix(1 0 ${step / 15} -.28 0 0)`);
  document.querySelector('#metal').setAttribute('gradientTransform', `translate(${step / 42} 0)`);
  document.querySelector('#readout').textContent = caption;
  light.setAttribute('aria-valuetext', step === 0 ? 'Centre' : `${Math.abs(step)} steps ${step > 0 ? 'right' : 'left'}`);
}

function selectPiece(index) {
  const [name, material, description] = notes[index].children;
  document.querySelector('#object').setAttribute('href', `#${pieces[index].value}`);
  shadow.setAttribute('href', ['#ring', '#crease', '#rods'][index]);
  document.querySelector('#art-title').textContent = name.textContent;
  document.querySelector('#art-desc').textContent = description.textContent;
  document.querySelector('#name').textContent = name.textContent;
  document.querySelector('#material').textContent = material.textContent;
  document.querySelector('#number').textContent = `0${index + 1} / 03`;
}

pieces.forEach((piece, index) => {
  piece.addEventListener('change', () => selectPiece(index));
  if (piece.checked) selectPiece(index);
});
light.addEventListener('input', project);
document.querySelector('#centre').addEventListener('click', () => {
  light.value = '0';
  project();
});
project();
