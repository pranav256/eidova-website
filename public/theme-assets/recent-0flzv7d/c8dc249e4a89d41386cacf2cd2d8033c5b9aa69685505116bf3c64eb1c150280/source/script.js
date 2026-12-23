const seasons = [[8,12,16,5,8,12,32,7],[9,4,10,18,28,15,10,6],[8,27,12,9,5,8,13,18],[31,9,6,8,5,9,14,18]];
const directions = ['north','northeast','east','southeast','south','southwest','west','northwest'];
const buttons = [...document.querySelectorAll('button')];
const select = document.querySelector('select');
function draw(index) {
  const values = seasons[select.selectedIndex];
  const selected = index ?? values.indexOf(Math.max(...values));
  document.querySelectorAll('.sector').forEach((petal,i) => {
    const r = 4.8 * values[i];
    const x = r * Math.sin(.32), y = -r * Math.cos(.32);
    petal.setAttribute('d','M0 0 L'+(-x)+' '+y+' A'+r+' '+r+' 0 0 1 '+x+' '+y+' Z');
    petal.classList.toggle('picked',i === selected);
    buttons[i].setAttribute('aria-pressed',i === selected);
  });
  document.querySelector('[role=status]').textContent = values[selected]+'% of '+select.value.toLowerCase()+' winds came from the '+directions[selected]+'.';
  document.querySelector('dl').innerHTML = buttons.map((button,i) => '<div><dt>'+button.textContent+'</dt><dd>'+values[i]+'%</dd></div>').join('');
}
buttons.forEach((button,i) => button.onclick = () => draw(i));
select.onchange = () => draw();
draw();
