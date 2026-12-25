// Aiya's Spring Garden: keeps the flowers in this Google Sheet.
// One row = one flower. Change "show" to "hide" in the status column to remove a flower from the website.
const TAB = 'flowers', HEAD = ['id', 'name', 'x', 'y', 'at', 'status'];
const MAX_FLOWERS = 1500;   // the website shows the newest ones up to this number
const MAX_PER_MINUTE = 30;  // for all visitors together, against spam

// Run this once.
function setup() {
  const book = SpreadsheetApp.getActiveSpreadsheet();
  const s = book.getSheetByName(TAB) || book.insertSheet(TAB);
  if (s.getLastRow() === 0) s.appendRow(HEAD);
  s.setFrozenRows(1);
  s.getRange('A:B').setNumberFormat('@');
  s.getRange('E:E').setNumberFormat('@');
  s.getRange('F2:F').setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(['show', 'hide']).build());
}

function doGet() {
  try {
    const s = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(TAB), n = s.getLastRow() - 1;
    const rows = n > 0 ? s.getRange(2, 1, n, HEAD.length).getValues() : [];
    const flowers = rows.filter(r => r[0] && r[1] && r[5] === 'show').slice(-MAX_FLOWERS).map(r => {
      const f = { id: String(r[0]), name: String(r[1]), at: String(r[4]) };
      if (r[2] !== '' && r[3] !== '') { f.x = Number(r[2]); f.y = Number(r[3]); }
      return f;
    });
    return json({ ok: true, flowers });
  } catch (e) { return json({ ok: false, error: 'read' }); }
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    const d = JSON.parse(e.postData.contents);
    const id = String(d.id || ''), name = String(d.name || '').trim();
    if (!/^[\w-]{8,40}$/.test(id)) return json({ ok: false, error: 'id' });
    // a name: has a letter, no phone numbers, emails, links or Sheet formulas
    if (name.length > 200 || !/\p{L}/u.test(name) || /^[=+\-@]|[@<>\/\\]|\d{4}|www\./i.test(name)) return json({ ok: false, error: 'name' });
    const place = v => typeof v === 'number' && isFinite(v) && Math.abs(v) < 100000 ? Math.round(v) : '';
    lock.waitLock(15000);
    const cache = CacheService.getScriptCache(), key = 'm' + Math.floor(Date.now() / 60000), count = Number(cache.get(key) || 0);
    if (count >= MAX_PER_MINUTE) return json({ ok: false, error: 'busy' });
    cache.put(key, String(count + 1), 120);
    const s = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(TAB);
    if (s.getLastRow() > 1 && s.getRange(2, 1, s.getLastRow() - 1, 1).createTextFinder(id).matchEntireCell(true).findNext()) return json({ ok: true });
    const row = s.getLastRow() + 1;
    s.getRange(row, 1, 1, 2).setNumberFormat('@');
    s.getRange(row, 5).setNumberFormat('@');
    s.getRange(row, 1, 1, HEAD.length).setValues([[id, name, place(d.x), place(d.y), new Date().toISOString(), 'show']]);
    SpreadsheetApp.flush();
    return json({ ok: true });
  } catch (err) { return json({ ok: false, error: 'save' }); }
  finally { lock.releaseLock(); }
}

function json(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
