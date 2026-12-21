function doPost(e) {
  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = spreadsheet.getSheetByName('Survey Responses')
    || spreadsheet.insertSheet('Survey Responses');
  const response = JSON.parse(e.parameter.responseJson);
  const comparisonCount = Math.max(0, (response.criteria || []).length - 2);

  const headers = [
    'Timestamp',
    'Name',
    'Designation',
    'Affiliation',
    'Role',
    'Experience',
    'Best criterion',
    'Worst criterion'
  ];

  for (let index = 1; index <= comparisonCount; index++) {
    headers.push(`Best comparison criterion ${index}`);
  }

  for (let index = 1; index <= comparisonCount; index++) {
    headers.push(`Worst comparison criterion ${index}`);
  }

  headers.push('User agent', 'Page URL');

  ensureHeaders(sheet, headers);
  const allHeaders = sheet
    .getRange(1, 1, 1, sheet.getLastColumn())
    .getValues()[0]
    .map(value => String(value));

  const bestEntries = Object.entries(response.bestToOthers || {});
  const worstEntries = Object.entries(response.othersToWorst || {});

  const row = allHeaders.map(header => {
    if (header === 'Timestamp') return new Date();
    if (header === 'Name') return response.respondentName || '';
    if (header === 'Designation') return response.designation || '';
    if (header === 'Affiliation') return response.affiliation || '';
    if (header === 'Role') return response.role || '';
    if (header === 'Experience') return response.experience || '';
    if (header === 'Best criterion') return response.bestCriterion || '';
    if (header === 'Worst criterion') return response.worstCriterion || '';

    const bestCriterionMatch = /^Best comparison criterion (\d+)$/.exec(header);
    if (bestCriterionMatch) {
      return bestEntries[Number(bestCriterionMatch[1]) - 1]?.[0] || '';
    }

    const worstCriterionMatch = /^Worst comparison criterion (\d+)$/.exec(header);
    if (worstCriterionMatch) {
      return worstEntries[Number(worstCriterionMatch[1]) - 1]?.[0] || '';
    }

    if (header === 'User agent') return e.parameter.userAgent || '';
    if (header === 'Page URL') return e.parameter.pageUrl || '';
    return '';
  });

  sheet.appendRow(row);
  return ContentService.createTextOutput('OK');
}

function ensureHeaders(sheet, headers) {
  const lastColumn = Math.max(sheet.getLastColumn(), 1);
  const existing = sheet
    .getRange(1, 1, 1, lastColumn)
    .getValues()[0]
    .map(value => String(value).trim());

  if (existing.length === 1 && existing[0] === '') {
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    return;
  }

  const combined = existing.filter(Boolean);
  headers.forEach(header => {
    if (!combined.includes(header)) combined.push(header);
  });
  sheet.getRange(1, 1, 1, combined.length).setValues([combined]);
}
