const servings = document.querySelector('#serves');
const amounts = [...document.querySelectorAll('li b')];
const perPerson = amounts.map(amount => Number(amount.textContent) / 4);
const items = [...document.querySelectorAll('input[type="checkbox"]')];
const clear = document.querySelector('.progress button');

function updateList() {
  const gathered = items.filter(item => item.checked).length;
  document.querySelector('#count').value = `${gathered} of ${items.length} gathered`;
  clear.disabled = gathered === 0;
}

function scaleRecipe() {
  amounts.forEach((amount, index) => {
    amount.textContent = String(perPerson[index] * Number(servings.value));
  });
}

servings.addEventListener('change', scaleRecipe);
for (const item of items) item.addEventListener('change', updateList);
clear.addEventListener('click', () => {
  for (const item of items) item.checked = false;
  items[0].focus();
  updateList();
});
scaleRecipe();
updateList();
servings.disabled = false;
document.querySelector('.progress').hidden = false;
