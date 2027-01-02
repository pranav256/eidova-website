const recipes = [
  ['Hollow tubes with ridged sides', 'Tomato and fennel', 'The ridges hold thick tomato sauce. Small pieces of fennel slip inside the tubes.', 'Soften half a finely diced fennel bulb in a spoonful of olive oil. Add 200 g of crushed tomatoes and simmer until the sauce coats a spoon. Finish with torn fennel fronds.'],
  ['Small cups with a shallow hollow', 'Peas and mint', 'The shallow cups carry whole peas. A few crushed peas help the rest of the sauce cling.', 'Cook 150 g of peas until tender. Mash half with a spoonful of olive oil and a little pasta water. Fold in the whole peas, a squeeze of lemon and six torn mint leaves.'],
  ['Flat wings with a pinched centre', 'Brown butter and sage', 'A thin film of butter coats the wings. Toasted milk solids settle in the tight folds.', 'Melt 40 g of butter over a gentle heat. Add six dry sage leaves. When the milk solids turn hazelnut brown, take the pan off the heat and toss with the drained pasta.']
];
const keys = document.querySelectorAll('button');
function choose(index) {
  keys.forEach((key, i) => {
    key.setAttribute('aria-pressed', i === index);
    document.querySelector('#shape' + i).classList.toggle('away', i !== index);
  });
  ['caption', 'sauce', 'why', 'recipe'].forEach((id, i) => {
    document.getElementById(id).textContent = recipes[index][i];
  });
}
keys.forEach((key, i) => key.addEventListener('click', () => choose(i)));
choose(0);
