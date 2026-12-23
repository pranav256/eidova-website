const pet = document.querySelector('#pet');
const printButton = document.querySelector('#print');
function update() {
  const skills = [...document.querySelectorAll('input:checked')].map(box => box.value);
  document.querySelector('#name').textContent = pet.value.trim() || 'Your pup';
  document.querySelector('#skills').value = skills.join(' · ') || 'Choose a trick';
  const message = !pet.value.trim() ? 'Add your dog’s name.' : !skills.length ? 'Choose at least one trick.' : '';
  document.querySelector('#hint').textContent = message;
  printButton.disabled = Boolean(message);
}
document.querySelector('.maker').addEventListener('input', update);
printButton.addEventListener('click', () => window.print());
update();
