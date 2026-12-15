/**
 * Malgu registrations → Google Sheet
 * Paste this into Extensions → Apps Script on the registrations sheet, then deploy it
 * as a web app (see SETUP.md). The website posts each registration here.
 *
 * Answers are matched to columns by their heading, so the columns can be moved around.
 * A heading from COLUMNS that's missing from the sheet is added at the end automatically.
 */
const SHEET_NAME = 'Registrations';
const COLUMNS = [
  'Name', 'Phone', 'Email', 'I am a', 'How often', 'Spaces needed', 'Must-haves',
  'Biggest challenge', 'Package', 'Budget per day', 'When to start', 'Malgu updates', 'Source',
];

function doPost(e) {
  const p = (e && e.parameter) || {};
  // Spam trap: the hidden "website" field is only ever filled in by bots
  if (p.website) return ContentService.createTextOutput('ok');

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = ss.getSheetByName(SHEET_NAME) || ss.insertSheet(SHEET_NAME);
    if (sheet.getLastRow() === 0) {
      sheet.appendRow(['Date'].concat(COLUMNS));
      sheet.setFrozenRows(1);
      sheet.getRange(1, 1, 1, COLUMNS.length + 1).setFontWeight('bold');
    }

    let headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0].map(String);
    const missing = COLUMNS.filter((c) => headers.indexOf(c) === -1);
    if (missing.length) {
      sheet.getRange(1, headers.length + 1, 1, missing.length).setValues([missing]).setFontWeight('bold');
      headers = headers.concat(missing);
    }

    // Leading ' keeps values like phone numbers or "=..." as plain text
    const clean = (v) => (v ? "'" + String(v).slice(0, 500) : '');
    sheet.appendRow(headers.map((h) => (h === 'Date' ? new Date() : COLUMNS.indexOf(h) > -1 ? clean(p[h]) : '')));
    return ContentService.createTextOutput('ok');
  } finally {
    lock.releaseLock();
  }
}
