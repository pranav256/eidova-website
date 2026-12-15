const get = id => document.getElementById(id);
const show = get('show');
const plans = [new Set(),new Set()];
const taken = [['A3','B1','C2'],['A1','B2','C4','D2']];
const price = seat => 'AB'.includes(seat[0]) ? 32 : 24;
const seats = [];
for (const row of 'ABCD') {
  for (let number=1; number<=4; number++) {
    const button = document.createElement('button');
    const seat = row+number;
    button.textContent = seat;
    button.addEventListener('click',()=>{
      const chosen = plans[show.selectedIndex];
      if (chosen.has(seat)) chosen.delete(seat);
      else if (chosen.size < 4) chosen.add(seat);
      else {
        get('status').textContent = 'Four selected. Remove one to choose another.';
        return;
      }
      update();
    });
    seats.push(button);
    document.querySelector('.rows').append(button);
  }
}

function update() {
  const selected = plans[show.selectedIndex];
  for (const button of seats) {
    const seat = button.textContent;
    button.disabled = taken[show.selectedIndex].includes(seat);
    button.setAttribute('aria-pressed',selected.has(seat));
    button.setAttribute('aria-label',`${seat}, ${button.disabled?'taken':`$${price(seat)}`}`);
  }
  const tickets = [...selected].sort();
  const total = tickets.reduce((sum,seat)=>sum+price(seat),0);
  get('items').replaceChildren(...tickets.map(seat=>{
    const item = document.createElement('li');
    item.textContent = `Seat ${seat}`;
    const value = document.createElement('span');
    value.textContent = `$${price(seat)}`;
    item.append(value);
    return item;
  }));
  get('total').value = `$${total}`;
  get('status').textContent = `${tickets.length} of 4 selected · $${total}`;
  get('summary').hidden = true;
  get('review').disabled = get('clear').disabled = tickets.length === 0;
  const detail = `Sunday quartet · Cedar Room · 16 May 2027 · ${show.value} · ${tickets.join(', ')} · $${total}`;
  get('detail').textContent = detail;
  get('download').href = `data:text/plain;charset=utf-8,${encodeURIComponent(detail+'\nPlanning example only. No reservation.')}`;
}
show.addEventListener('change',update);
get('clear').addEventListener('click',()=>{
  plans[show.selectedIndex].clear();
  update();
  seats.find(button=>!button.disabled).focus();
});
get('review').addEventListener('click',()=>{
  get('summary').hidden = false;
  get('summary').querySelector('h3').focus();
});
update();
document.querySelector('.receipt').hidden = false;
