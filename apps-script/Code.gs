const SHEET_ID_PROPERTY = 'RESULTS_SHEET_ID';
 
const TIER_THRESHOLDS = { 'Tier 1': 75, 'Tier 2': 75, 'Tier 3': 75 };
 
// Candidates see level names. The exams still send 'Tier 1' to 'Tier 3', which the rest of this script keys on.
const TIER_NAMES = { 'Tier 1': 'Intermediate', 'Tier 2': 'Advanced', 'Tier 3': 'Expert' };
function tierName_(tier) { return TIER_NAMES[tier] || tier; }

const TIER_MEANING = {
'Tier 1': 'The Intermediate level confirms working proficiency in legal English and the core vocabulary of major US practice areas, reading intake notes, following basic procedural language, and communicating with supervision. It is Ingleslegal\'s recommended bar for entry-level legal support roles.',
'Tier 2': 'The Advanced level confirms the candidate can read and draft at an advanced professional level across core US legal practice areas, and can operate day-to-day legal software without supervision. An Advanced pass is Ingleslegal\'s recommended bar for mid-level legal support hires.',
'Tier 3': 'The Expert level confirms expert-level fluency, including complex litigation vocabulary and cross-border contract work, operating independently on high-stakes matters. It is Ingleslegal\'s recommended bar for senior legal support and paralegal roles.'
};
 
const PROMO_CODE = 'EXAM15';

var IL_EXAM_BASE = 'https://ingleslegal-hub.github.io/ingleslegal-exam/';
var WAITLIST_URL = IL_EXAM_BASE + 'waitlist.html';
var LOGO_URL = IL_EXAM_BASE + 'logo-transparent.png';
var LOGO_IMG = '<img src="' + LOGO_URL + '" width="180" alt="Ingleslegal" style="display:block;width:180px;max-width:60%;height:auto;border:0;margin:0 0 20px;">';
var IL_PATHWAYS = {
  launchpad: { name: 'Legal English Launchpad', month: 'February 2027', exam: '', desc: 'The starting point for low to intermediate English: workplace English, phone and email skills, first legal vocabulary and simple documents.', size: '10 courses &middot; 40 hours' },
  intake: { name: 'Intake & Support', month: 'January 2027', exam: 'tier-1-exam.html', desc: 'Legal English for first client contact, case screening and file setup in practice-management software.', size: '12 courses &middot; 48 hours' },
  litigation: { name: 'Litigation & Management', month: 'February 2027', exam: 'tier-2-exam.html', desc: 'Procedural vocabulary, evidence processing and day-to-day case management in Personal Injury, Labor Law and Immigration.', size: '12 courses &middot; 48 hours' },
  trial: { name: 'Trial & Strategy', month: 'March 2027', exam: 'tier-3-exam.html', desc: 'Advanced legal English, U.S. common-law structures, trial preparation and case analysis.', size: '12 courses &middot; 48 hours' },
  immigration: { name: 'Immigration Support Specialist', month: 'January 2027', exam: 'pathways/immigration-exam.html', desc: 'Run an immigration file from the first call to filing and court date: family-based, humanitarian and removal-defense support.', size: '8 courses &middot; 32 hours' },
  personal_injury: { name: 'Personal Injury Case Specialist', month: 'February 2027', exam: 'pathways/personal-injury-exam.html', desc: 'Carry a personal injury claim from the accident call to settlement disbursement, with a focus on pre-litigation.', size: '8 courses &middot; 32 hours' },
  workers_comp: { name: "Workers' Compensation Case Manager", month: 'March 2027', exam: 'pathways/workers-comp-exam.html', desc: "Manage an injured worker's case from first report to settlement, with examples from California, Texas, Florida and Illinois.", size: '8 courses &middot; 32 hours' },
  family_law: { name: 'Family Law Paralegal', month: 'March 2027', exam: 'pathways/family-law-exam.html', desc: 'Support divorce, custody, support and protective-order cases from intake to final judgment, with California and Texas examples.', size: '8 courses &middot; 32 hours' },
  criminal_defense: { name: 'Criminal Defense Legal Assistant', month: 'March 2027', exam: 'pathways/criminal-defense-exam.html', desc: 'Support a defense team from the first jail call to sentencing: court calendars, discovery and immigration consequences for Spanish-speaking clients.', size: '8 courses &middot; 32 hours' }
};
// Tier exams recommend the general pathway for their level, plus the specialty pathway for the branch of law chosen at the start.
var TIER_PATHWAY = { 'Tier 1': 'intake', 'Tier 2': 'litigation', 'Tier 3': 'trial' };
var LAUNCHPAD_BELOW = 60; // Tier 1 scores under 60% are pointed to the Legal English Launchpad.
var BRANCH_PATHWAY = { 'Immigration': 'immigration', 'Personal Injury': 'personal_injury', 'Labor': 'workers_comp', 'Family': 'family_law', 'Criminal': 'criminal_defense' };
var PATHWAY_BY_LABEL = { 'Immigration Pathway': 'immigration', 'Personal Injury Pathway': 'personal_injury', "Workers' Compensation Pathway": 'workers_comp', 'Family Law Pathway': 'family_law', 'Criminal Defense Pathway': 'criminal_defense' };
var PATHWAY_CODES = { immigration: 'IMM', personal_injury: 'PI', workers_comp: 'WC', family_law: 'FAM', criminal_defense: 'CRIM' };
// Legal translation exams (translation/*.html): Spanish screens, Spanish results email, IDs IL-TRB / IL-TRI / IL-TRA.
var TRANSLATION_EXAMS = {
  'Traducción Básico': { code: 'TRB', level: 'Básico', next: 'launchpad', nextLevelFile: 'translation/intermedio-exam.html', nextLevelName: 'Intermedio' },
  'Traducción Intermedio': { code: 'TRI', level: 'Intermedio', next: 'intake', nextLevelFile: 'translation/avanzado-exam.html', nextLevelName: 'Avanzado' },
  'Traducción Avanzado': { code: 'TRA', level: 'Avanzado', next: 'litigation', nextLevelFile: '', nextLevelName: '' }
};
var MONTHS_ES = { 'January 2027': 'enero de 2027', 'February 2027': 'febrero de 2027', 'March 2027': 'marzo de 2027' };
 
function doPost(e) {
try {
const data = JSON.parse(e.postData.contents);
if (data.type === 'final') { handleFinal(data); } else if (data.type === 'batch') { handleBatch(data); } else if (data.type === 'vocab') { handleVocab(data); } else if (data.type === 'certificate') { return saveCertificate_(data); } else if (data.type === 'waitlist') { return handleWaitlist_(data); } else if (data.type === 'consent') { return handleConsent_(data); } else if (data.type === 'sharename') { return shareName_(data); }
return ContentService.createTextOutput(JSON.stringify({ ok: true })).setMimeType(ContentService.MimeType.JSON);
} catch (err) {
return ContentService.createTextOutput(JSON.stringify({ ok: false, error: String(err) })).setMimeType(ContentService.MimeType.JSON);
}
}
 
function getSheets() {
const props = PropertiesService.getScriptProperties();
let id = props.getProperty(SHEET_ID_PROPERTY);
let ss = null;
if (id) { try { ss = SpreadsheetApp.openById(id); } catch (err) { ss = null; } }
if (!ss) { ss = SpreadsheetApp.create('Ingleslegal — Exam Results Log'); props.setProperty(SHEET_ID_PROPERTY, ss.getId()); }
let finalSheet = ss.getSheetByName('Final Results');
if (!finalSheet) {
finalSheet = ss.insertSheet('Final Results');
finalSheet.appendRow(['Result ID', 'Timestamp', 'Tier', 'Name', 'Email', 'Score', 'Total', 'Percent', 'Passed', 'Started At', 'Completed At', 'Category Breakdown (JSON)']);
finalSheet.setFrozenRows(1);
}
let batchSheet = ss.getSheetByName('Batch Progress');
if (!batchSheet) {
batchSheet = ss.insertSheet('Batch Progress');
batchSheet.appendRow(['Timestamp', 'Tier', 'Name', 'Email', 'Batch', 'Score', 'Total', 'Percent', 'Started At', 'Completed At']);
batchSheet.setFrozenRows(1);
}
ensureProfileHeaders_(finalSheet, 12);
ensureProfileHeaders_(batchSheet, 10);
return { ss: ss, finalSheet: finalSheet, batchSheet: batchSheet };
}
 
// Entry-screen answers from the Tier exams, stored after the existing columns so older rows still line up.
const PROFILE_HEADERS = ['Legal English Use', 'Branch of Law', 'English Level'];
function ensureProfileHeaders_(sheet, baseCols) {
if (sheet.getLastColumn() < baseCols + PROFILE_HEADERS.length) {
sheet.getRange(1, baseCols + 1, 1, PROFILE_HEADERS.length).setValues([PROFILE_HEADERS]);
}
}
// Column 16 of Final Results: how many questions were answered (less than Total when the candidate stopped early).
function ensureAnsweredHeader_(sheet) {
var cell = sheet.getRange(1, 12 + PROFILE_HEADERS.length + 1);
if (cell.getValue() === '') cell.setValue('Answered');
}
function profileCells_(data) {
return [data.legalEnglishUse || '', data.branchOfLaw || '', data.englishLevel || ''];
}

// Shown after the exam name when a shorter length was chosen (Tier: one/two batches; pathway: half).
function lengthSuffix_(data) {
var names = { one: 'One batch', two: 'Two batches', half: 'Half exam' };
var n = names[data.length];
if (data.stoppedEarly) {
var done = (data.batches && data.batches.length) || Math.round(data.answered / 50);
return ' &middot; ' + (n ? n + ', stopped' : 'Stopped') + ' after batch ' + done + ' (' + data.answered + ' of ' + data.total + ' questions)';
}
return n ? ' &middot; ' + n + ' (' + data.total + ' questions)' : '';
}

function handleBatch(data) {
const sheets = getSheets();
sheets.batchSheet.appendRow([new Date(), data.tier, data.name, data.email, data.batch, data.score, data.total, data.percent, data.startedAt, data.completedAt].concat(profileCells_(data)));
}
 
function handleFinal(data) {
const sheets = getSheets();
const allAnswers = data.answers || [];
// Only the questions the candidate actually answered count. A candidate who stops early leaves the rest unanswered.
const answers = allAnswers.filter(function (a) { return a && a.given !== null && a.given !== undefined; });
const examTotal = Number(data.total) || allAnswers.length;
data.answered = answers.length || examTotal;
data.stoppedEarly = data.answered < examTotal;
const breakdown = categoryBreakdown(answers);
const resultId = makeResultId(data.tier);
ensureAnsweredHeader_(sheets.finalSheet);
sheets.finalSheet.appendRow([resultId, new Date(), data.tier, data.name, data.email, data.score, data.total, data.percent, data.passed, data.startedAt, data.completedAt, JSON.stringify(breakdown)].concat(profileCells_(data)).concat([data.answered]));
if (data.email) { sendResultsEmail(data, breakdown, resultId); }
}
 
function categoryBreakdown(answers) {
const cats = {};
answers.forEach(function (a) {
if (!cats[a.cat]) cats[a.cat] = { correct: 0, total: 0 };
cats[a.cat].total++;
if (a.given === a.correct) cats[a.cat].correct++;
});
return Object.keys(cats).map(function (cat) {
const c = cats[cat];
return { cat: cat, correct: c.correct, total: c.total, percent: Math.round((c.correct / c.total) * 1000) / 10 };
}).sort(function (a, b) { return b.percent - a.percent; });
}
 
function makeResultId(tier) {
const tierCode = (tier || '').replace(/[^0-9]/g, '') || 'X';
const rand = Utilities.getUuid().split('-')[0].toUpperCase().slice(0, 6);
const pwKey = PATHWAY_BY_LABEL[tier];
if (pwKey) return 'IL-' + PATHWAY_CODES[pwKey] + '-' + rand;
if (TRANSLATION_EXAMS[tier]) return 'IL-' + TRANSLATION_EXAMS[tier].code + '-' + rand;
return 'IL-T' + tierCode + '-' + rand;
}
 
function formatDate(iso) {
try {
const d = new Date(iso);
return Utilities.formatDate(d, 'America/Bogota', 'MMMM d, yyyy');
} catch (err) {
return iso || '';
}
}
 
function barRowHtml(b, threshold) {
const barColor = b.percent >= threshold ? '#0ca30c' : '#d03b3b';
return '<tr><td style="padding:10px 0;font-family:Arial,sans-serif;font-size:13px;color:#241626;width:38%;vertical-align:middle;">' + b.cat + '</td><td style="padding:10px 8px;vertical-align:middle;"><div style="background:#e6ddd0;border-radius:4px;height:10px;width:100%;position:relative;overflow:hidden;"><div style="background:' + barColor + ';height:10px;width:' + b.percent + '%;border-radius:4px;"></div></div></td><td style="padding:10px 0 10px 8px;font-family:Arial,sans-serif;font-size:13px;font-weight:700;color:#241626;text-align:right;width:14%;vertical-align:middle;">' + b.percent + '%</td></tr>';
}
 
function tableRowHtml(b) {
return '<tr><td style="padding:8px 10px;border-bottom:1px solid #e6ddd0;font-family:Arial,sans-serif;font-size:13px;">' + b.cat + '</td><td style="padding:8px 10px;border-bottom:1px solid #e6ddd0;font-family:Arial,sans-serif;font-size:13px;text-align:right;">' + b.correct + ' / ' + b.total + '</td><td style="padding:8px 10px;border-bottom:1px solid #e6ddd0;font-family:Arial,sans-serif;font-size:13px;font-weight:700;text-align:right;">' + b.percent + '%</td></tr>';
}
 
// sendResultsEmail: replaced by RESULTS EMAIL v2 at the end of this file.
/* ===== ADD-ON FOR VOCABULARY EXAM RESULTS =====
   Paste the two functions below at the END of your existing Code.gs
   (after sendResultsEmail), and change ONE line inside doPost — see note below.
   Nothing else in the file needs to change; tier exam handling is untouched. */
 
function handleVocab(data) {
  const sheets = getSheets();
  let vocabSheet = sheets.ss.getSheetByName('Vocabulary Results');
  if (!vocabSheet) {
    vocabSheet = sheets.ss.insertSheet('Vocabulary Results');
    vocabSheet.appendRow(['Result ID', 'Timestamp', 'Name', 'Email', 'Category', 'Variant', 'Correct', 'Total', 'Percent', 'Started At', 'Completed At']);
    vocabSheet.setFrozenRows(1);
  }
  const resultId = 'IL-VOC-' + Utilities.getUuid().split('-')[0].toUpperCase().slice(0, 6);
  vocabSheet.appendRow([resultId, new Date(), data.name, data.email, data.category, data.variant, data.correct, data.total, data.percent, data.startedAt, data.completedAt]);
  if (data.email) { sendVocabResultsEmail(data, resultId); }
}
 
// sendVocabResultsEmail: replaced by RESULTS EMAIL v2 at the end of this file.
 
/* ===== THE ONE-LINE CHANGE =====
   Inside your existing doPost(e) function, find this line:
 
     if (data.type === 'final') { handleFinal(data); } else if (data.type === 'batch') { handleBatch(data); }
 
   and change it to:
 
     if (data.type === 'final') { handleFinal(data); } else if (data.type === 'batch') { handleBatch(data); } else if (data.type === 'vocab') { handleVocab(data); }
 
   That's the only edit to existing code. Save, then Deploy > Manage deployments > edit the existing
   web app deployment > New version (keep the same URL) so the live webhook picks up the change. */
 
/* ===== CERTIFICATES AND VERIFICATION (added) ===== */
var CERT_SHEET_NAME = 'Certificates';
// Pass mark is 75% for every exam (TIER_THRESHOLDS in Code.gs is also 75 for all tiers).
function certPassMark_(data) {
  return 75;
}
var CERT_HEADERS = ['id', 'issuedAt', 'name', 'email', 'exam', 'level', 'kind', 'percent', 'correct', 'total', 'tokenHash', 'nameStyle', 'skills', 'url', 'lang'];
var IL_SHARE_BASE = 'https://share.ingleslegal.com/';
 
function certSheet_() {
  var ss = getSheets().ss; // same results spreadsheet the other exam data goes to
  var sh = ss.getSheetByName(CERT_SHEET_NAME);
  if (!sh) {
    sh = ss.insertSheet(CERT_SHEET_NAME);
    sh.appendRow(CERT_HEADERS);
    sh.setFrozenRows(1);
  } else if (sh.getLastColumn() < CERT_HEADERS.length) {
    // Older sheets have only the first 10 columns: add the share-page headers.
    sh.getRange(1, 1, 1, CERT_HEADERS.length).setValues([CERT_HEADERS]);
  }
  return sh;
}
 
function saveCertificate_(data) {
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var id = String(data.id || '');
    // Basic validation: well-formed ID, a passing score, and no duplicates.
    if (!/^IL-[A-Z0-9]{1,5}-[A-Z2-9]{8}$/.test(id)) return json_({ ok: false, error: 'bad id' });
    var percent = Number(data.percent);
    if (!(percent >= certPassMark_(data) && percent <= 100)) return json_({ ok: false, error: 'not passing' });
    var sh = certSheet_();
    var found = sh.getRange(2, 1, Math.max(sh.getLastRow() - 1, 1), 1).createTextFinder(id).matchEntireCell(true).findNext();
    if (found && sh.getLastRow() > 1) return json_({ ok: false, error: 'duplicate' });
    sh.appendRow([
      id, new Date(), String(data.name || '').slice(0, 120), String(data.email || '').slice(0, 160),
      String(data.exam || '').slice(0, 160), String(data.level || '').slice(0, 120), String(data.kind || ''),
      percent, Number(data.correct) || 0, Number(data.total) || 0,
      shareTokenHash_(data.token), shareStyle_(data.nameStyle), shareSkills_(data.skills),
      /^https:\/\/[^\s"<>]+$/.test(String(data.url || '')) ? String(data.url).slice(0, 300) : '',
      data.lang === 'es' ? 'es' : 'en'
    ]);
    return json_({ ok: true });
  } finally {
    lock.releaseLock();
  }
}
 
function maskName_(name) {
  var parts = String(name || '').trim().split(/\s+/).filter(String);
  if (!parts.length) return '';
  if (parts.length === 1) return parts[0];
  return parts[0] + ' ' + parts[parts.length - 1].charAt(0).toUpperCase() + '.';
}
 
function verifyCertificate_(e) {
  var id = String(e.parameter.verify || '').trim().toUpperCase();
  var out = { found: false };
  if (/^IL-[A-Z0-9]{1,5}-[A-Z2-9]{8}$/.test(id)) {
    var sh = certSheet_();
    if (sh.getLastRow() > 1) {
      var hit = sh.getRange(2, 1, sh.getLastRow() - 1, 1).createTextFinder(id).matchEntireCell(true).findNext();
      if (hit) {
        var row = sh.getRange(hit.getRow(), 1, 1, CERT_HEADERS.length).getValues()[0];
        out = {
          found: true, id: row[0], issuedAt: new Date(row[1]).toISOString(), name: maskName_(row[2]),
          exam: row[4], level: row[5], percent: row[7], correct: row[8], total: row[9]
        };
      }
    }
  }
  var cb = String(e.parameter.callback || '');
  if (/^[A-Za-z_][A-Za-z0-9_]{0,40}$/.test(cb)) {
    return ContentService.createTextOutput(cb + '(' + JSON.stringify(out) + ');').setMimeType(ContentService.MimeType.JAVASCRIPT);
  }
  return json_(out);
}
 
function doGet(e) {
  if (e && e.parameter && e.parameter.verify) return verifyCertificate_(e);
  if (e && e.parameter && e.parameter.share) return sharePublic_(e);
  return json_({ ok: true, service: 'ingleslegal-exams' });
}
 
function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
  }

/* ===== CONSENT LOG ===== */
function handleConsent_(data) {
  var email = String(data.email || '').trim().slice(0, 200);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || data.consent !== true) return json_({ ok: false, error: 'invalid' });
  var name = String(data.name || '').trim().slice(0, 120);
  var news = data.news === true;
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var ss = getSheets().ss;
    var sh = ss.getSheetByName('Consent');
    if (!sh) { sh = ss.insertSheet('Consent'); sh.appendRow(['Timestamp', 'Name', 'Email', 'Exam', 'Privacy consent', 'Pathway news', 'Page']); sh.setFrozenRows(1); }
    sh.appendRow([new Date(), cellSafe_(name), cellSafe_(email), cellSafe_(String(data.exam || '').slice(0, 80)), 'Yes', news ? 'Yes' : 'No', cellSafe_(String(data.page || '').slice(0, 120))]);
  } finally { lock.releaseLock(); }
  if (news) {
    return handleWaitlist_({ name: name, email: email, pathways: data.pathways, source: String(data.exam || 'Exam') + ' start', consent: true });
  }
  return json_({ ok: true });
}

/* ===== PATHWAYS WAITLIST ===== */
function cellSafe_(v) { v = String(v == null ? '' : v); return /^[=+\-@]/.test(v) ? "'" + v : v; }
function esc_(v) { return String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

function handleWaitlist_(data) {
  var email = String(data.email || '').trim().slice(0, 200);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json_({ ok: false, error: 'invalid email' });
  var name = String(data.name || '').trim().slice(0, 120);
  var raw = Array.isArray(data.pathways) ? data.pathways : [data.pathways];
  var keys = raw.map(String).filter(function (k) { return k === 'all' || IL_PATHWAYS.hasOwnProperty(k); });
  if (!keys.length || keys.indexOf('all') !== -1) keys = Object.keys(IL_PATHWAYS);
  var source = String(data.source || '').slice(0, 80);
  var consent = data.consent === true || data.consent === 'yes';
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var ss = getSheets().ss;
    var sh = ss.getSheetByName('Waitlist');
    if (!sh) { sh = ss.insertSheet('Waitlist'); sh.appendRow(['Timestamp', 'Name', 'Email', 'Pathways', 'Source', 'Consent']); sh.setFrozenRows(1); }
    sh.appendRow([new Date(), cellSafe_(name), cellSafe_(email), keys.map(function (k) { return IL_PATHWAYS[k].name; }).join(', '), cellSafe_(source), consent ? 'Yes' : '']);
  } finally { lock.releaseLock(); }
  var cache = CacheService.getScriptCache();
  var ck = 'wl_' + Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, email.toLowerCase())).replace(/=/g, '');
  if (!cache.get(ck)) { cache.put(ck, '1', 21600); sendWaitlistEmail_(name, email, keys); }
  return json_({ ok: true });
}

function sendWaitlistEmail_(name, email, keys) {
  var F = 'font-family:Arial,sans-serif;';
  var cards = Object.keys(IL_PATHWAYS).map(function (k) {
    var p = IL_PATHWAYS[k], mine = keys.indexOf(k) !== -1;
    var exam = p.exam ? '<a href="' + IL_EXAM_BASE + p.exam + '" style="color:#7a5a2e;font-weight:700;text-decoration:none;">Take the free exam</a>' : '<span style="color:#7d7084;">Free exam coming soon</span>';
    return '<tr><td style="padding:14px 14px;border:1px solid ' + (mine ? '#c8a96b' : '#e6ddd0') + ';border-left:4px solid ' + (mine ? '#c8a96b' : '#e6ddd0') + ';background:#fff;border-radius:6px;">'
      + '<table role="presentation" width="100%" style="border-collapse:collapse;"><tr>'
      + '<td style="' + F + 'font-size:14px;font-weight:700;color:#241626;">' + esc_(p.name) + (mine ? ' <span style="display:inline-block;margin-left:6px;padding:2px 8px;background:#2b1b33;color:#c8a96b;border-radius:10px;font-size:10px;letter-spacing:0.5px;text-transform:uppercase;vertical-align:middle;">On your list</span>' : '') + '</td>'
      + '<td style="' + F + 'font-size:12px;font-weight:700;color:#7a5a2e;text-align:right;white-space:nowrap;">Opens ' + p.month + '</td></tr></table>'
      + '<div style="' + F + 'font-size:12px;line-height:1.5;color:#5b4f63;margin-top:4px;">' + p.desc + '</div>'
      + '<div style="' + F + 'font-size:11px;color:#7d7084;margin-top:6px;">' + (p.size ? p.size + ' &middot; ' : '') + exam + '</div>'
      + '</td></tr><tr><td style="height:8px;line-height:8px;font-size:0;">&nbsp;</td></tr>';
  }).join('');
  var first = name ? esc_(String(name).split(' ')[0]) : '';
  var html = '<div style="font-family:Georgia,\'Times New Roman\',serif;max-width:640px;margin:0 auto;color:#241626;background:#f5f1e8;">'
    + '<div style="background:linear-gradient(165deg,#2a1b33,#3a2644);padding:32px 28px;border-radius:12px 12px 0 0;color:#fff;">' + LOGO_IMG
    + '<div style="' + F + 'font-size:14px;line-height:1.6;color:#f3efe6;margin:0 0 22px;">Thank you for your interest in Ingleslegal, created by Latin American lawyers and legal professionals just like you. We know what it takes to build a legal career in English, and we are committed to delivering learning pathways that lead to real progress in the U.S. legal industry.</div>'
    + '<div style="' + F + 'font-size:11px;letter-spacing:1px;text-transform:uppercase;opacity:0.8;">Ingleslegal Learning Pathways</div>'
    + '<h1 style="' + F + 'margin:10px 0 6px;font-size:22px;color:#c8a96b;">Our learning pathways are on the way</h1>'
    + '<div style="' + F + 'font-size:13px;line-height:1.5;opacity:0.85;">Step-by-step bilingual training for legal professionals who want to work with U.S. law firms, from building your level of legal English to working in one branch of U.S. law.</div>'
    + '<div style="' + F + 'font-size:42px;font-weight:800;color:#c8a96b;margin-top:16px;">2027</div>'
    + '<div style="' + F + 'font-size:13px;opacity:0.85;">Opening January to March</div>'
    + '</div>'
    + '<div style="background:#fbf8f2;padding:28px;border:1px solid #e6ddd0;border-top:none;">'
    + '<h2 style="' + F + 'font-size:16px;margin:0 0 4px;">The upcoming pathways</h2>'
    + '<p style="' + F + 'font-size:12px;color:#7d7084;margin:0 0 12px;">The ones you chose are marked.</p>'
    + '<table role="presentation" width="100%" style="border-collapse:collapse;">' + cards + '</table>'
    + '<table role="presentation" width="100%" style="border-collapse:collapse;margin-top:20px;background:#2b1b33;border-radius:8px;"><tr><td style="padding:20px 18px;">'
    + '<div style="' + F + 'font-size:20px;font-weight:700;color:#c8a96b;">You\'re on the list' + (first ? ', ' + first : '') + '</div>'
    + '<div style="' + F + 'font-size:13px;line-height:1.5;color:#c6b6cc;margin-top:4px;">We\'ll email you the day your pathway opens. Nothing else to do for now.</div>'
    + '</td></tr></table>'
    + '<h2 style="' + F + 'font-size:16px;margin:28px 0 8px;">While you wait</h2>'
    + '<table role="presentation" width="100%" style="border-collapse:collapse;background:#2b1b33;border-radius:8px;">'
    + '<tr><td style="padding:16px 18px;">'
    + '<div style="' + F + 'font-size:14px;font-weight:700;color:#c8a96b;">See where your legal English stands today</div>'
    + '<div style="' + F + 'font-size:12px;color:#c6b6cc;margin-top:2px;">Every exam is free, and your results arrive by email. Finish one to get a 15% code for your first pathway.</div>'
    + '<div style="margin-top:14px;"><a href="' + IL_EXAM_BASE + '" style="display:inline-block;padding:9px 16px;background:#c8a96b;color:#2b1b33;border-radius:6px;' + F + 'font-size:13px;font-weight:700;text-decoration:none;">Choose your free exam</a></div>'
    + '</td></tr></table>'
    + '<p style="' + F + 'font-size:11px;color:#7d7084;margin-top:24px;">You are receiving this because you asked to be notified about Ingleslegal learning pathways. To be removed from the list, reply to this email or write to exams@ingleslegal.com.</p>'
    + '</div>'
    + '<div style="' + F + 'font-size:11px;color:#7d7084;text-align:center;padding:16px;">Ingleslegal &middot; Learning Pathways &middot; <a href="https://www.ingleslegal.com" style="color:#7d7084;">ingleslegal.com</a></div>'
    + '</div>';
  var plain = 'Ingleslegal learning pathways open January to March 2027: ' + Object.keys(IL_PATHWAYS).map(function (k) { return IL_PATHWAYS[k].name + ' (' + IL_PATHWAYS[k].month + ')'; }).join(', ') + '.\n\nYou\'re on the list. Thank you for your interest in Ingleslegal, created by Latin American lawyers and legal professionals just like you. We know what it takes to build a legal career in English, and we are committed to delivering learning pathways that lead to real progress in the U.S. legal industry.\n\nWe\'ll email you the day your pathway opens: ' + keys.map(function (k) { return IL_PATHWAYS[k].name; }).join(', ') + '.\n\nWhile you wait, take a free exam: ' + IL_EXAM_BASE + '\n\nTo be removed, reply to this email.';
  GmailApp.sendEmail(email, 'You\'re on the list: Ingleslegal learning pathways', plain, { htmlBody: html, name: 'Ingleslegal Exams', from: 'exams@ingleslegal.com', replyTo: 'exams@ingleslegal.com' });
}

/* ===== Legal translation exams: Spanish results email =====
   Called from sendResultsEmail when data.tier is one of TRANSLATION_EXAMS.
   Same layout and colors as the other results emails. */
// sendTranslationEmail_: replaced by RESULTS EMAIL v2 at the end of this file.
function formatDateEs_(iso) {
  var m = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  try {
    var d = new Date(iso);
    var p = Utilities.formatDate(d, 'America/Bogota', 'd M yyyy').split(' ');
    return p[0] + ' de ' + m[Number(p[1]) - 1] + ' de ' + p[2];
  } catch (err) { return iso || ''; }
}

/* ===== RESULTS EMAIL v2 (Dec 2026) =====
   One renderer for every results email: proficiency levels, career pathways,
   legal translation (Spanish) and vocabulary tests.
   Adds: score hero with pass-mark bar, level per area, strengths and areas of
   opportunity with study advice, every missed question with the correct answer and
   explanation (grouped by area), LinkedIn share, and a footer with WhatsApp,
   Telegram, LinkedIn and the podcast. */

var IL_LINKS = {
  site: 'https://www.ingleslegal.com',
  exams: 'https://www.ingleslegal.com/exams',
  whatsapp: 'https://wa.link/g37iep',
  telegram: 'https://t.me/+kIIfwddTq_M4M2Zh',
  linkedin: 'https://www.linkedin.com/company/ingl%C3%A9slegal/',
  podcast: 'https://open.spotify.com/show/2msdFimxEeSWcgJ5BjrQ0y',
  privacy: 'https://www.ingleslegal.com/privacy',
  email: 'hello@ingleslegal.com'
};
var IL_THEMES = {
  // Light lilac page, white cards, purple tiles.
  lilac: { ink: '#2a1b33', dark: '#2a1b33', dark2: '#3a2644', gold: '#c8a96b', goldLight: '#e0c99a', bronze: '#a9713f', page: '#ece4f0', paper: '#f6f1f8', card: '#ffffff', line: '#e2d6e8', track: '#e4dae9', why: '#f3edf6', mute: '#7d6a88', body: '#5b4f63', lilac: '#c6b6cc', red: '#b8433a', green: '#2e7d4f', head: '#2a1b33' },
  // Aubergine page with gold, like the exam screens.
  aubergine: { ink: '#f1ebde', dark: '#1f1426', dark2: '#2a1b33', gold: '#c8a96b', goldLight: '#e0c99a', bronze: '#e0c99a', page: '#1a1120', paper: '#2a1b33', card: '#35243f', line: '#4a3656', track: '#4a3656', why: '#2c1d35', mute: '#a898b2', body: '#d9cfe0', lilac: '#c6b6cc', red: '#ef8a7f', green: '#86cf95', head: '#c8a96b' }
};
var IL_THEME_NAME = 'aubergine';
var IL_C = IL_THEMES[IL_THEME_NAME];
var IL_F = 'font-family:Poppins,Arial,Helvetica,sans-serif;';
// Logo travels inside the email (cid:illogo), so it shows even when remote images are blocked.
var IL_LOGO_B64 = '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';
var IL_LOGO_TAG = '<img src="cid:illogo" width="180" alt="Ingleslegal" style="display:block;width:180px;max-width:60%;height:auto;border:0;margin:0 0 20px;">';
function ilInlineImages_() { return { illogo: Utilities.newBlob(Utilities.base64Decode(IL_LOGO_B64), 'image/png', 'ingleslegal-logo.png') }; }
var IL_EMAIL_MAX_MISSED = 10; // most missed questions shown in the email
var IL_EMAIL_BUDGET = 88000; // Gmail clips messages over ~102 KB; stay well under it.

var IL_T = {
  en: {
    levels: { mastered: 'Mastered', proficient: 'Proficient', developing: 'Developing', priority: 'Priority' },
    correctOf: function (c, t) { return c + ' of ' + t + ' correct'; },
    passMark: 'Pass mark', yourScore: 'Your score', correct: 'Correct', areasPassed: 'Areas at pass level',
    byArea: 'Your performance by area', byAreaSub: function (th) { return 'Each area is rated against the ' + th + '% pass mark.'; },
    legend: 'Mastered 90%+ · Proficient ' + '75–89% · Developing 60–74% · Priority below 60%',
    strengths: 'Your strengths', opportunities: 'Your areas of opportunity',
    strengthTip: function (b) { return b.correct + ' of ' + b.total + ' correct. You can rely on this area in real case work.'; },
    devTip: function (b, th, m) { return b.correct + ' of ' + b.total + ' correct, close to the ' + th + '% mark. Reviewing the ' + m + ' question' + (m === 1 ? '' : 's') + ' below should take you over it.'; },
    prioTip: function (b, m) { return b.correct + ' of ' + b.total + ' correct. Start here: read the ' + m + ' explanation' + (m === 1 ? '' : 's') + ' below, note each term with its Spanish equivalent, and retake the exam in a week.'; },
    noOpp: 'Every area is at or above the pass mark. To keep growing, try the next level or a career pathway exam.',
    review: 'Questions to review', reviewSub: function (n, k) { return (n > k ? 'The ' + k + ' to review first, from your weakest areas (' + n + ' missed in total), ' : n + ' question' + (n === 1 ? '' : 's') + ' to review, ') + 'with the correct answer and why.'; },
    reviewSubLocked: function (n, k) { return n > k ? 'The ' + k + ' to review first, from your weakest areas (' + n + ' missed in total).' : ''; },
    yourAnswer: 'Your answer', rightAnswer: 'Correct answer', why: 'Why',
    strongestTitle: 'Your strongest area', strongestTip: function (b) { return b.correct + ' of ' + b.total + ' correct. Build on this area while you work on the others.'; },
    lockedDevTip: function (b, th) { return b.correct + ' of ' + b.total + ' correct, close to the ' + th + '% mark. A focused review of this topic should take you over it.'; },
    lockedPrioTip: function (b) { return b.correct + ' of ' + b.total + ' correct. Start here: study this topic, then retake the exam.'; },
    locked: 'Correct answers and explanations unlock when you pass. Study these topics and try again after 24 hours.', reviewTopic: 'Review this topic',
    moreOnScreen: function (n) { return 'You missed ' + n + ' more question' + (n === 1 ? '' : 's') + '. Focus on your areas of opportunity above, then retake the exam.'; },
    perfect: 'You answered every question correctly. Nothing to review.',
    meaning: 'What this score means',
    shareTitlePass: 'Share your result', shareTextPass: 'Show employers and colleagues your verified Proficiency Report on LinkedIn.',
    shareTitleFail: 'Invite a colleague', shareTextFail: 'Know someone working toward a legal career in English? Share the free exams on LinkedIn.',
    shareBtn: 'Share on LinkedIn', verifyBtn: 'View verified report',
    nextSteps: 'Next steps', promo: 'Save your code: 15% off your first pathway when it opens. Valid for 180 days from this result.',
    community: 'Join the Ingleslegal community', communitySub: 'Questions about your results? Write to us. Weekly legal English on Telegram and LinkedIn, and real conversations on our podcast.',
    links: { email: 'Email us', whatsapp: 'WhatsApp', telegram: 'Telegram', linkedin: 'LinkedIn', podcast: 'Podcast' },
    footerLine: 'Ingleslegal · Legal English for Latin American legal professionals',
    footerWhy: 'You are receiving this email because you took a free Ingleslegal exam.',
    privacy: 'Privacy Policy',
    stopped: function (n) { return 'You stopped before the end, so these results are provisional. They are based on the ' + n + ' questions you answered.'; }
  },
  es: {
    levels: { mastered: 'Dominado', proficient: 'Competente', developing: 'En desarrollo', priority: 'Prioritario' },
    correctOf: function (c, t) { return c + ' de ' + t + ' correctas'; },
    passMark: 'Puntaje mínimo', yourScore: 'Su puntaje', correct: 'Correctas', areasPassed: 'Áreas aprobadas',
    byArea: 'Su desempeño por área', byAreaSub: function (th) { return 'Cada área se compara con el mínimo de ' + th + '%.'; },
    legend: 'Dominado 90%+ · Competente 75–89% · En desarrollo 60–74% · Prioritario menos de 60%',
    strengths: 'Sus fortalezas', opportunities: 'Sus áreas de oportunidad',
    strengthTip: function (b) { return b.correct + ' de ' + b.total + ' correctas. Puede confiar en esta área en el trabajo real.'; },
    devTip: function (b, th, m) { return b.correct + ' de ' + b.total + ' correctas, cerca del ' + th + '%. Repasar ' + (m === 1 ? 'la pregunta' : 'las ' + m + ' preguntas') + ' de abajo debería bastar para superarlo.'; },
    prioTip: function (b, m) { return b.correct + ' de ' + b.total + ' correctas. Empiece aquí: lea ' + (m === 1 ? 'la explicación' : 'las ' + m + ' explicaciones') + ' de abajo, anote cada término con su equivalente en inglés y vuelva a presentar el examen en una semana.'; },
    noOpp: 'Todas las áreas están en el mínimo o por encima. Para seguir avanzando, presente el siguiente nivel.',
    review: 'Preguntas para repasar', reviewSub: function (n, k) { return (n > k ? 'Las ' + k + ' para repasar primero, de sus áreas más débiles (' + n + ' incorrectas en total), ' : n + (n === 1 ? ' pregunta' : ' preguntas') + ' para repasar, ') + 'con la respuesta correcta y la explicación.'; },
    reviewSubLocked: function (n, k) { return n > k ? 'Las ' + k + ' para repasar primero, de sus áreas más débiles (' + n + ' incorrectas en total).' : ''; },
    yourAnswer: 'Su respuesta', rightAnswer: 'Respuesta correcta', why: 'Por qué',
    strongestTitle: 'Su área más fuerte', strongestTip: function (b) { return b.correct + ' de ' + b.total + ' correctas. Apóyese en esta área mientras trabaja en las demás.'; },
    lockedDevTip: function (b, th) { return b.correct + ' de ' + b.total + ' correctas, cerca del ' + th + '%. Un repaso enfocado de este tema debería bastar para superarlo.'; },
    lockedPrioTip: function (b) { return b.correct + ' de ' + b.total + ' correctas. Empiece aquí: estudie este tema y vuelva a presentar el examen.'; },
    locked: 'Las respuestas correctas y las explicaciones se muestran cuando aprueba. Repase estos temas y vuelva a intentarlo después de 24 horas.', reviewTopic: 'Repase este tema',
    moreOnScreen: function (n) { return 'Tuvo ' + n + (n === 1 ? ' pregunta incorrecta más' : ' preguntas incorrectas más') + '. Enfóquese en sus áreas de oportunidad y vuelva a presentar el examen.'; },
    perfect: 'Respondió todas las preguntas correctamente. No hay nada que repasar.',
    meaning: 'Qué significa su puntaje',
    shareTitlePass: 'Comparta su resultado', shareTextPass: 'Muestre su Proficiency Report verificado en LinkedIn a empleadores y colegas.',
    shareTitleFail: 'Invite a un colega', shareTextFail: '¿Conoce a alguien que quiera trabajar en inglés jurídico? Comparta los exámenes gratuitos en LinkedIn.',
    shareBtn: 'Compartir en LinkedIn', verifyBtn: 'Ver informe verificado',
    nextSteps: 'Siguientes pasos', promo: 'Guarde su código: 15% de descuento en su primera ruta cuando abra. Válido por 180 días desde este resultado.',
    community: 'Únase a la comunidad Ingleslegal', communitySub: '¿Preguntas sobre sus resultados? Escríbanos. Inglés jurídico cada semana en Telegram y LinkedIn, y conversaciones reales en nuestro pódcast.',
    links: { email: 'Escríbanos', whatsapp: 'WhatsApp', telegram: 'Telegram', linkedin: 'LinkedIn', podcast: 'Pódcast' },
    footerLine: 'Ingleslegal · Inglés jurídico para profesionales latinoamericanos',
    footerWhy: 'Recibe este correo porque presentó un examen gratuito de Ingleslegal.',
    privacy: 'Política de privacidad',
    stopped: function (n) { return 'Usted se detuvo antes de terminar, así que estos resultados son provisionales. Se basan en las ' + n + ' preguntas que respondió.'; }
  }
};

function ilLevel_(pct) { return pct >= 90 ? 'mastered' : pct >= 75 ? 'proficient' : pct >= 60 ? 'developing' : 'priority'; }
var IL_LEVEL_COLOR = { mastered: '#2e8b57', proficient: '#5c9e3f', developing: '#c98a1b', priority: '#c0473d' };

function ilEsc_(v) { return String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

function ilH2_(text, sub) {
  return '<h2 style="' + IL_F + 'font-size:17px;color:' + IL_C.head + ';margin:32px 0 4px;">' + text + '</h2>'
    + (sub ? '<p style="' + IL_F + 'font-size:12px;color:' + IL_C.mute + ';margin:0 0 12px;">' + sub + '</p>' : '');
}

function ilBtn_(href, label, solid) {
  return '<a href="' + href + '" style="display:inline-block;margin:4px 6px 4px 0;padding:10px 18px;border-radius:6px;' + IL_F + 'font-size:13px;font-weight:700;text-decoration:none;'
    + (solid ? 'background:' + IL_C.gold + ';color:' + IL_C.dark + ';' : 'border:2px solid ' + IL_C.gold + ';color:' + IL_C.gold + ';') + '">' + label + '</a>';
}

// Pass-mark bar: filled to the score, gold tick at the pass mark.
function ilScoreBar_(pct, th, color) {
  pct = Math.max(0, Math.min(100, Math.round(pct)));
  var fill = pct > 0 ? '<td width="' + pct + '%" style="background:' + color + ';height:12px;line-height:12px;font-size:0;border-radius:6px 0 0 6px;">&nbsp;</td>' : '';
  var rest = pct < 100 ? '<td style="background:rgba(255,255,255,0.15);height:12px;line-height:12px;font-size:0;">&nbsp;</td>' : '';
  return '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;margin-top:18px;"><tr>' + fill + rest + '</tr></table>'
    + '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;"><tr>'
    + '<td width="' + th + '%" style="font-size:0;line-height:0;">&nbsp;</td>'
    + '<td style="' + IL_F + 'font-size:11px;color:' + IL_C.goldLight + ';border-left:2px solid ' + IL_C.gold + ';padding:4px 0 0 6px;white-space:nowrap;">' + th + '%</td></tr></table>';
}

function ilAreaRow_(b, t) {
  var lv = ilLevel_(b.percent), col = IL_LEVEL_COLOR[lv];
  return '<tr><td style="padding:10px 0 2px;' + IL_F + 'font-size:13px;color:' + IL_C.ink + ';font-weight:600;">' + ilEsc_(b.cat) + '</td>'
    + '<td style="padding:10px 0 2px;text-align:right;white-space:nowrap;"><span style="display:inline-block;padding:2px 8px;border-radius:10px;background:' + col + ';color:#fff;' + IL_F + 'font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.4px;">' + t.levels[lv] + '</span></td></tr>'
    + '<tr><td colspan="2" style="padding:0 0 8px;border-bottom:1px solid ' + IL_C.line + ';">'
    + '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;"><tr>'
    + '<td style="padding-right:10px;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;"><tr>'
    + (b.percent > 0 ? '<td width="' + Math.round(b.percent) + '%" style="background:' + col + ';height:8px;line-height:8px;font-size:0;">&nbsp;</td>' : '')
    + (b.percent < 100 ? '<td style="background:' + IL_C.track + ';height:8px;line-height:8px;font-size:0;">&nbsp;</td>' : '')
    + '</tr></table></td>'
    + '<td width="110" style="' + IL_F + 'font-size:12px;color:' + IL_C.body + ';text-align:right;white-space:nowrap;"><b style="color:' + IL_C.ink + ';">' + b.percent + '%</b> &middot; ' + b.correct + '/' + b.total + '</td>'
    + '</tr></table></td></tr>';
}

function ilCard_(accent, label, title, text) {
  return '<tr><td style="padding:14px 16px;background:' + IL_C.card + ';border:1px solid ' + IL_C.line + ';border-left:4px solid ' + accent + ';border-radius:6px;">'
    + '<div style="' + IL_F + 'font-size:10px;font-weight:700;letter-spacing:0.6px;text-transform:uppercase;color:' + accent + ';">' + label + '</div>'
    + '<div style="' + IL_F + 'font-size:15px;font-weight:700;color:' + IL_C.ink + ';margin-top:3px;">' + ilEsc_(title) + '</div>'
    + '<div style="' + IL_F + 'font-size:13px;line-height:1.55;color:' + IL_C.body + ';margin-top:4px;">' + text + '</div>'
    + '</td></tr><tr><td style="height:8px;line-height:8px;font-size:0;">&nbsp;</td></tr>';
}

function ilMissedCard_(m, n, t, locked) {
  if (locked) {
    return '<tr><td style="padding:14px 16px;background:' + IL_C.card + ';border:1px solid ' + IL_C.line + ';border-radius:6px;">'
      + '<div style="' + IL_F + 'font-size:13px;line-height:1.5;color:' + IL_C.ink + ';font-weight:600;">' + n + '. ' + ilEsc_(m.q) + '</div>'
      + '<div style="' + IL_F + 'font-size:12px;line-height:1.5;margin-top:8px;color:' + IL_C.red + ';">&#10007; ' + t.yourAnswer + ': <span style="color:' + IL_C.body + ';">' + ilEsc_(m.given) + '</span></div>'
      + '</td></tr><tr><td style="height:8px;line-height:8px;font-size:0;">&nbsp;</td></tr>';
  }
  return '<tr><td style="padding:14px 16px;background:' + IL_C.card + ';border:1px solid ' + IL_C.line + ';border-radius:6px;">'
    + '<div style="' + IL_F + 'font-size:13px;line-height:1.5;color:' + IL_C.ink + ';font-weight:600;">' + n + '. ' + ilEsc_(m.q) + '</div>'
    + '<div style="' + IL_F + 'font-size:12px;line-height:1.5;margin-top:8px;color:' + IL_C.red + ';">&#10007; ' + t.yourAnswer + ': <span style="color:' + IL_C.body + ';">' + ilEsc_(m.given) + '</span></div>'
    + '<div style="' + IL_F + 'font-size:12px;line-height:1.5;margin-top:2px;color:' + IL_C.green + ';font-weight:700;">&#10003; ' + t.rightAnswer + ': ' + ilEsc_(m.correct) + '</div>'
    + (m.why ? '<div style="' + IL_F + 'font-size:12px;line-height:1.55;margin-top:8px;padding:8px 10px;background:' + IL_C.why + ';border-radius:4px;color:' + IL_C.body + ';"><b style="color:' + IL_C.bronze + ';">' + t.why + ':</b> ' + ilEsc_(m.why) + '</div>' : '')
    + '</td></tr><tr><td style="height:8px;line-height:8px;font-size:0;">&nbsp;</td></tr>';
}

function ilLinkedInUrl_(url) { return 'https://www.linkedin.com/sharing/share-offsite/?url=' + encodeURIComponent(url); }

/* opts: { lang, eyebrow, title, subtitle, name, dateText, percent, score, answered, passed, passText, idLabel, idValue,
           threshold, breakdown, missed, stoppedEarly, meaning, verifyUrl (only when a report was issued),
           nextHtml (pathway block, already built), footnote } */
function ilRenderEmail_(o) {
  var t = IL_T[o.lang || 'en'];
  var th = o.threshold || 75;
  var heroColor = o.passed ? '#5c9e3f' : (o.percent >= 60 ? '#c98a1b' : '#b8433a');
  var bd = (o.breakdown || []).slice();
  var passedAreas = bd.filter(function (b) { return b.percent >= th; }).length;

  var head = '<div style="background:' + IL_C.dark + ';background-image:linear-gradient(165deg,' + IL_C.dark + ',' + IL_C.dark2 + ');padding:32px 28px 26px;border-radius:12px 12px 0 0;color:#fff;">'
    + '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;"><tr><td valign="top">' + IL_LOGO_TAG + '</td>'
    + '<td valign="top" align="right" style="text-align:right;"><a href="mailto:' + IL_LINKS.email + '" style="display:inline-block;padding:8px 14px;border:1px solid ' + IL_C.gold + ';border-radius:18px;color:' + IL_C.gold + ';' + IL_F + 'font-size:12px;font-weight:700;text-decoration:none;white-space:nowrap;">&#9993;&nbsp; ' + IL_LINKS.email + '</a></td></tr></table>'
    + '<div style="' + IL_F + 'font-size:11px;letter-spacing:1.2px;text-transform:uppercase;color:' + IL_C.goldLight + ';">' + o.eyebrow + '</div>'
    + '<h1 style="' + IL_F + 'margin:8px 0 4px;font-size:22px;line-height:1.3;color:#fff;">' + o.title + '</h1>'
    + '<div style="' + IL_F + 'font-size:13px;color:' + IL_C.lilac + ';">' + ilEsc_(o.name) + ' &middot; ' + o.dateText + (o.subtitle ? ' &middot; ' + o.subtitle : '') + '</div>'
    + '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;margin-top:22px;"><tr>'
    + '<td width="120" valign="middle"><div style="width:104px;height:104px;border-radius:52px;border:4px solid ' + IL_C.gold + ';text-align:center;' + IL_F + '">'
    + '<div style="font-size:32px;font-weight:800;color:' + IL_C.gold + ';line-height:78px;height:74px;">' + o.percent + '%</div>'
    + '<div style="font-size:10px;color:' + IL_C.lilac + ';line-height:12px;text-transform:uppercase;letter-spacing:0.6px;">' + t.yourScore + '</div></div></td>'
    + '<td valign="middle" style="padding-left:16px;">'
    + '<div style="display:inline-block;padding:6px 14px;border-radius:20px;background:' + heroColor + ';' + IL_F + 'font-weight:700;font-size:12px;letter-spacing:0.5px;color:#fff;">' + o.passText + '</div>'
    + '<div style="' + IL_F + 'font-size:14px;color:#fff;margin-top:10px;">' + t.correctOf(o.score, o.answered) + '</div>'
    + '<div style="' + IL_F + 'font-size:12px;color:' + IL_C.lilac + ';margin-top:4px;">' + o.idLabel + ' <b style="color:#fff;">' + o.idValue + '</b></div>'
    + '</td></tr></table>'
    + ilScoreBar_(o.percent, th, heroColor)
    + '</div>';

  // Three quick stats
  var stat = function (val, label, last) { return '<td width="33%" style="padding:16px 8px;text-align:center;background:' + IL_C.dark2 + ';' + (last ? '' : 'border-right:1px solid ' + IL_C.dark + ';') + '"><div style="' + IL_F + 'font-size:22px;font-weight:800;color:' + IL_C.gold + ';">' + val + '</div><div style="' + IL_F + 'font-size:10px;color:' + IL_C.lilac + ';text-transform:uppercase;letter-spacing:0.8px;margin-top:3px;">' + label + '</div></td>'; };
  var stats = '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:separate;border-radius:8px;overflow:hidden;background:' + IL_C.dark2 + ';border:1px solid ' + IL_C.gold + ';"><tr>'
    + stat(o.score + '/' + o.answered, t.correct) + stat(th + '%', t.passMark) + stat(passedAreas + '/' + bd.length, t.areasPassed, true)
    + '</tr></table>';

  var provisional = o.stoppedEarly ? '<p style="' + IL_F + 'font-size:13px;line-height:1.6;color:' + IL_C.body + ';margin:0 0 16px;padding:12px 14px;background:' + IL_C.why + ';border-left:4px solid ' + IL_C.gold + ';border-radius:4px;">' + t.stopped(o.answered) + '</p>' : '';

  var areas = ilH2_(t.byArea, t.byAreaSub(th))
    + '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">' + bd.map(function (b) { return ilAreaRow_(b, t); }).join('') + '</table>'
    + '<p style="' + IL_F + 'font-size:11px;color:' + IL_C.mute + ';margin:8px 0 0;">' + t.legend + '</p>';

  // Strengths: top areas at/above pass (max 2). Opportunities: weakest areas below pass (max 3).
  var missed = o.missed || [];
  var missedTotal = Math.max(Number(o.missedTotal) || 0, missed.length, (Number(o.answered) || 0) - (Number(o.score) || 0));
  var missedIn = function (cat) { return missed.filter(function (m) { return m.cat === cat; }).length || 0; };
  var strengths = bd.filter(function (b) { return b.percent >= th; }).slice(0, 2);
  var opps = bd.filter(function (b) { return b.percent < th; }).slice(-3).reverse();
  var sw = ilH2_(strengths.length ? t.strengths : t.strongestTitle) + '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">'
    + (strengths.length ? strengths.map(function (b) { return ilCard_(IL_LEVEL_COLOR.mastered, t.levels[ilLevel_(b.percent)] + ' &middot; ' + b.percent + '%', b.cat, t.strengthTip(b)); }).join('')
      : (bd.length ? ilCard_(IL_LEVEL_COLOR[ilLevel_(bd[0].percent)], t.levels[ilLevel_(bd[0].percent)] + ' &middot; ' + bd[0].percent + '%', bd[0].cat, t.strongestTip(bd[0])) : ''))
    + '</table>'
    + ilH2_(t.opportunities) + '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">'
    + (opps.length ? opps.map(function (b) {
        var lv = ilLevel_(b.percent), m = missedIn(b.cat) || (b.total - b.correct);
        return ilCard_(IL_LEVEL_COLOR[lv], t.levels[lv] + ' &middot; ' + b.percent + '%', b.cat, missedIn(b.cat) ? (lv === 'priority' ? t.prioTip(b, missedIn(b.cat)) : t.devTip(b, th, missedIn(b.cat))) : (lv === 'priority' ? t.lockedPrioTip(b) : t.lockedDevTip(b, th)));
      }).join('') : '<tr><td style="' + IL_F + 'font-size:13px;line-height:1.55;color:' + IL_C.body + ';">' + t.noOpp + '</td></tr>')
    + '</table>';

  var meaning = o.meaning ? ilH2_(t.meaning) + '<p style="' + IL_F + 'font-size:13px;line-height:1.65;color:' + IL_C.body + ';margin:0;">' + o.meaning + '</p>' : '';

  // Share
  var isPass = !!(o.passed && o.verifyUrl);
  // A pass shares the candidate's personal result page (score card preview); otherwise the exams page.
  var shareUrl = isPass ? (o.shareUrl || o.verifyUrl) : IL_LINKS.exams;
  var share = '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;margin-top:30px;background:' + IL_C.dark + ';background-image:linear-gradient(135deg,' + IL_C.dark + ',' + IL_C.dark2 + ');border-radius:10px;border:2px solid ' + IL_C.gold + ';"><tr><td style="padding:22px 22px 20px;text-align:center;">'
    + '<div style="' + IL_F + 'font-size:11px;letter-spacing:1.2px;text-transform:uppercase;color:' + IL_C.goldLight + ';">LinkedIn</div>'
    + '<div style="' + IL_F + 'font-size:19px;font-weight:800;color:' + IL_C.gold + ';margin-top:4px;">' + (isPass ? t.shareTitlePass : t.shareTitleFail) + '</div>'
    + '<div style="' + IL_F + 'font-size:13px;line-height:1.55;color:' + IL_C.lilac + ';margin:6px auto 14px;max-width:440px;">' + (isPass ? t.shareTextPass : t.shareTextFail) + '</div>'
    + '<a href="' + ilLinkedInUrl_(shareUrl) + '" style="display:inline-block;margin:4px;padding:12px 22px;border-radius:6px;background:' + IL_C.gold + ';color:#2a1b33;' + IL_F + 'font-size:14px;font-weight:800;text-decoration:none;"><span style="display:inline-block;padding:0 5px;margin-right:8px;background:#2a1b33;color:' + IL_C.gold + ';border-radius:3px;font-size:12px;">in</span>' + t.shareBtn + '</a>'
    + (isPass ? '<a href="' + o.verifyUrl + '" style="display:inline-block;margin:4px;padding:10px 20px;border-radius:6px;border:2px solid ' + IL_C.gold + ';color:' + IL_C.gold + ';' + IL_F + 'font-size:14px;font-weight:700;text-decoration:none;">' + t.verifyBtn + '</a>' : '')
    + '</td></tr></table>';

  var next = o.nextHtml ? ilH2_(t.nextSteps) + o.nextHtml : '';

  // Footer
  var pill = function (href, label) { return '<a href="' + href + '" style="display:inline-block;margin:4px;padding:8px 14px;border:1px solid ' + IL_C.gold + ';border-radius:18px;color:' + IL_C.gold + ';' + IL_F + 'font-size:12px;font-weight:700;text-decoration:none;">' + label + '</a>'; };
  var footer = '<div style="background:' + IL_C.dark + ';padding:26px 24px;border-radius:0 0 12px 12px;text-align:center;">'
    + '<div style="' + IL_F + 'font-size:15px;font-weight:700;color:' + IL_C.gold + ';">' + t.community + '</div>'
    + '<div style="' + IL_F + 'font-size:12px;line-height:1.55;color:' + IL_C.lilac + ';margin:6px auto 12px;max-width:460px;">' + t.communitySub + '</div>'
    + pill('mailto:' + IL_LINKS.email, t.links.email) + pill(IL_LINKS.whatsapp, t.links.whatsapp) + pill(IL_LINKS.telegram, t.links.telegram) + pill(IL_LINKS.linkedin, t.links.linkedin) + pill(IL_LINKS.podcast, t.links.podcast)
    + '<div style="' + IL_F + 'font-size:12px;color:' + IL_C.lilac + ';margin-top:16px;"><a href="' + IL_LINKS.site + '" style="color:#fff;text-decoration:none;font-weight:700;">ingleslegal.com</a> &middot; <a href="mailto:' + IL_LINKS.email + '" style="color:' + IL_C.lilac + ';">' + IL_LINKS.email + '</a></div>'
    + '<div style="' + IL_F + 'font-size:10px;line-height:1.5;color:' + IL_C.mute + ';margin-top:10px;">' + t.footerLine + '<br>' + t.footerWhy + ' <a href="' + IL_LINKS.privacy + '" style="color:' + IL_C.mute + ';">' + t.privacy + '</a></div>'
    + '</div>';

  var open = '<div style="background:' + IL_C.page + ';padding:16px 0;"><div style="max-width:640px;margin:0 auto;color:' + IL_C.ink + ';">';
  var bodyOpen = '<div style="background:' + IL_C.paper + ';padding:26px 26px 30px;border-left:1px solid ' + IL_C.line + ';border-right:1px solid ' + IL_C.line + ';">';
  var foot = (o.footnote ? '<p style="' + IL_F + 'font-size:11px;line-height:1.5;color:' + IL_C.mute + ';margin:24px 0 0;">' + o.footnote + '</p>' : '') + '</div>' + footer + '</div></div>';

  // Inbox preview line (hidden in the email itself).
  var nMiss = (o.missed || []).length;
  var pre = (o.lang === 'es' ? 'Su puntaje: ' + o.percent + '% · ' + o.passText + (nMiss ? ' · ' + nMiss + (nMiss === 1 ? ' pregunta' : ' preguntas') + ' para repasar con la respuesta correcta' : '')
    : 'Your score: ' + o.percent + '% · ' + o.passText + (nMiss ? ' · ' + nMiss + ' question' + (nMiss === 1 ? '' : 's') + ' to review with the correct answers' : ''));
  var preheader = '<div style="display:none;max-height:0;overflow:hidden;opacity:0;font-size:1px;line-height:1px;color:' + IL_C.page + ';">' + ilEsc_(pre) + '&#8203;&nbsp;&#8203;&nbsp;&#8203;&nbsp;&#8203;&nbsp;&#8203;&nbsp;&#8203;&nbsp;&#8203;&nbsp;&#8203;&nbsp;</div>';
  var before = preheader + open + head + bodyOpen + provisional + stats + areas + sw + meaning + share + next;

  // Missed questions: at most IL_EMAIL_MAX_MISSED, picked round-robin from the weakest area first
  // (one per area, then a second per area, and so on), shown grouped by area.
  var review = '';
  if (missed.length) {
    var order = bd.slice().reverse().map(function (b) { return b.cat; });
    missed.forEach(function (m) { if (order.indexOf(m.cat) === -1) order.push(m.cat); });
    var byCat = {};
    order.forEach(function (c) { byCat[c] = missed.filter(function (m) { return m.cat === c; }); });
    var picked = {}, count = 0, round = 0, more = true;
    while (count < IL_EMAIL_MAX_MISSED && more) {
      more = false;
      for (var oi = 0; oi < order.length && count < IL_EMAIL_MAX_MISSED; oi++) {
        var c = order[oi];
        if (byCat[c].length > round) { (picked[c] = picked[c] || []).push(byCat[c][round]); count++; more = true; }
      }
      round++;
    }
    var parts = [], shown = 0, n = 0;
    order.forEach(function (cat) {
      var list = picked[cat] || [];
      if (!list.length) return;
      var grp = '<tr><td style="padding:14px 0 6px;' + IL_F + 'font-size:12px;font-weight:700;letter-spacing:0.5px;text-transform:uppercase;color:' + IL_C.bronze + ';">' + ilEsc_(cat) + ' &middot; ' + list.length + (o.lang === 'es' ? ' de ' : ' of ') + byCat[cat].length + '</td></tr>';
      var groupHtml = '';
      for (var i = 0; i < list.length; i++) { groupHtml += ilMissedCard_(list[i], n + 1, t, false); n++; shown++; }
      parts.push(grp + groupHtml);
    });
    var hidden = missedTotal - shown;
    review = ilH2_(t.review, t.reviewSub(missedTotal, shown))
      + '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">' + parts.join('') + '</table>'
      + (hidden > 0 ? '<p style="' + IL_F + 'font-size:12px;line-height:1.5;color:' + IL_C.body + ';margin:6px 0 0;padding:10px 12px;background:' + IL_C.why + ';border-radius:4px;">' + t.moreOnScreen(hidden) + '</p>' : '');
  } else if (o.score >= o.answered && o.answered > 0) {
    review = ilH2_(t.review) + '<p style="' + IL_F + 'font-size:13px;color:' + IL_C.body + ';margin:0;">' + t.perfect + '</p>';
  }

  return before + review + foot;
}

// Pathway / next-steps block, shared by all exams.
function ilNextBlock_(title, sub, ctaHref, ctaLabel, extraBtn, showPromo) {
  return '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;background:' + IL_C.dark + ';border-radius:8px;"><tr><td style="padding:18px 20px;">'
    + '<div style="' + IL_F + 'font-size:15px;font-weight:700;color:' + IL_C.gold + ';">' + title + '</div>'
    + (sub ? '<div style="' + IL_F + 'font-size:12px;line-height:1.5;color:' + IL_C.lilac + ';margin-top:4px;">' + sub + '</div>' : '')
    + (showPromo ? '<div style="display:inline-block;margin-top:12px;padding:7px 14px;background:#3a2847;border:1px dashed ' + IL_C.gold + ';border-radius:6px;font-family:monospace;font-size:15px;color:' + IL_C.gold + ';font-weight:700;letter-spacing:2px;">' + PROMO_CODE + '</div>' : '')
    + '<div style="margin-top:14px;">' + ilBtn_(ctaHref, ctaLabel, true) + (extraBtn || '') + '</div>'
    + '</td></tr></table>';
}

// Missed questions come from the exam page; keep them small and safe.
function ilCleanMissed_(raw) {
  if (!Array.isArray(raw)) return [];
  return raw.slice(0, 160).map(function (m) {
    return { cat: String(m.cat || '').slice(0, 80), q: String(m.q || '').slice(0, 500), given: String(m.given || '—').slice(0, 300), correct: String(m.correct || '').slice(0, 300), why: String(m.why || '').slice(0, 700) };
  }).filter(function (m) { return m.q && m.correct; });
}

/* ===== RESULTS EMAIL v2: senders ===== */

function ilExamTitle_(tier) { return TIER_NAMES[tier] ? TIER_NAMES[tier] + ' Proficiency Exam' : tier + ' Exam'; }

function sendResultsEmail(data, breakdown, resultId) {
  if (TRANSLATION_EXAMS[data.tier]) { sendTranslationEmail_(data, breakdown, resultId); return; }
  var passed = !!data.passed;
  var reportId = (passed && /^IL-[A-Z0-9]{1,5}-[A-Z2-9]{8}$/.test(String(data.certId || ''))) ? String(data.certId) : '';
  var verifyUrl = IL_EXAM_BASE + 'verify.html' + (reportId ? '?id=' + reportId : '');
  var passText = (passed ? 'PASSED' : 'NOT YET PASSING') + (data.stoppedEarly ? ' (provisional)' : '');
  var answered = data.answered || data.total;
  var threshold = TIER_THRESHOLDS[data.tier] || 75;
  var nextKey = PATHWAY_BY_LABEL[data.tier] || ((data.tier === 'Tier 1' && Number(data.percent) < LAUNCHPAD_BELOW) ? 'launchpad' : TIER_PATHWAY[data.tier]);
  var nextPw = nextKey ? IL_PATHWAYS[nextKey] : null;
  var branchKey = TIER_PATHWAY[data.tier] ? (BRANCH_PATHWAY[data.branchOfLaw] || '') : '';
  var branchPw = branchKey ? IL_PATHWAYS[branchKey] : null;
  var nextTitle = nextPw ? (branchPw ? ('Your pathways: ' + nextPw.name + ' (opens ' + nextPw.month + ') and ' + branchPw.name + ' (opens ' + branchPw.month + ')') : ('The ' + nextPw.name + ' pathway opens in ' + nextPw.month)) : 'Our learning pathways open January to March 2027';
  var nextLink = WAITLIST_URL + (nextKey ? '?pathway=' + nextKey + (branchPw ? ',' + branchKey : '') : '');
  var nextCta = nextPw ? (branchPw ? 'Notify me when they open' : 'Notify me when it opens') : 'Notify me when pathways open';
  var tierNum = TIER_NAMES[data.tier] ? Number(String(data.tier).replace(/\D/g, '')) : 0;
  var extra = '';
  if (tierNum && passed && tierNum < 3) extra = ilBtn_(IL_EXAM_BASE + 'tier-' + (tierNum + 1) + '-exam.html', 'Take the ' + TIER_NAMES['Tier ' + (tierNum + 1)] + ' exam', false);
  else if (!passed && TIER_NAMES[data.tier]) extra = ilBtn_(IL_EXAM_BASE + 'tier-' + tierNum + '-exam.html', 'Retake this exam', false);
  var meaning = TIER_MEANING[data.tier] || (nextPw ? (passed ? ('You met the ' + threshold + '% passing bar for the ' + nextPw.name + ' exam. You already handle the core legal English of this kind of case work, and the pathway builds on it step by step.') : ('This exam measures the legal English used in ' + nextPw.name + ' work. Your area scores show where to focus first, and the pathway covers each of these areas step by step.')) : '');
  var html = ilRenderEmail_({
    lang: 'en', eyebrow: 'Legal English Proficiency Assessment',
    title: ilExamTitle_(data.tier) + lengthSuffix_(data),
    name: data.name || 'Candidate', dateText: 'completed ' + formatDate(data.completedAt),
    percent: data.percent, score: data.score, answered: answered, passed: passed, passText: passText,
    idLabel: reportId ? 'Report ID' : 'Result ID', idValue: reportId || resultId,
    threshold: threshold, breakdown: breakdown, missed: ilCleanMissed_(data.missed), missedTotal: data.missedTotal, stoppedEarly: data.stoppedEarly,
    meaning: meaning, verifyUrl: reportId ? verifyUrl : '', shareUrl: reportId ? IL_SHARE_BASE + 'r/' + reportId : '',
    nextHtml: ilNextBlock_(nextTitle, IL_T.en.promo, nextLink, nextCta, extra, true),
    footnote: reportId ? 'Anyone can check this Proficiency Report on the <a href="' + verifyUrl + '" style="color:#7d7084;">Ingleslegal verify page</a> with Report ID <b>' + reportId + '</b>. Ingleslegal exams are unsupervised online benchmarks of legal English, not an official credential.' : 'Keep this Result ID for your records. Questions? Reply to this email.'
  });
  var strongest = breakdown.length ? breakdown[0] : null, growth = breakdown.length ? breakdown[breakdown.length - 1] : null;
  var subject = 'Your ' + tierName_(data.tier) + ' results: ' + data.percent + '% — ' + (passed ? 'PASSED' : 'Not yet passing') + (data.stoppedEarly ? ' (provisional)' : '');
  var plainText = 'Your ' + tierName_(data.tier) + ' exam results: ' + data.score + '/' + answered + ' (' + data.percent + '%) — ' + passText + (reportId ? '. Report ID: ' + reportId + ' (verify: ' + verifyUrl + ')' : '. Result ID: ' + resultId) + '. Strongest area: ' + (strongest ? strongest.cat : 'n/a') + '. Area of opportunity: ' + (growth ? growth.cat : 'n/a') + '.';
  GmailApp.sendEmail(data.email, subject, plainText, { htmlBody: html, inlineImages: ilInlineImages_(), name: 'Ingleslegal Exams', from: 'exams@ingleslegal.com', replyTo: 'exams@ingleslegal.com' });
}

function sendTranslationEmail_(data, breakdown, resultId) {
  var ex = TRANSLATION_EXAMS[data.tier];
  var passed = !!data.passed;
  var reportId = (passed && /^IL-[A-Z0-9]{1,5}-[A-Z2-9]{8}$/.test(String(data.certId || ''))) ? String(data.certId) : '';
  var verifyUrl = IL_EXAM_BASE + 'verify.html' + (reportId ? '?id=' + reportId : '');
  var answered = data.answered || data.total;
  var threshold = 75;
  var passText = (passed ? 'APROBADO' : 'AÚN NO APROBADO') + (data.stoppedEarly ? ' (provisional)' : '');
  var lengthText = data.length === 'half' ? ' &middot; Medio examen (' + data.total + ' preguntas)' : '';
  if (data.stoppedEarly) lengthText = ' &middot; Detenido (' + answered + ' de ' + data.total + ' preguntas)';
  var pw = IL_PATHWAYS[ex.next];
  var month = MONTHS_ES[pw.month] || pw.month;
  var meaning = passed
    ? 'Superó el ' + threshold + '% en el nivel ' + ex.level + ' de traducción jurídica del español al inglés.' + (ex.nextLevelFile ? ' Ya puede presentar el nivel ' + ex.nextLevelName + '.' : ' Es el nivel más alto de este examen.')
    : 'Este examen mide cómo traduce al inglés la terminología y las expresiones jurídicas que usa en su trabajo. El puntaje por área le muestra qué repasar primero; las preguntas de abajo traen la respuesta correcta y la explicación.';
  var extra = (passed && ex.nextLevelFile) ? ilBtn_(IL_EXAM_BASE + ex.nextLevelFile, 'Presentar el nivel ' + ex.nextLevelName, false)
    : (!passed ? ilBtn_(IL_EXAM_BASE + 'translation/' + ({ 'Básico': 'basico', 'Intermedio': 'intermedio', 'Avanzado': 'avanzado' })[ex.level] + '-exam.html', 'Volver a presentarlo', false) : '');
  var html = ilRenderEmail_({
    lang: 'es', eyebrow: 'Examen de traducción jurídica &middot; Español &rarr; inglés',
    title: 'Nivel ' + ex.level + lengthText,
    name: data.name || 'Candidato', dateText: formatDateEs_(data.completedAt),
    percent: data.percent, score: data.score, answered: answered, passed: passed, passText: passText,
    idLabel: reportId ? 'ID del informe' : 'ID del resultado', idValue: reportId || resultId,
    threshold: threshold, breakdown: breakdown, missed: ilCleanMissed_(data.missed), missedTotal: data.missedTotal, stoppedEarly: data.stoppedEarly,
    meaning: meaning, verifyUrl: reportId ? verifyUrl : '', shareUrl: reportId ? IL_SHARE_BASE + 'r/' + reportId : '',
    nextHtml: ilNextBlock_('La ruta ' + pw.name + ' abre en ' + month, IL_T.es.promo, WAITLIST_URL + '?pathway=' + ex.next, 'Avisarme cuando abra', extra, true),
    footnote: reportId ? 'Cualquier persona puede verificar este Proficiency Report en la <a href="' + verifyUrl + '" style="color:#7d7084;">página de verificación de Ingleslegal</a> con el ID <b>' + reportId + '</b>.' : 'Guarde este ID de resultado para sus registros. ¿Preguntas? Responda a este correo.'
  });
  var strongest = breakdown.length ? breakdown[0] : null, growth = breakdown.length ? breakdown[breakdown.length - 1] : null;
  var subject = 'Sus resultados del examen de traducción (' + ex.level + '): ' + data.percent + '% — ' + (passed ? 'APROBADO' : 'Aún no aprobado') + (data.stoppedEarly ? ' (provisional)' : '');
  var plainText = 'Examen de traducción jurídica, nivel ' + ex.level + ': ' + data.score + '/' + answered + ' (' + data.percent + '%) — ' + passText
    + (reportId ? '. ID del informe: ' + reportId + ' (verificación: ' + verifyUrl + ')' : '. ID del resultado: ' + resultId)
    + '. Área más fuerte: ' + (strongest ? strongest.cat : 'n/d') + '. Área de oportunidad: ' + (growth ? growth.cat : 'n/d') + '.';
  GmailApp.sendEmail(data.email, subject, plainText, { htmlBody: html, inlineImages: ilInlineImages_(), name: 'Ingleslegal Exams', from: 'exams@ingleslegal.com', replyTo: 'exams@ingleslegal.com' });
}

function sendVocabResultsEmail(data, resultId) {
  var passed = Number(data.percent) >= 75;
  var vReportId = (passed && /^IL-[A-Z0-9]{1,5}-[A-Z2-9]{8}$/.test(String(data.certId || ''))) ? String(data.certId) : '';
  var verifyUrl = IL_EXAM_BASE + 'verify.html' + (vReportId ? '?id=' + vReportId : '');
  var categoryLabel = String(data.category || '').replace(/_/g, ' ').replace(/\b\w/g, function (c) { return c.toUpperCase(); });
  var variantLabel = data.variant === 'half' ? 'Half Exam' : String(data.variant || '').indexOf('full') !== -1 ? 'Full Exam' : ('Section ' + data.variant);
  var areas = Array.isArray(data.areas) && data.areas.length ? data.areas.map(function (a) {
    var c = Number(a.correct) || 0, t = Number(a.total) || 0;
    return { cat: String(a.cat || ''), correct: c, total: t, percent: t ? Math.round(c / t * 1000) / 10 : 0 };
  }).filter(function (a) { return a.total; }).sort(function (a, b) { return b.percent - a.percent; })
    : [{ cat: categoryLabel, correct: Number(data.correct) || 0, total: Number(data.total) || 0, percent: Number(data.percent) || 0 }];
  var html = ilRenderEmail_({
    lang: 'en', eyebrow: 'Legal Vocabulary Test', title: categoryLabel + ' &middot; ' + variantLabel,
    name: data.name || 'Candidate', dateText: 'completed ' + formatDate(data.completedAt),
    percent: data.percent, score: data.correct, answered: data.total, passed: passed,
    passText: passed ? 'PASSED' : 'KEEP PRACTICING',
    idLabel: vReportId ? 'Report ID' : 'Result ID', idValue: vReportId || resultId,
    threshold: 75, breakdown: areas, missed: ilCleanMissed_(data.missed), missedTotal: data.missedTotal, stoppedEarly: false,
    meaning: passed ? ('You have a solid command of ' + categoryLabel + ' vocabulary.' + (data.variant === 'half' ? ' Take the Full test in this category to earn your Proficiency Report.' : '')) : ('Vocabulary is the foundation of every proficiency level. Review the questions below, then retake this test or try another category.'),
    verifyUrl: vReportId ? verifyUrl : '', shareUrl: vReportId ? IL_SHARE_BASE + 'r/' + vReportId : '',
    nextHtml: ilNextBlock_('Ready for the next step?', 'Take a proficiency exam (Intermediate, Advanced or Expert) to measure your full legal English and earn a shareable Proficiency Report.', IL_LINKS.exams, 'Choose your next exam', ilBtn_(IL_EXAM_BASE + 'vocabulary/quiz-standalone.html', 'Try another category', false), false),
    footnote: vReportId ? 'Anyone can check this Proficiency Report on the <a href="' + verifyUrl + '" style="color:#7d7084;">Ingleslegal verify page</a> with Report ID <b>' + vReportId + '</b>.' : 'Keep this Result ID for your records. Questions? Reply to this email.'
  });
  var subject = 'Your ' + categoryLabel + ' vocabulary results: ' + data.percent + '%';
  var plainText = 'Your vocabulary test results (' + categoryLabel + ', ' + variantLabel + '): ' + data.correct + '/' + data.total + ' (' + data.percent + '%)' + (vReportId ? '. Report ID: ' + vReportId + ' (verify: ' + verifyUrl + ')' : '. Result ID: ' + resultId) + '.';
  GmailApp.sendEmail(data.email, subject, plainText, { htmlBody: html, inlineImages: ilInlineImages_(), name: 'Ingleslegal Exams', from: 'exams@ingleslegal.com', replyTo: 'exams@ingleslegal.com' });
}


/* ===== PERSONAL SHARE PAGES (share.ingleslegal.com) =====
   The exam page registers each issued report with a random secret token (only its SHA-256 is stored),
   the candidate's choice of how their name appears, and the score by area. The share service reads
   ?share=ID to build the candidate's public result page; ?share=ID&token=... also says whether the
   token matches, so only the candidate's own browser can upload the card image or change the name style. */
function shareTokenHash_(token) {
  token = String(token || '');
  if (!/^[a-f0-9]{24,64}$/.test(token)) return '';
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, token).map(function (b) {
    return ('0' + (b & 255).toString(16)).slice(-2);
  }).join('');
}
function shareStyle_(v) { return v === 'short' || v === 'none' ? v : (v === 'full' ? 'full' : ''); }
function shareSkills_(skills) {
  if (!Array.isArray(skills)) return '';
  var out = skills.slice(0, 12).map(function (k) {
    return { n: String(k && k.n || '').slice(0, 80), p: Math.max(0, Math.min(100, Math.round(Number(k && k.p) * 10) / 10 || 0)) };
  }).filter(function (k) { return k.n; });
  return out.length ? JSON.stringify(out) : '';
}
function shareFindRow_(id) {
  if (!/^IL-[A-Z0-9]{1,5}-[A-Z2-9]{8}$/.test(id)) return 0;
  var sh = certSheet_();
  if (sh.getLastRow() < 2) return 0;
  var hit = sh.getRange(2, 1, sh.getLastRow() - 1, 1).createTextFinder(id).matchEntireCell(true).findNext();
  return hit ? hit.getRow() : 0;
}
function shareName_(data) {
  var id = String(data.id || '').trim().toUpperCase(), style = shareStyle_(data.nameStyle);
  if (!style) return json_({ ok: false, error: 'bad style' });
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var row = shareFindRow_(id);
    if (!row) return json_({ ok: false, error: 'not found' });
    var sh = certSheet_();
    var stored = String(sh.getRange(row, 11).getValue() || '');
    if (!stored || stored !== shareTokenHash_(data.token)) return json_({ ok: false, error: 'bad token' });
    sh.getRange(row, 12).setValue(style);
    return json_({ ok: true });
  } finally {
    lock.releaseLock();
  }
}
function sharePublic_(e) {
  var id = String(e.parameter.share || '').trim().toUpperCase();
  var row = shareFindRow_(id), out = { found: false };
  if (row) {
    var r = certSheet_().getRange(row, 1, 1, CERT_HEADERS.length).getValues()[0];
    // Reports issued before share pages existed have no choice stored: they show first name and initial.
    var style = shareStyle_(r[11]) || 'short';
    var skills = [];
    try { skills = r[12] ? JSON.parse(r[12]) : []; } catch (err) { skills = []; }
    out = {
      found: true, id: r[0], issuedAt: new Date(r[1]).toISOString(),
      name: style === 'full' ? String(r[2]).trim() : (style === 'short' ? maskName_(r[2]) : ''), nameStyle: style,
      exam: r[4], level: r[5], kind: r[6], percent: r[7], correct: r[8], total: r[9], passMark: certPassMark_({}),
      skills: skills, url: r[13] || '', lang: r[14] === 'es' ? 'es' : 'en'
    };
    if (e.parameter.token) out.tokenOk = !!r[10] && String(r[10]) === shareTokenHash_(e.parameter.token);
  }
  return json_(out);
}
