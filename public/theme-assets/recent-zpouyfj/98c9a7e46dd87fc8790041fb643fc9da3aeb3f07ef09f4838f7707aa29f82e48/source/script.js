const chapters = [...document.querySelectorAll('article')];
const links = [...document.querySelectorAll('#drawer a')];

function readChapter() {
  const current = chapters.find(chapter => '#'+chapter.id === location.hash) || chapters[0];
  for (const chapter of chapters) chapter.hidden = chapter !== current;
  for (const link of links) {
    if (link.hash === '#'+current.id) link.setAttribute('aria-current','page');
    else link.removeAttribute('aria-current');
  }
  const heading = current.querySelector('h2');
  document.title = `${heading.textContent} | Small Repairs`;
  if (location.hash === '#'+current.id) {
    heading.focus({preventScroll:true});
    current.scrollIntoView({block:'nearest'});
  }
}
window.addEventListener('hashchange',readChapter);
document.querySelector('footer a').onclick = event => {
  event.preventDefault();
  document.querySelector('#drawer [aria-current]').focus();
  document.getElementById('drawer').scrollIntoView({block:'nearest'});
};
readChapter();
