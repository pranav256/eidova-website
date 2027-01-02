const rules = {
  both: (a, b) => Number(Boolean(a && b)),
  either: (a, b) => Number(Boolean(a || b)),
  different: (a, b) => Number(a !== b),
};
const cases = [
  { rule: 'both', observations: [[0, 0], [0, 1], [1, 0]], probe: [1, 1] },
  { rule: 'either', observations: [[0, 1], [1, 0], [1, 1]], probe: [0, 0] },
  { rule: 'different', observations: [[0, 0], [0, 1], [1, 1]], probe: [1, 0] },
];
function assess(index, rule, prediction) {
  const item = cases[index];
  if (!item || !Object.hasOwn(rules, rule) || !['0', '1'].includes(prediction)) return { ok: false, message: 'Choose a rule and an output before recording.' };
  const mismatch = item.observations.find(([a, b]) => rules[rule](a, b) !== rules[item.rule](a, b));
  if (mismatch) {
    const [a, b] = mismatch;
    return { ok: false, message: `Compare the recorded probe A ${a}, B ${b}: its output is ${rules[item.rule](a, b)}. Your rule would give ${rules[rule](a, b)}. Try another rule.` };
  }
  const expected = rules[item.rule](...item.probe);
  if (Number(prediction) !== expected) return { ok: false, message: 'Your rule fits the observations. Apply that rule to the unseen inputs and try the output again.' };
  return { ok: true, message: `Diagnosis recorded: A ${item.probe[0]}, B ${item.probe[1]} gives output ${expected}. Your rule explains every recorded probe.` };
}

if (typeof document !== 'undefined') {
  const get = id => document.getElementById(id);
  const form = get('diagnosis');
  const saved = new Map();
  let active = 0;
  function progress() {
    get('progress').textContent = `${[...saved.values()].filter(value => value.ok).length} of 3 cases recorded`;
  }
  function load() {
    const item = cases[active];
    const prior = saved.get(active);
    get('observations').replaceChildren();
    item.observations.forEach(([a, b], i) => {
      const row = document.createElement('tr');
      [i + 1, a, b, rules[item.rule](a, b)].forEach((value, column) => {
        const cell = document.createElement(column === 0 ? 'th' : 'td');
        if (column === 0) cell.scope = 'row';
        cell.textContent = value;
        row.append(cell);
      });
      get('observations').append(row);
    });
    for (const control of form.querySelectorAll('input')) control.checked = control.value === prior?.[control.name];
    get('probe').textContent = `Unseen probe: A ${item.probe[0]}, B ${item.probe[1]}. What should the output be?`;
    get('feedback').textContent = prior?.message ?? 'Choose a rule and a prediction. Nothing is timed.';
    progress();
  }
  get('case').addEventListener('change', event => { active = Number(event.target.value); load(); });
  form.addEventListener('submit', event => {
    event.preventDefault();
    const rule = form.elements.rule.value;
    const prediction = form.elements.prediction.value;
    const result = assess(active, rule, prediction);
    saved.set(active, { rule, prediction, ...result });
    get('feedback').textContent = result.message;
    progress();
  });
  form.addEventListener('change', () => {
    saved.set(active, { rule: form.elements.rule.value, prediction: form.elements.prediction.value, ok: false, message: 'Choices changed. Record the diagnosis to check them.' });
    get('feedback').textContent = saved.get(active).message;
    progress();
  });
  form.addEventListener('reset', () => {
    saved.delete(active);
    get('feedback').textContent = 'This case is reset. Choose a rule and a prediction.';
    progress();
  });
  get('case').value = '0';
  form.reset();
  load();
}
if (typeof module !== 'undefined') module.exports = { rules, cases, assess };
