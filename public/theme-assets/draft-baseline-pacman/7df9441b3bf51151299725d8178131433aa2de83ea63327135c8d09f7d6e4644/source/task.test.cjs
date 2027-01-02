const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const vm = require('node:vm');
const sandbox = { module: { exports: {} } };
vm.runInNewContext(readFileSync(`${__dirname}/script.js`, 'utf8'), sandbox);
const { rules, cases, assess } = sandbox.module.exports;

test('truth tables distinguish both, at least one, and exactly one', () => {
  const inputs = [[0,0],[0,1],[1,0],[1,1]];
  for (const [name, expected] of Object.entries({ both:[0,0,0,1], either:[0,1,1,1], different:[0,1,1,0] })) {
    assert.deepEqual(inputs.map(pair => rules[name](...pair)), expected);
  }
});
test('every case has exactly one supported rule and a genuinely unseen probe', () => {
  for (const [i, item] of cases.entries()) {
    const fits = Object.keys(rules).filter(rule => item.observations.every(pair => rules[rule](...pair) === rules[item.rule](...pair)));
    assert.deepEqual(fits, [item.rule]);
    assert.ok(!item.observations.some(pair => pair.join() === item.probe.join()));
    for (const rule of Object.keys(rules)) for (const prediction of ['0','1']) {
      assert.equal(assess(i, rule, prediction).ok, rule === item.rule && Number(prediction) === rules[item.rule](...item.probe));
    }
  }
});
test('invalid input fails closed; feedback separates explanation and prediction errors', () => {
  for (const args of [[-1,'both','0'],[3,'both','0'],[0,'toString','0'],[0,'both',''],[0,'both','2']]) assert.equal(assess(...args).ok,false);
  assert.match(assess(0,'either','1').message,/recorded probe/);
  assert.match(assess(0,'both','0').message,/rule fits/);
  assert.match(assess(0,'both','1').message,/Diagnosis recorded/);
});

test('case navigation preserves drafts; edits and reset invalidate only the active diagnosis', () => {
  const handlers = {};
  const field = value => ({value});
  const controls = ['both','either','different'].map(value => ({name:'rule',value})).concat(['0','1'].map(value => ({name:'prediction',value})));
  const form = { elements:{rule:field('both'),prediction:field('1')}, reset:()=>handlers.reset?.(), querySelectorAll:() => controls, addEventListener:(name,fn) => {handlers[name]=fn;} };
  const elements = {diagnosis:form};
  const make = () => ({textContent:'',children:[],append(child){this.children.push(child);},replaceChildren(){this.children=[];},addEventListener(name,fn){this[name]=fn;}});
  for (const id of ['case','progress','observations','probe','feedback']) elements[id]=make();
  const context = { document:{getElementById:id => elements[id],createElement:make} };
  vm.runInNewContext(readFileSync(`${__dirname}/script.js`,'utf8'),context);
  const submit = () => handlers.submit({preventDefault(){}});
  const changeCase = value => elements.case.change({target:{value}});
  submit(); assert.equal(elements.progress.textContent,'1 of 3 cases recorded');
  changeCase('1'); assert.match(elements.feedback.textContent,/Choose a rule/);
  form.elements.rule.value='either';form.elements.prediction.value='0';submit();
  assert.equal(elements.progress.textContent,'2 of 3 cases recorded');
  changeCase('0');assert.match(elements.feedback.textContent,/Diagnosis recorded/);
  assert.equal(controls.find(x=>x.value==='both').checked,true);
  form.elements.prediction.value='0';handlers.change();
  assert.equal(elements.progress.textContent,'1 of 3 cases recorded');
  handlers.reset();assert.match(elements.feedback.textContent,/reset/);
  changeCase('1');assert.match(elements.feedback.textContent,/Diagnosis recorded/);
  assert.equal(elements.observations.children.length,3);
});
