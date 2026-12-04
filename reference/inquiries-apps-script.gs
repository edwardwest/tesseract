/**
 * Tesseract website inquiries -> Google Sheet.
 *
 * This is the Apps Script bound to the "Tesseract Website Inquiries" sheet.
 * It is kept here for reference only; the live copy is in the sheet under
 * Extensions > Apps Script. inquire.js on the website posts to its web-app URL.
 *
 * Deploy: Deploy > New deployment > Web app
 *   Execute as: Me        Who has access: Anyone
 * After editing the code, use Deploy > Manage deployments > Edit > New version
 * so the same URL keeps working.
 */

var SHEET_NAME = 'Inquiries';
var MAX = { name: 200, email: 200, phone: 60, note: 4000, page: 200 };

function clean(value, max) {
  var s = String(value == null ? '' : value).replace(/\s+$/, '').slice(0, max);
  // A leading = + - or @ would be read as a formula; store it as plain text.
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

function reply(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  var data;
  try {
    data = JSON.parse(e.postData.contents);
  } catch (err) {
    return reply({ ok: false, error: 'bad request' });
  }
  var name = clean(data.name, MAX.name);
  var email = clean(data.email, MAX.email);
  if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(data.email || ''))) {
    return reply({ ok: false, error: 'name and a valid email are required' });
  }

  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
    sheet.appendRow([
      new Date(),
      name,
      email,
      clean(data.phone, MAX.phone),
      clean(data.note, MAX.note),
      clean(data.page, MAX.page)
    ]);
    sheet.getRange(sheet.getLastRow(), 1).setNumberFormat('yyyy-mm-dd hh:mm');
  } finally {
    lock.releaseLock();
  }
  return reply({ ok: true });
}

function doGet() {
  return reply({ ok: true, service: 'tesseract inquiries' });
}
