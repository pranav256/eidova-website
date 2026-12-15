const lessons=[
  [['We feed birds, Jo.','Jo is listening. We give the food to birds.'],['We feed birds Jo.','Poor Jo becomes the birds’ lunch.']],
  [["The twins’ cat sleeps.",'Two children share the cat.'],["The twin’s cat sleeps.",'Only one of the twins owns the cat.']],
  [['The bakery opens today.','The speaker knows when it opens.'],['The bakery opens today?','The speaker wants someone to confirm the news.']]
];
const marks=['M90 26C38 25 37 92 87 90Q84 110 61 123L72 134Q132 110 132 64Q126 27 90 26','M103 17Q50 45 67 88Q75 110 97 104C140 95 129 44 94 51Q96 41 117 26Z','M56 34Q80 1 126 18Q164 42 120 75L110 87H86Q82 72 106 52Q116 31 77 53ZM85 98H111V124H85Z'];
const picks=[0,0,0];
const tabs=[...document.querySelectorAll('nav button')];
let lesson=0;
function show(){
  const n=picks[lesson], reading=lessons[lesson][n];
  tabs.forEach((b,i)=>b.setAttribute('aria-pressed',i===lesson));
  document.querySelector('path').setAttribute('d',marks[lesson]);
  document.querySelector('span').textContent=n+1;
  document.querySelector('#line').textContent=reading[0];
  document.querySelector('#meaning').textContent=reading[1];
}
tabs.forEach((b,i)=>b.onclick=()=>{lesson=i;show()});
document.querySelector('#swap').onclick=()=>{picks[lesson]=1-picks[lesson];show()};
show();
