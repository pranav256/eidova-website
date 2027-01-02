const street = document.querySelector('#street');
const blocks = document.querySelector('#blocks');
const horizontal = document.querySelector('#x');
const vertical = document.querySelector('#y');
const guides = document.querySelector('#guides');
const toggle = document.querySelector('#hide');
function draw() {
  const x = horizontal.valueAsNumber * 8;
  const y = vertical.valueAsNumber * 4.4;
  const point = (u,v,depth) => [x + (u - x) * depth, y + (v - y) * depth];
  function shape(fill,...coords) {
    const polygon = document.createElementNS(street.namespaceURI,'polygon');
    polygon.setAttribute('points',coords.map(pair => pair.join(',')).join(' '));
    polygon.setAttribute('fill',fill);
    blocks.append(polygon);
  }
  blocks.replaceChildren();
  shape('#303642',[0,y],[800,y],[800,440],[0,440]);
  for (const side of [0,800]) {
    const inner = side === 0 ? 116 : 684;
    const curb = side === 0 ? 193 : 607;
    shape('#69717a',[x,y],[side,440],[curb,440]);
    shape('#d1cabd',[x,y],[curb-4,440],[curb+4,440]);
    for (let j = 12; j >= 0; j--) {
      const near = .78 ** j;
      const far = near * .78;
      const edge = (v,d) => point(inner,v,d);
      shape(j % 2 ? '#252a32' : '#1b1f27',edge(8,near),edge(8,far),edge(440,far),edge(440,near));
      shape('#171c23',[side,edge(8,near)[1]],edge(8,near),edge(440,near),[side,edge(440,near)[1]]);
      for (let floor = 0; floor < 4; floor++) {
        const top = 57 + floor * 92;
        shape((j + floor + side / 800) % 3 === 1 ? '#f1b37a' : '#4a5059',edge(top,near*.96),edge(top,near*.82),edge(top+47,near*.82),edge(top+47,near*.96));
      }
      shape('#96979e',edge(8,near),edge(8,far),edge(14,far),edge(14,near));
      if (side === 0) shape('#efe0c3',point(395,440,near),point(405,440,near),point(405,440,near*.86),point(395,440,near*.86));
    }
  }
  document.querySelector('#lines').setAttribute('d','M0 ' + y + 'H800M116 8L' + x + ' ' + y + 'L684 8M193 440L' + x + ' ' + y + 'L607 440');
  document.querySelector('#point').setAttribute('cx',x);
  document.querySelector('#point').setAttribute('cy',y);
  document.querySelector('#xval').value = horizontal.value + '%';
  document.querySelector('#yval').value = vertical.value + '%';
  street.setAttribute('aria-label','Street converging at ' + horizontal.value + '% across and ' + vertical.value + '% down.');
}
street.onclick = event => {
  const point = new DOMPoint(event.clientX,event.clientY).matrixTransform(street.getScreenCTM().inverse());
  horizontal.value = Math.round(point.x / 8);
  vertical.value = Math.round(point.y / 4.4);
  draw();
};
horizontal.oninput = vertical.oninput = draw;
toggle.onclick = () => {
  const hidden = guides.style.display !== 'none';
  guides.style.display = hidden ? 'none' : '';
  toggle.textContent = hidden ? 'Show guides' : 'Hide guides';
};
document.querySelector('#reset').onclick = () => {
  horizontal.value = vertical.value = '50';
  draw();
};
draw();
