/**
 * Job tracker — Google Sheet backend.
 * Paste this whole file into Extensions → Apps Script of a new Google Sheet,
 * change the PIN below, then Deploy → New deployment → Web app
 * (Execute as: Me, Who has access: Anyone).
 */

const PIN = 'CHANGE-ME';          // <-- choose your own PIN (anyone using the site must type it)

const SHEET = 'Companies';
const HEAD = ['ID', 'Organisation', 'Role', 'HR name', 'HR phone / email', 'How it came', 'Date of call',
  'Status', 'Interview fixed', 'Interview date', 'Interview time', 'Interview level', 'Interview mode',
  'Interview link / venue', 'Next follow-up', 'Last comment', 'History', 'Updated at'];
const KEYS = ['id', 'org', 'role', 'hr', 'hrContact', 'source', 'callDate', 'status', 'fixed', 'ivDate', 'ivTime',
  'ivLevel', 'ivMode', 'ivWhere', 'follow', 'lastComment', 'history', 'updatedAt'];
const DATE_COLS = ['callDate', 'ivDate', 'follow'];
const TEXT_COLS = ['ivTime', 'updatedAt', 'id'];

function doGet() {
  return out_({ ok: true, hello: 'Job tracker API is running' });
}

function doPost(e) {
  let req;
  try { req = JSON.parse(e.postData.contents); } catch (x) { return out_({ ok: false, error: 'bad_request' }); }
  if (PIN === 'CHANGE-ME') return out_({ ok: false, error: 'pin_not_set' });
  if (String(req.pin || '') !== String(PIN)) return out_({ ok: false, error: 'wrong_pin' });

  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sh = sheet_();
    if (req.action === 'list') return out_({ ok: true, jobs: list_(sh) });
    if (req.action === 'save') {
      const jobs = req.jobs || (req.job ? [req.job] : []);
      jobs.forEach(j => upsert_(sh, j));
      return out_({ ok: true, saved: jobs.length });
    }
    if (req.action === 'delete') {
      const r = findRow_(sh, req.id);
      if (r) sh.deleteRow(r);
      return out_({ ok: true });
    }
    return out_({ ok: false, error: 'unknown_action' });
  } catch (err) {
    return out_({ ok: false, error: 'server_error', detail: String(err) });
  } finally {
    lock.releaseLock();
  }
}

function out_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

function sheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(SHEET);
  if (!sh) sh = ss.insertSheet(SHEET);
  if (sh.getLastRow() === 0) {
    sh.appendRow(HEAD);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, HEAD.length).setFontWeight('bold').setBackground('#e8eaff');
    const rows = sh.getMaxRows() - 1;
    DATE_COLS.forEach(k => sh.getRange(2, KEYS.indexOf(k) + 1, rows, 1).setNumberFormat('yyyy-mm-dd'));
    TEXT_COLS.forEach(k => sh.getRange(2, KEYS.indexOf(k) + 1, rows, 1).setNumberFormat('@'));
    sh.getRange(2, KEYS.indexOf('history') + 1, rows, 1).setWrap(true);
    sh.setColumnWidth(KEYS.indexOf('history') + 1, 420);
    sh.setColumnWidth(KEYS.indexOf('lastComment') + 1, 280);
    sh.hideColumns(1);
  }
  return sh;
}

function list_(sh) {
  const n = sh.getLastRow();
  if (n < 2) return [];
  const vals = sh.getRange(2, 1, n - 1, HEAD.length).getDisplayValues();
  const out = [];
  vals.forEach((r, i) => {
    if (!r[0] && !r[1]) return;
    const o = {};
    KEYS.forEach((k, c) => o[k] = r[c]);
    if (!o.id) { // a row typed straight into the sheet: give it an ID
      o.id = 's' + Utilities.getUuid().replace(/-/g, '').slice(0, 12);
      sh.getRange(i + 2, 1).setValue(o.id);
    }
    o.fixed = /^(y|yes|true|1)/i.test(o.fixed);
    o.updatedAt = Number(o.updatedAt) || 0;
    o.history = String(o.history || '').split('\n').filter(Boolean).map(l => {
      const m = l.match(/^(.+?) — (.*)$/);
      return m ? { at: m[1], text: m[2] } : { at: '', text: l };
    });
    out.push(o);
  });
  return out;
}

function findRow_(sh, id) {
  const n = sh.getLastRow();
  if (n < 2 || !id) return 0;
  const ids = sh.getRange(2, 1, n - 1, 1).getDisplayValues();
  for (let i = 0; i < ids.length; i++) if (ids[i][0] === String(id)) return i + 2;
  return 0;
}

function safe_(v) {
  v = v == null ? '' : String(v);
  return /^[=+@]|^-\S/.test(v) ? "'" + v : v;   // stop text being read as a formula
}

function upsert_(sh, j) {
  if (!j || !j.id) return;
  const row = KEYS.map(k => {
    if (k === 'fixed') return j.fixed ? 'Yes' : 'No';
    if (k === 'history') return safe_((j.history || []).map(h => (h.at || '') + ' — ' + (h.text || '')).join('\n'));
    if (DATE_COLS.indexOf(k) >= 0) return /^\d{4}-\d{2}-\d{2}$/.test(j[k] || '') ? j[k] : '';
    return safe_(j[k]);
  });
  const r = findRow_(sh, j.id);
  if (r) sh.getRange(r, 1, 1, row.length).setValues([row]);
  else {
    sh.appendRow(row);
    const last = sh.getLastRow();
    DATE_COLS.forEach(k => sh.getRange(last, KEYS.indexOf(k) + 1).setNumberFormat('yyyy-mm-dd'));
  }
}
