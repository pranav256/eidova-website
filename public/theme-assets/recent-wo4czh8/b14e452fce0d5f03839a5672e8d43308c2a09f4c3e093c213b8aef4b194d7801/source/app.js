const orders = [
  {fruit:'apple', count:2, price:65, paid:200},
  {fruit:'pear', count:3, price:85, paid:500},
  {fruit:'orange', count:1, price:95, paid:200}
];
const hand = [];
const coins = document.querySelectorAll('#coins button');
const undo = document.querySelector('#undo');
const check = document.querySelector('#check');
const message = document.querySelector('#message');
const money = pence => `£${(pence / 100).toFixed(2)}`;
let round = 0;
let solved = false;
function countHand() {
  const sum = hand.reduce((a, b) => a + b, 0);
  document.querySelector('output').value = money(sum);
  document.querySelector('#list').textContent = hand.map(value => value === 100 ? '£1' : `${value}p`).join(' + ') || 'No coins yet.';
  undo.disabled = solved || hand.length === 0;
  coins.forEach(button => { button.disabled = solved; });
  message.textContent = '';
  return sum;
}
function serve() {
  const {fruit, count, price, paid} = orders[round];
  const label = `${count} ${fruit}${count > 1 ? 's' : ''}`;
  document.querySelector('#produce').textContent = label;
  document.querySelector('#order').textContent = label;
  document.querySelector('#price').textContent = `${price}p each`;
  document.querySelector('#bill').textContent = money(count * price);
  document.querySelector('#paid').textContent = money(paid);
  document.querySelector('#round').textContent = `Customer ${round + 1} of ${orders.length}`;
  const picture = document.querySelector('#fruit');
  picture.replaceChildren();
  for (let i = 0; i < count; i++) {
    for (const shape of [fruit, 'stem']) {
      const item = document.createElementNS(picture.namespaceURI, 'use');
      item.setAttribute('href', `#${shape}`);
      item.setAttribute('x', 225 + (i - (count - 1) / 2) * 135);
      item.setAttribute('y', 110);
      picture.append(item);
    }
  }
  hand.length = 0;
  solved = false;
  check.textContent = 'Check change';
  countHand();
}
coins.forEach(button => button.addEventListener('click', () => { hand.push(Number(button.value)); countHand(); }));
undo.addEventListener('click', () => { hand.pop(); countHand(); if (!hand.length) coins[0].focus(); });
check.addEventListener('click', () => {
  if (solved) {
    round = (round + 1) % orders.length;
    serve();
    document.querySelector('#stall').focus();
    return;
  }
  const {count, price, paid} = orders[round];
  const difference = paid - count * price - countHand();
  if (difference) {
    message.textContent = difference > 0 ? `You need ${money(difference)} more.` : `That’s ${money(-difference)} too much.`;
    return;
  }
  solved = true;
  countHand();
  const end = round === orders.length - 1;
  message.textContent = end ? 'All three customers have the right change.' : 'Exactly right. The next customer is waiting.';
  check.textContent = end ? 'Play again' : 'Next customer';
});
document.querySelector('#restart').addEventListener('click', () => { round = 0; serve(); });
serve();
