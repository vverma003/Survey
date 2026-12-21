const defaultCriteria = [
  'Personal safety and security',
  'Accessibility for all passengers',
  'Reliability and punctuality',
  'Comfort',
  'Affordability',
  'Cleanliness',
  'Travel time',
  'Service availability and coverage'
];

const bestScale = [
  [1, 'Equal importance'],
  [3, 'Slightly less important'],
  [5, 'Moderately less important'],
  [7, 'Much less important'],
  [9, 'Extremely less important']
];

const worstScale = [
  [1, 'Equal importance'],
  [3, 'Slightly more important'],
  [5, 'Moderately more important'],
  [7, 'Much more important'],
  [9, 'Extremely more important']
];

const form = document.querySelector('#survey-form');
const criteriaContainer = document.querySelector('#criteria');
const bestSelect = document.querySelector('#best');
const worstSelect = document.querySelector('#worst');
const message = document.querySelector('#selection-message');
const submitButton = document.querySelector('#submit-button');
const submissionEndpoint = 'https://script.google.com/macros/s/AKfycbwsGomAcvNfwkMheXmNtNevPyqs8JmRQVCShdJ-epoqW_UraWx2yHoGrnbMmmDhJAzXtA/exec';

function escapeHtml(value) {
  const element = document.createElement('div');
  element.textContent = value;
  return element.innerHTML;
}

function getCriteria() {
  return Array.from(document.querySelectorAll('.criterion-input'))
    .map((input, index) => input.value.trim() || defaultCriteria[index]);
}

defaultCriteria.forEach((criterion, index) => {
  const label = document.createElement('label');
  label.className = 'criterion';
  label.append(document.createTextNode(`${index + 1}`));
  const input = document.createElement('input');
  input.className = 'criterion-input';
  input.type = 'text';
  input.value = criterion;
  input.required = true;
  label.append(input);
  criteriaContainer.append(label);
});

function optionsPlaceholder(text) {
  return `<option value="">${text}</option>`;
}

function refreshCriterionSelects() {
  const criteria = getCriteria();
  const bestValue = bestSelect.value;
  const worstValue = worstSelect.value;
  bestSelect.innerHTML = optionsPlaceholder('Select the most concerned criterion') +
    criteria.map((criterion, index) => `<option value="${index}">${escapeHtml(criterion)}</option>`).join('');
  worstSelect.innerHTML = optionsPlaceholder('Select the least concerned criterion') +
    criteria.map((criterion, index) => `<option value="${index}">${escapeHtml(criterion)}</option>`).join('');
  bestSelect.value = bestValue;
  worstSelect.value = worstValue;
  renderComparisons();
}

function scaleOptions(scale, name) {
  return scale.map(([value, label]) => `
    <label class="scale-option">
      <input type="radio" name="${name}" value="${value}" required>
      <span class="scale-number">${value}</span>
      <span class="scale-label">${label}</span>
    </label>
  `).join('');
}

function renderComparisons() {
  const criteria = getCriteria();
  const bestIndex = bestSelect.value;
  const worstIndex = worstSelect.value;
  const bestBox = document.querySelector('#best-comparisons');
  const worstBox = document.querySelector('#worst-comparisons');

  if (bestIndex === '' || worstIndex === '' || bestIndex === worstIndex) {
    bestBox.innerHTML = '';
    worstBox.innerHTML = '';
    message.textContent = bestIndex === '' || worstIndex === ''
      ? 'Select both a best and a worst criterion to begin the comparisons.'
      : 'The best and worst criteria must be different.';
    submitButton.disabled = true;
    return;
  }

  message.textContent = '';
  submitButton.disabled = false;
  const compared = criteria.map((_, index) => index)
    .filter(index => index !== Number(bestIndex) && index !== Number(worstIndex));
  const bestName = criteria[Number(bestIndex)];
  const worstName = criteria[Number(worstIndex)];

  bestBox.innerHTML = compared.map(index => `
    <fieldset class="comparison">
      <legend>Compared with <strong>${escapeHtml(bestName)}</strong>, how important is <strong>${escapeHtml(criteria[index])}</strong>?</legend>
      <div class="scale-grid">${scaleOptions(bestScale, `best_${index}`)}</div>
    </fieldset>
  `).join('');

  worstBox.innerHTML = compared.map(index => `
    <fieldset class="comparison">
      <legend>Compared with <strong>${escapeHtml(worstName)}</strong>, how important is <strong>${escapeHtml(criteria[index])}</strong>?</legend>
      <div class="scale-grid">${scaleOptions(worstScale, `worst_${index}`)}</div>
    </fieldset>
  `).join('');
}

document.querySelectorAll('.criterion-input').forEach(input => {
  input.addEventListener('input', refreshCriterionSelects);
});
bestSelect.addEventListener('change', renderComparisons);
worstSelect.addEventListener('change', renderComparisons);
refreshCriterionSelects();

form.addEventListener('submit', async event => {
  event.preventDefault();
  if (!form.reportValidity()) return;

  const criteria = getCriteria();
  const bestIndex = Number(bestSelect.value);
  const worstIndex = Number(worstSelect.value);
  const compared = criteria.map((_, index) => index)
    .filter(index => index !== bestIndex && index !== worstIndex);
  const data = new FormData(form);

  const response = {
    method: 'Best-Worst Method',
    criteria,
    bestCriterion: criteria[bestIndex],
    worstCriterion: criteria[worstIndex],
    bestToOthers: Object.fromEntries(compared.map(index => [criteria[index], Number(data.get(`best_${index}`))])),
    othersToWorst: Object.fromEntries(compared.map(index => [criteria[index], Number(data.get(`worst_${index}`))]))
  };

  const result = document.querySelector('#result');
  const responseJson = JSON.stringify(response, null, 2);
  document.querySelector('#response-json').textContent = responseJson;
  result.hidden = false;
  const resultMessage = result.querySelector('p');
  resultMessage.textContent = 'Sending response…';
  result.scrollIntoView({ behavior: 'smooth', block: 'start' });

  const payload = new URLSearchParams({
    bestCriterion: response.bestCriterion,
    worstCriterion: response.worstCriterion,
    responseJson,
    userAgent: navigator.userAgent,
    pageUrl: window.location.href
  });

  submitButton.disabled = true;
  try {
    await fetch(submissionEndpoint, {
      method: 'POST',
      body: payload,
      mode: 'no-cors'
    });
    resultMessage.textContent = 'Submission request sent. Because Google blocks browser confirmation, please verify the response in your Sheet. JSON download remains available below.';
  } catch (error) {
    console.error('Survey submission failed', error);
    resultMessage.textContent = 'The response could not be sent. Please download the JSON and contact the survey administrator.';
  } finally {
    submitButton.disabled = false;
  }

  document.querySelector('#download-button').onclick = () => {
    const blob = new Blob([responseJson], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'bwm-survey-response.json';
    link.click();
    URL.revokeObjectURL(url);
  };
});
