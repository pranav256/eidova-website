const gates = {
  '0000':['Always off','0','All four rows are off.'],
  '0001':['AND','A ∧ B','Both inputs must be on.'],
  '0010':['A only','A ∧ ¬B','A must be on while B is off.'],
  '0011':['Follow A','A','The output follows A and ignores B.'],
  '0100':['B only','¬A ∧ B','B must be on while A is off.'],
  '0101':['Follow B','B','The output follows B and ignores A.'],
  '0110':['XOR','A ⊕ B','Exactly one input must be on.'],
  '0111':['OR','A ∨ B','At least one input must be on.'],
  '1000':['NOR','¬(A ∨ B)','Both inputs must be off.'],
  '1001':['XNOR','¬(A ⊕ B)','The two inputs must match.'],
  '1010':['NOT B','¬B','The output is the opposite of B.'],
  '1011':['B implies A','¬B ∨ A','Only the combination B on and A off fails.'],
  '1100':['NOT A','¬A','The output is the opposite of A.'],
  '1101':['A implies B','¬A ∨ B','Only the combination A on and B off fails.'],
  '1110':['NAND','¬(A ∧ B)','At least one input must be off.'],
  '1111':['Always on','1','All four rows are on.']
};
const bits = [...document.querySelectorAll('input')];
function decode() {
  const pattern = bits.map(bit => Number(bit.checked)).join('');
  const [name,formula,rule] = gates[pattern];
  document.querySelector('#name').textContent = name;
  document.querySelector('#formula').textContent = 'Q = ' + formula;
  document.querySelector('#rule').textContent = rule;
  document.querySelector('#symbol').textContent = name.length > 7 ? pattern : name;
  document.querySelector('figure svg').setAttribute('aria-label', name + ' with output pattern ' + pattern);
}
bits.forEach(bit => bit.onchange = decode);
document.querySelector('#invert').onclick = () => {
  bits.forEach(bit => bit.checked = !bit.checked);
  decode();
};
document.querySelector('#reset').onclick = () => {
  bits.forEach(bit => bit.checked = bit.defaultChecked);
  decode();
};
decode();
