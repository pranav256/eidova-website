const productions = {
  door: {
    subject: 'An empty chair beside a partly open door.',
    opening: 'Last tenant opens at dusk. The hall light still falls across his empty chair.',
    final: 'Last tenant ends at dawn. Cold corridor light picks out the keyhole and the long shadow on the floor.',
  },
  sun: {
    subject: 'A soloist on a stepped platform in front of an enormous sun.',
    opening: 'After solstice begins with a pale disc behind the soloist. Two beams meet below the stairs.',
    final: 'After solstice closes in red. The sun sinks into the chorus as the stage turns the colour of rust.',
  },
  tide: {
    subject: 'Three dancers under four slanting shafts of light and two translucent ribbons.',
    opening: 'Soundings begins underwater. Low green light skims the ankles of three dancers.',
    final: 'Soundings ends with a violet sky. The ribbons become clouds as the dancers leave the shore.',
  },
};
const stage = document.querySelector('figure');
const buttons = document.querySelectorAll('button');
for (const button of buttons) {
  button.addEventListener('click', () => {
    Object.assign(stage.dataset, button.dataset);
    const {play, cue} = stage.dataset;
    const study = productions[play];
    for (const option of buttons) {
      option.setAttribute('aria-pressed', String(option.dataset.play === play || option.dataset.cue === cue));
    }
    document.querySelector('#note').textContent = study[cue];
    document.querySelector('#art-title').textContent = `${study.subject} ${study[cue]}`;
  });
}
