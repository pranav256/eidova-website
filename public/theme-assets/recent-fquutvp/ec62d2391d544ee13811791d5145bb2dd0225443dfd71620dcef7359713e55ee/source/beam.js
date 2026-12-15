const time=document.querySelector('input'),distance=document.querySelector('select'),send=document.querySelector('#send');
let phase=0;
function update(){
  document.querySelector('#out').classList.toggle('lit',phase>0);
  document.querySelector('#back').classList.toggle('lit',phase===2);
  send.textContent=['Send signal','Return signal','Repeat trip'][phase];
  send.disabled=!time.validity.valid;
  const display=document.querySelector('output');
  if(send.disabled){display.value='Enter a departure time.';return}
  const [hours,minutes]=time.value.split(':').map(Number);
  const total=hours*60+minutes+phase*Number(distance.value);
  const pad=n=>String(n).padStart(2,'0');
  display.value=['On Earth','At the probe','Back on Earth'][phase]+' · '+pad(Math.floor(total/60)%24)+':'+pad(total%60)+' UTC'+(total>=1440?' next day':'');
}
function reset(){phase=0;update()}
send.onclick=()=>{phase=(phase+1)%3;update()};
time.oninput=distance.onchange=document.querySelector('#reset').onclick=reset;
update();
