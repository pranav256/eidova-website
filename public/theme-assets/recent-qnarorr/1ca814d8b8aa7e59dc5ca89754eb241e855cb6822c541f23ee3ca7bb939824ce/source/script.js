const get = id => document.getElementById(id);
const money = n => '$'+n.toLocaleString('en-US');
function calculate() {
  const bill = Number(get('bill').value);
  const deductible = Number(get('deduct').value);
  const limit = Number(get('cap').value);
  const first = Math.min(bill,deductible);
  const payment = Math.min(bill-first,limit);
  const above = bill-first-payment;
  get('cost').value = money(bill);
  for (const [key,amount] of Object.entries({first,extra:above,insurer:payment,you:first+above,total:bill})) {
    get(key).textContent = money(amount);
  }
  get('cover').style.width = (bill ? payment/bill*100 : 0)+'%';
  get('share').style.width = (bill ? (bill-payment)/bill*100 : 0)+'%';
  get('detail').textContent = !bill ? 'There is no bill to split.' : !payment ? 'The bill is within your deductible.' : above ? 'You also pay '+money(above)+' above the limit.' : 'The insurer covers '+money(payment)+' of the bill.';
}
for (const field of ['bill','deduct','cap']) get(field).oninput = calculate;
get('reset').onclick = () => {
  get('bill').value = 1800;
  get('deduct').value = 500;
  get('cap').value = 3000;
  calculate();
};
calculate();
