function calculatePlan(diameter, height, wet, fired) {
  const values = [diameter, height, wet, fired];
  if (values.some(value => !Number.isFinite(value))) throw new Error('Enter a number in every measurement field.');
  if (diameter < 20 || diameter > 500 || height < 10 || height > 500) throw new Error('Use a diameter from 20 to 500 mm and a height from 10 to 500 mm.');
  if (wet < 10 || wet > 500 || fired < 1 || fired >= wet) throw new Error('Use a wet test length from 10 to 500 mm and a shorter, positive fired length.');
  const units = values.map(value => Math.round(value * 10));
  if (values.some((value, index) => value !== units[index] / 10)) throw new Error('Use measurements in steps of 0.1 mm.');
  const [diameterTenths, heightTenths, wetTenths, firedTenths] = units;
  const retained = fired / wet;
  if (retained < 0.75) throw new Error('This test bar lost more than 25%. Check the marks and units before making a plan.');
  return {diameter, height, wet, fired, shrinkage: (1 - retained) * 100, wetDiameter: Math.ceil(diameterTenths * wetTenths / (10 * firedTenths)), wetHeight: Math.ceil(heightTenths * wetTenths / (10 * firedTenths))};
}

if (typeof document !== 'undefined') {
  const forms = {
    cup: {name: 'Breakfast cup', diameter: 80, height: 90},
    vase: {name: 'Single-stem vase', diameter: 70, height: 160},
    dish: {name: 'Small serving dish', diameter: 220, height: 35}
  };
  let selected = 'cup';
  const form = document.querySelector('#size-form');
  const fields = ['diameter', 'height', 'wet', 'fired'].map(id => document.getElementById(id));
  const error = document.querySelector('#error');
  const status = document.querySelector('#status');
  function changed() {
    error.hidden = true;
    status.textContent = document.querySelector('#card-text').value ? 'Draft changed. Your previous making card is kept; calculate again to replace it.' : 'Your draft stays in this page until reload.';
  }
  function resetDraft() {
    fields[0].value = forms[selected].diameter;
    fields[1].value = forms[selected].height;
    fields[2].value = '100'; fields[3].value = '88';
    changed();
  }
  for (const button of document.querySelectorAll('[data-form]')) {
    button.disabled = false;
    button.addEventListener('click', () => {
      selected = button.dataset.form;
      document.querySelector('#selected-form').textContent = forms[selected].name;
      document.querySelectorAll('[data-form]').forEach(item => item.setAttribute('aria-pressed', String(item === button)));
      fields[0].value = forms[selected].diameter; fields[1].value = forms[selected].height;
      changed();
      form.scrollIntoView({block: 'start', behavior: 'instant'}); fields[0].focus();
    });
  }
  form.addEventListener('input', changed);
  form.addEventListener('submit', event => {
    event.preventDefault();
    try {
      const plan = calculatePlan(...fields.map(input => input.value.trim() === '' ? NaN : Number(input.value)));
      const name = forms[selected].name;
      const diameter = plan.wetDiameter, height = plan.wetHeight;
      const shrinkage = plan.shrinkage < 0.1 ? '<0.1' : plan.shrinkage.toFixed(1);
      document.querySelector('#card-title').textContent = name + ' · making card';
      document.querySelector('#card-intro').textContent = `For a fired body ${plan.diameter} mm across and ${plan.height} mm high.`;
      document.querySelector('#wet-diameter').textContent = `${diameter} mm`;
      document.querySelector('#wet-height').textContent = `${height} mm`;
      document.querySelector('#shrinkage').textContent = `${shrinkage}%`;
      document.querySelector('#measurements').hidden = false;
      document.querySelector('#card-text').value = `Turnpiece Studio — ${name}\nFired target: ${plan.diameter} mm diameter × ${plan.height} mm height\nTest bar: ${plan.wet} mm wet → ${plan.fired} mm fired\nMeasured linear shrinkage: ${shrinkage}%\nWet guide: ${diameter} mm diameter × ${height} mm height (rounded up)\nEstimate only. Test your clay and firing; body dimensions exclude handles.`;
      error.hidden = true; status.textContent = 'Making card ready. It will stay unchanged while you edit the next draft.';
    } catch (problem) {
      error.textContent = problem.message; error.hidden = false;
      status.textContent = 'No new card made. Any previous making card is kept.';
      error.setAttribute('tabindex', '-1'); error.focus();
    }
  });
  document.querySelector('#calculate').disabled = false;
  document.querySelector('#reset').disabled = false;
  document.querySelector('#reset').addEventListener('click', resetDraft);
  document.querySelector('#card-text').value = '';
  resetDraft();
}
