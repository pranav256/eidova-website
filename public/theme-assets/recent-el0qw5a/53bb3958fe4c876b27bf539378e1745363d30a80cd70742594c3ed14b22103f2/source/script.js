const dusk = document.querySelector('#dusk');
const form = document.querySelector('form');
const email = document.querySelector('#email');
const session = document.querySelector('#session');
const error = document.querySelector('#error');
const pass = document.querySelector('#pass');

function setLight(on) {
  document.body.classList.toggle('night', on);
  dusk.setAttribute('aria-pressed', String(on));
}
setLight(matchMedia('(prefers-color-scheme: dark)').matches);
dusk.addEventListener('click', () => setLight(!document.body.classList.contains('night')));

function edit() {
  pass.hidden = true;
  form.hidden = false;
  error.textContent = '';
  email.removeAttribute('aria-invalid');
  email.focus();
}
document.querySelector('#edit').addEventListener('click', edit);
for (const choice of document.querySelectorAll('[data-choice]')) {
  choice.addEventListener('click', () => {
    session.selectedIndex = Number(choice.dataset.choice);
    edit();
    session.focus();
  });
}
email.addEventListener('input', () => {
  error.textContent = '';
  email.removeAttribute('aria-invalid');
});
form.addEventListener('submit', event => {
  event.preventDefault();
  if (!email.validity.valid) {
    email.setAttribute('aria-invalid', 'true');
    error.textContent = 'Enter an email address like listener@example.com.';
    email.focus();
    return;
  }
  document.querySelector('#guest').textContent = email.value;
  document.querySelector('#date').textContent = session.value;
  form.hidden = true;
  pass.hidden = false;
  pass.querySelector('h2').focus();
});
