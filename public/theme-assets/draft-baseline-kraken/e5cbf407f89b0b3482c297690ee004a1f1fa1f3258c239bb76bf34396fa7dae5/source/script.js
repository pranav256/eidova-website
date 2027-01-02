const lots = [
  {value:75, bids:[55,42,68]},
  {value:50, bids:[35,60,25]},
  {value:90, bids:[82,44,71]}
];
const get = id => document.getElementById(id);
function show(open) {
  const choice = get('prop').selectedIndex;
  const lot = lots[choice];
  const bid = Number(get('amount').value);
  const offers = [...lot.bids,bid].map((price,i) => ({price,name:['Ari','River','Lee','You'][i]}));
  if (open) offers.sort((a,b) => b.price-a.price);
  const win = offers[0].name === 'You';
  get('price').value = bid+(bid === 1 ? ' coin' : ' coins');
  get('worth').textContent = lot.value;
  get('art').textContent = get('prop').value;
  document.querySelectorAll('.prop').forEach((prop,i) => prop.toggleAttribute('hidden',choice !== i));
  get('reveal').textContent = open ? 'Seal bids' : 'Reveal bids';
  get('winner').textContent = !open ? 'Bids are sealed' : win ? 'You win the lot' : offers[0].name+' wins the lot';
  const rows = offers.map(({name,price}) => {
    const row = document.createElement('li');
    const own = name === 'You';
    row.toggleAttribute('data-own',own);
    const bar = document.createElement('i');
    const amount = document.createElement('b');
    bar.style.width = open || own ? price+'%' : '100%';
    amount.textContent = open || own ? price : '?';
    row.append(name,bar,amount);
    return row;
  });
  document.querySelector('ol').replaceChildren(...rows);
  const first = offers[0].price, second = offers[1].price;
  const result = [first,win ? lot.value-first : 0,second,win ? lot.value-second : 0];
  document.querySelectorAll('td').forEach((cell,i) => cell.textContent = open ? result[i] : '—');
}
get('amount').oninput = get('prop').onchange = () => show(false);
get('reveal').onclick = () => show(get('reveal').textContent === 'Reveal bids');
show(false);
