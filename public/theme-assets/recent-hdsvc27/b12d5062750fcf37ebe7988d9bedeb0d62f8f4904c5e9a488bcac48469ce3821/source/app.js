const subjects = [...document.querySelectorAll('#focus button')];
const stops = [...document.querySelectorAll('#stop button')];
let focus = 1, aperture = 1;
function paint(){
  subjects.forEach((button,i)=>{
    const layer = document.getElementById(button.textContent.toLowerCase());
    const blur = Math.abs(i-focus)*[6,2.5,.3][aperture];
    layer.style.filter = `blur(${blur}px)`;
    button.setAttribute('aria-pressed',String(i===focus));
  });
  stops.forEach((button,i)=>button.setAttribute('aria-pressed',String(i===aperture)));
  document.querySelector('#result').textContent = `Focus on ${subjects[focus].textContent.toLowerCase()} at ${stops[aperture].textContent}. ${['The other planes soften strongly.','Other distances soften a little.','All three distances look nearly sharp.'][aperture]} This is an illustrative approximation, not a lens calculation.`;
}
subjects.forEach((button,i)=>button.addEventListener('click',()=>{focus=i;paint()}));
stops.forEach((button,i)=>button.addEventListener('click',()=>{aperture=i;paint()}));
paint();
