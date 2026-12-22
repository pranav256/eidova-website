const form = document.querySelector('#match-form');
const feedback = document.querySelector('#feedback');
const record = document.querySelector('#record');
const emptyRecord = record.textContent;
const initialFeedback = feedback.textContent;

form.addEventListener('submit', event => {
  event.preventDefault();
  const context = form.elements.context.value;
  const evidence = form.elements.evidence.value;
  record.textContent = emptyRecord;
  if (context !== 'rubble') {
    feedback.textContent = 'Check the context: the loose note describes building debris. Compare the material in the context records, then change your choice.';
    return;
  }
  if (evidence !== 'mortar') {
    feedback.textContent = evidence === 'depth'
      ? 'Rubble is the right context, but depth alone does not connect this note to it. Choose the observation about the material beside the tile.'
      : 'Rubble is the right context, but the roots and bottle belong to Garden soil. Choose an observation from the Rubble record.';
    return;
  }
  record.textContent = 'Mill Lane · Trench 04 / Rubble. The loose roof-tile note matches this context because brick and mortar fragments accompanied the tile. This identifies its recorded context; it does not date when the tile was made.';
  feedback.textContent = 'Match recorded below: Rubble, supported by the brick and mortar observation. You can change either choice and record again, or reset the case.';
});

form.addEventListener('change', () => {
  record.textContent = emptyRecord;
  feedback.textContent = 'Choices changed. Record this match to check the context and supporting observation.';
});

form.addEventListener('reset', () => {
  record.textContent = emptyRecord;
  feedback.textContent = initialFeedback;
  form.querySelector('input').focus();
});
