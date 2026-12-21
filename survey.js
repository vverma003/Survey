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

const defaultCriterionDescriptions = [
  'Protection from harassment, violence, and unsafe situations while travelling.',
  'Ease of use and access for passengers with different needs and abilities.',
  'Consistent service timing and arrival as scheduled.',
  'A pleasant, manageable, and suitable travel environment.',
  'Reasonable travel cost for passengers.',
  'Clean vehicles and stations.',
  'The overall duration of a journey.',
  'Availability of routes and service across destinations and times.'
];

const bestScale = [
  [1, 'Equal importance'],
  [3, 'Moderate importance'],
  [5, 'Strong importance'],
  [7, 'Very strong importance'],
  [9, 'Extreme importance']
];

const worstScale = [
  [1, 'Equal importance'],
  [3, 'Moderate importance'],
  [5, 'Strong importance'],
  [7, 'Very strong importance'],
  [9, 'Extreme importance']
];

const submissionEndpoint = 'https://script.google.com/macros/s/AKfycbzVRiPghGjIUjCdOd9YaoFxXkqvrcGlgeUjZh5Z-IShbuA0C511HdZbv9BZyCLWzOck0g/exec';

function escapeHtml(value) {
  const element = document.createElement('div');
  element.textContent = value;
  return element.innerHTML;
}

function bytesToBase64Url(bytes) {
  let binary = '';
  bytes.forEach(byte => { binary += String.fromCharCode(byte); });
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function base64UrlToBytes(value) {
  const base64 = value.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(value.length / 4) * 4, '=');
  const binary = atob(base64);
  return Uint8Array.from(binary, character => character.charCodeAt(0));
}

function encodeCriteria(criteria) {
  const compactCriteria = criteria.map((criterion, index) =>
    criterion.description === (defaultCriterionDescriptions[index] || '')
      ? criterion.name
      : [criterion.name, criterion.description]
  );
  const bytes = new TextEncoder().encode(JSON.stringify(compactCriteria));
  return bytesToBase64Url(bytes);
}

function decodeCriteria(encoded) {
  if (!encoded) return null;
  try {
    const criteria = JSON.parse(new TextDecoder().decode(base64UrlToBytes(encoded)));
    if (!Array.isArray(criteria) || criteria.length < 3 || criteria.length > 20) return null;

    const normalized = criteria.map((criterion, index) => {
      if (typeof criterion === 'string') {
        return { name: criterion.trim(), description: defaultCriterionDescriptions[index] || '' };
      }
      if (Array.isArray(criterion) && typeof criterion[0] === 'string') {
        return {
          name: criterion[0].trim(),
          description: typeof criterion[1] === 'string' ? criterion[1].trim() : (defaultCriterionDescriptions[index] || '')
        };
      }
      if (criterion && typeof criterion.name === 'string') {
        return {
          name: criterion.name.trim(),
          description: typeof criterion.description === 'string' ? criterion.description.trim() : ''
        };
      }
      return null;
    });

    return normalized.every(criterion => criterion && criterion.name)
      ? normalized
      : null;
  } catch (error) {
    return null;
  }
}

function isDefaultCriteria(criteria) {
  return criteria.length === defaultCriteria.length
    && criteria.every((criterion, index) =>
      criterion.name === defaultCriteria[index]
      && criterion.description === (defaultCriterionDescriptions[index] || '')
    );
}

function initOwnerPage() {
  const ownerForm = document.querySelector('#owner-form');
  if (!ownerForm) return;

  const container = document.querySelector('#owner-criteria');
  const countInput = document.querySelector('#criteria-count');

  function renderOwnerCriteria(count) {
    const existing = Array.from(container.querySelectorAll('.owner-criterion-item')).map(item => ({
      name: item.querySelector('.owner-criterion').value,
      description: item.querySelector('.owner-criterion-description').value
    }));
    container.innerHTML = '';

    for (let index = 0; index < count; index++) {
      const item = document.createElement('div');
      item.className = 'criterion owner-criterion-item';
      const number = document.createElement('span');
      number.textContent = `${index + 1}.`;
      const input = document.createElement('input');
      input.className = 'owner-criterion';
      input.type = 'text';
      input.value = existing[index]?.name || defaultCriteria[index] || `Criterion ${index + 1}`;
      input.required = true;
      const description = document.createElement('input');
      description.className = 'owner-criterion-description';
      description.type = 'text';
      description.value = existing[index]?.description || defaultCriterionDescriptions[index] || '';
      description.required = true;
      description.setAttribute('aria-label', `Explanation for criterion ${index + 1}`);
      item.append(number, input);
      const descriptionLabel = document.createElement('label');
      descriptionLabel.className = 'owner-description-field';
      descriptionLabel.textContent = 'One-line explanation';
      descriptionLabel.append(description);
      item.append(descriptionLabel);
      container.append(item);
    }
  }

  countInput.addEventListener('input', () => {
    const count = Number(countInput.value);
    if (Number.isInteger(count) && count >= 3 && count <= 20) {
      renderOwnerCriteria(count);
    }
  });
  renderOwnerCriteria(Number(countInput.value));

  ownerForm.addEventListener('submit', event => {
    event.preventDefault();
    if (!ownerForm.reportValidity()) return;

    const criteria = Array.from(document.querySelectorAll('.owner-criterion-item'))
      .map(item => ({
        name: item.querySelector('.owner-criterion').value.trim(),
        description: item.querySelector('.owner-criterion-description').value.trim()
      }));
    const respondentUrl = new URL('respondent.html', window.location.href);
    if (!isDefaultCriteria(criteria)) {
      respondentUrl.searchParams.set('c', encodeCriteria(criteria));
    }

    const result = document.querySelector('#owner-result');
    const linkInput = document.querySelector('#respondent-link');
    const openLink = document.querySelector('#open-link');
    linkInput.value = respondentUrl.href;
    openLink.href = respondentUrl.href;
    result.hidden = false;
    result.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  document.querySelector('#copy-link').addEventListener('click', async () => {
    const linkInput = document.querySelector('#respondent-link');
    const message = document.querySelector('#owner-message');
    try {
      await navigator.clipboard.writeText(linkInput.value);
      message.textContent = 'Respondent link copied.';
    } catch (error) {
      linkInput.select();
      message.textContent = 'Select and copy the respondent link.';
    }
  });
}

function optionsPlaceholder(text) {
  return `<option value="">${text}</option>`;
}

function scaleSelectOptions(scale) {
  return scale.map(option => {
    const value = option && option[0];
    const label = option && option[1] ? option[1] : '';
    if (value === undefined) return '';
    return `<option value="${escapeHtml(String(value))}">${escapeHtml(label)}</option>`;
  }).join('');
}

function toRoman(number) {
  const numerals = [
    [1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'],
    [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'],
    [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']
  ];
  let remaining = number;
  return numerals.reduce((result, [value, numeral]) => {
    while (remaining >= value) {
      result += numeral;
      remaining -= value;
    }
    return result;
  }, '').toLowerCase();
}

function initRespondentPage() {
  const form = document.querySelector('#survey-form');
  if (!form) return;

  const params = new URLSearchParams(window.location.search);
  const encodedCriteria = params.get('c');
  const criterionConfig = encodedCriteria
    ? decodeCriteria(encodedCriteria)
    : defaultCriteria.map((name, index) => ({
        name,
        description: defaultCriterionDescriptions[index] || ''
      }));
  if (!criterionConfig) {
    form.innerHTML = '<section class="card"><h2>Invalid survey link</h2><p>This respondent link does not contain a valid set of criteria. Please ask the survey owner for a new link.</p></section>';
    return;
  }
  if (encodedCriteria && isDefaultCriteria(criterionConfig)) {
    const shortUrl = new URL(window.location.href);
    shortUrl.searchParams.delete('c');
    window.history.replaceState({}, '', shortUrl.toString());
  }
  const criteria = criterionConfig.map(criterion => criterion.name);

  const criteriaContainer = document.querySelector('#criteria');
  criterionConfig.forEach((criterion, index) => {
    const item = document.createElement('div');
    item.className = 'criterion-readonly';
    const number = document.createElement('span');
    number.textContent = `${index + 1}.`;
    const name = document.createElement('span');
    name.textContent = criterion.name;
    const description = document.createElement('span');
    description.className = 'criterion-description';
    description.textContent = criterion.description;
    item.append(number, name, description);
    criteriaContainer.append(item);
  });

  const bestSelect = document.querySelector('#best');
  const worstSelect = document.querySelector('#worst');
  const message = document.querySelector('#selection-message');
  const submitButton = document.querySelector('#submit-button');
  const otherRoleField = document.querySelector('#other-role-field');
  const otherRoleInput = document.querySelector('#other-role');

  form.querySelectorAll('input[name="respondentRole"]').forEach(input => {
    input.addEventListener('change', () => {
      const isOther = form.querySelector('input[name="respondentRole"]:checked')?.value === 'Other';
      otherRoleField.hidden = !isOther;
      otherRoleInput.required = isOther;
      if (!isOther) otherRoleInput.value = '';
    });
  });

  function refreshSelections() {
    const bestValue = bestSelect.value;
    const worstValue = worstSelect.value;
    bestSelect.innerHTML = optionsPlaceholder('Select') +
      criteria.map((criterion, index) => `<option value="${index}">${escapeHtml(criterion)}</option>`).join('');
    worstSelect.innerHTML = optionsPlaceholder('Select') +
      criteria.map((criterion, index) => `<option value="${index}">${escapeHtml(criterion)}</option>`).join('');
    bestSelect.value = bestValue;
    worstSelect.value = worstValue;
  }

  function renderComparisons() {
    const bestIndex = bestSelect.value;
    const worstIndex = worstSelect.value;
    const bestBox = document.querySelector('#best-comparisons');
    const worstBox = document.querySelector('#worst-comparisons');
    const bestSection = document.querySelector('#best-comparisons-section');
    const worstSection = document.querySelector('#worst-comparisons-section');

    if (bestIndex === '' || worstIndex === '' || bestIndex === worstIndex) {
      bestBox.innerHTML = '';
      worstBox.innerHTML = '';
      bestSection.hidden = true;
      worstSection.hidden = true;
      message.textContent = bestIndex === '' || worstIndex === ''
        ? 'Select both a best and a worst criterion to begin the comparisons.'
        : 'The best and worst criteria must be different.';
      submitButton.disabled = true;
      return;
    }

    bestSection.hidden = false;
    worstSection.hidden = false;
    message.textContent = '';
    submitButton.disabled = false;
    const compared = criteria.map((_, index) => index)
      .filter(index => index !== Number(bestIndex) && index !== Number(worstIndex));
    const bestName = criteria[Number(bestIndex)];
    const worstName = criteria[Number(worstIndex)];

    bestBox.innerHTML = compared.map((index, position) => `
      <div class="comparison">
        <p><span class="comparison-number">${toRoman(position + 1)}.</span><span class="comparison-text">The <strong>${escapeHtml(bestName)}</strong> has <select class="comparison-scale-select" name="best_${index}" aria-label="Importance of ${escapeHtml(bestName)} compared with ${escapeHtml(criteria[index])}" required><option value="">____</option>${scaleSelectOptions(bestScale)}</select> as compared to <strong>${escapeHtml(criteria[index])}</strong>? <span class="comparison-required" aria-label="Required comparison response">*</span></span></p>
      </div>
    `).join('');

    worstBox.innerHTML = compared.map((index, position) => `
      <div class="comparison">
        <p><span class="comparison-number">${toRoman(position + 1)}.</span><span class="comparison-text">The <strong>${escapeHtml(criteria[index])}</strong> has <select class="comparison-scale-select" name="worst_${index}" aria-label="Importance of ${escapeHtml(criteria[index])} compared with ${escapeHtml(worstName)}" required><option value="">____</option>${scaleSelectOptions(worstScale)}</select> as compared to <strong>${escapeHtml(worstName)}</strong>? <span class="comparison-required" aria-label="Required comparison response">*</span></span></p>
      </div>
    `).join('');
  }

  bestSelect.addEventListener('change', renderComparisons);
  worstSelect.addEventListener('change', renderComparisons);
  refreshSelections();
  renderComparisons();

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (!form.reportValidity()) return;

    const bestIndex = Number(bestSelect.value);
    const worstIndex = Number(worstSelect.value);
    const compared = criteria.map((_, index) => index)
      .filter(index => index !== bestIndex && index !== worstIndex);
    const data = new FormData(form);
    const selectedRole = data.get('respondentRole');
    const response = {
      method: 'Best-Worst Method',
      criteria,
      criterionDescriptions: Object.fromEntries(criterionConfig.map(criterion => [criterion.name, criterion.description])),
      respondentName: data.get('respondentName') || '',
      designation: data.get('designation') || '',
      affiliation: data.get('affiliation') || '',
      role: selectedRole === 'Other'
        ? `Other: ${data.get('otherRole')}`
        : selectedRole,
      experience: data.get('experience'),
      bestCriterion: criteria[bestIndex],
      worstCriterion: criteria[worstIndex],
      bestToOthers: Object.fromEntries(compared.map(index => [criteria[index], Number(data.get(`best_${index}`))])),
      othersToWorst: Object.fromEntries(compared.map(index => [criteria[index], Number(data.get(`worst_${index}`))]))
    };

    const result = document.querySelector('#result');
    const resultMessage = result.querySelector('p');
    result.hidden = false;
    resultMessage.textContent = 'Sending response…';
    result.scrollIntoView({ behavior: 'smooth', block: 'start' });

    const payload = new URLSearchParams({
      bestCriterion: response.bestCriterion,
      worstCriterion: response.worstCriterion,
      responseJson: JSON.stringify(response),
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
      resultMessage.textContent = 'Thank you! Your response has been submitted.';
    } catch (error) {
      console.error('Survey submission failed', error);
      resultMessage.textContent = 'The response could not be sent. Please try again or contact the survey administrator.';
    } finally {
      submitButton.disabled = false;
    }
  });
}

initOwnerPage();
initRespondentPage();
