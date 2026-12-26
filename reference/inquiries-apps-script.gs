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
 *
 * Each inquiry is also emailed to the addresses in NOTIFY, sent from the
 * account that owns the deployment, with Reply-To set to the visitor.
 */

var SHEET_NAME = 'Inquiries';
// Everyone here gets an email for each new inquiry (all in the To field).
var NOTIFY = ['edward@tesseract.city', 'timur@tesseract.city'];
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
  notify(data);
  return reply({ ok: true });
}

// Email the team about a new inquiry. A failure here is logged but never
// stops the inquiry being saved or the visitor seeing the thank-you message.
function notify(data) {
  try {
    var t = function (v, max) { return String(v == null ? '' : v).trim().slice(0, max); };
    var name = t(data.name, MAX.name), email = t(data.email, MAX.email);
    var phone = t(data.phone, MAX.phone), note = t(data.note, MAX.note), page = t(data.page, MAX.page);
    var body = [
      'New inquiry from the Tesseract website',
      '',
      'Name:  ' + name,
      'Email: ' + email,
      'Phone: ' + (phone || '(not given)'),
      'Page:  ' + (page || '(unknown)'),
      '',
      'Note:',
      note || '(none)',
      '',
      'All inquiries: ' + SpreadsheetApp.getActiveSpreadsheet().getUrl()
    ].join('\n');
    MailApp.sendEmail({
      to: NOTIFY.join(','),
      replyTo: email,
      name: 'Tesseract website',
      subject: 'New website inquiry: ' + name,
      body: body
    });
  } catch (err) {
    console.error('Inquiry email failed: ' + err);
  }
}

// Run this once from the editor (select it, click Run) to grant the email
// permission and send a test message to everyone in NOTIFY.
function testNotify() {
  notify({ name: 'Test inquiry', email: 'connect@tesseract.city', phone: '', note: 'This is a test of the inquiry email.', page: '/test' });
}

function doGet() {
  return reply({ ok: true, service: 'tesseract inquiries' });
}
