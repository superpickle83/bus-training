// Stage 8 — completion dashboard for Dennis and Todd.
// Served by a SECOND deployment of this project: Execute as Me · Who has access: Anyone within deerkilldaycamp.com.
// Open it at <that deployment's URL>?view=dashboard.
// Two locks: the deployment only admits camp Google accounts, and the code only admits the emails listed in the
// DASHBOARD_EMAILS script property (comma-separated). On the public API deployment nobody is signed in, so it refuses.

var DASH_DOMAIN = 'deerkilldaycamp.com';
var DASH_HISTORY = 60; // visits shown per person

// Pure (unit-tested offline): is this signed-in email allowed?
function dashAllowed_(email, listProp) {
  var e = String(email || '').trim().toLowerCase();
  if (!e || e.slice(-(DASH_DOMAIN.length + 1)) !== '@' + DASH_DOMAIN) return false;
  var list = String(listProp || '').split(',').map(function (x) { return x.trim().toLowerCase(); }).filter(String);
  return list.indexOf(e) >= 0;
}

function dashUser_() {
  var email = '';
  try { email = Session.getActiveUser().getEmail(); } catch (x) { email = ''; }
  var list = PropertiesService.getScriptProperties().getProperty('DASHBOARD_EMAILS');
  return { email: email, ok: dashAllowed_(email, list), configured: !!list };
}

function dashboardPage_() {
  var u = dashUser_();
  if (!u.ok) {
    var msg = !u.configured ? 'The dashboard is not set up yet (no DASHBOARD_EMAILS script property).'
      : 'This page is only for camp directors. Sign in with an allowed deerkilldaycamp.com Google account.';
    return HtmlService.createHtmlOutput('<p style="font:16px sans-serif;padding:24px">' + msg + '</p>').setTitle('Not available');
  }
  var t = HtmlService.createTemplateFromFile('DashboardPage');
  t.siteBase = String(PropertiesService.getScriptProperties().getProperty('SITE_BASE') || '');
  return t.evaluate().setTitle('Bus Counselor Training · Dashboard')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

function include_(name) { return HtmlService.createHtmlOutputFromFile(name).getContent(); }

function rows_(tab, width) {
  var sh = ss_().getSheetByName(tab);
  if (!sh) return [];
  var n = sh.getLastRow() - 1;
  return n > 0 ? sh.getRange(2, 1, n, width).getValues() : [];
}
function iso_(v) { return v instanceof Date ? v.toISOString() : String(v == null ? '' : v); }

// Pure (unit-tested offline): fold the event log into per-person activity.
// Removed people (active ≠ Yes) are left out entirely.
function dashActivity_(events, activeIds) {
  var out = {};
  events.forEach(function (r) {
    var id = String(r[0]), type = String(r[1]), at = iso_(r[3]);
    if (!activeIds[id] || !at) return;
    var a = out[id] || (out[id] = { firstOpened: '', lastActive: '', lastSignin: '', visits: 0, history: [], missed: {}, practice: {} });
    if (!a.lastActive || at > a.lastActive) a.lastActive = at;
    if (type === 'signin' && (!a.lastSignin || at > a.lastSignin)) a.lastSignin = at;
    if (type === 'open') { a.visits++; if (!a.firstOpened || at < a.firstOpened) a.firstOpened = at; }
    if (type === 'answer') {
      var d = String(r[4]).split(':'); // qid:choice:correct
      if (d[2] === '0') { var k = String(r[2]) + ':' + d[0]; a.missed[k] = (a.missed[k] || 0) + 1; }
    }
    if (type === 'practice') {
      var pd = String(r[4]).split(':'); // drillId:misses:hint:restarts:secs — a repeat run keeps the first try
      var pk = String(r[2]) + ':' + pd[0];
      if (!a.practice[pk]) a.practice[pk] = { misses: Number(pd[1]) || 0, hint: pd[2] === '1', restarts: Number(pd[3]) || 0, secs: Number(pd[4]) || 0 };
    }
    if (type !== 'answer' && type !== 'practice') a.history.push({ at: at, type: type, moduleId: String(r[2] || ''), detail: String(r[4] || '') });
  });
  Object.keys(out).forEach(function (id) {
    out[id].history.sort(function (x, y) { return x.at < y.at ? 1 : -1; });
    out[id].history = out[id].history.slice(0, DASH_HISTORY);
  });
  return out;
}

// Called from the dashboard page. Re-checks access on every call. No emails, phones or hashes leave the server.
function dashboardData() {
  if (!dashUser_().ok) throw new Error('not_allowed');
  var staff = readStaff_().filter(function (s) { return s.active === 'Yes'; });
  var ids = {};
  staff.forEach(function (s) { ids[s.staffId] = true; });
  var names = {};
  staff.forEach(function (s) { names[s.staffId] = s.displayName; });
  var progress = rows_(TRAIN.TAB_PROGRESS, TRAIN.PROGRESS_HEADERS.length)
    .filter(function (r) { return ids[String(r[0])]; })
    .map(function (r) { return { staffId: String(r[0]), moduleId: String(r[1]), step: String(r[2]), status: String(r[3]),
      testedOut: String(r[4]), score: r[5] === '' ? null : Number(r[5]), attempts: Number(r[6]) || 0, completedAt: iso_(r[7]) }; });
  var cfg = readConfig_();
  return {
    now: new Date().toISOString(),
    dueDate: cfg.dueDate,
    newOnly: newOnlyIds_(readSectionRows_()),
    staff: staff.map(function (s) { return { staffId: s.staffId, name: s.displayName, bus: s.bus, path: s.path,
      staffYears: s.staffYears, surveySubmitted: s.surveySubmitted === 'Yes' }; }),
    progress: progress,
    activity: dashActivity_(rows_(TRAIN.TAB_EVENTS, TRAIN.EVENTS_HEADERS.length), ids),
    // Feedback stays anonymous: no times or dates are sent (they could be matched to activity), and only a survey row whose author said Yes to a follow-up carries a name.
    fbModule: rows_(TRAIN.TAB_FB_MODULE, TRAIN.FB_MODULE_HEADERS.length)
      .map(function (r) { return { moduleId: String(r[1]), clear: String(r[2]), comment: String(r[3]) }; }),
    fbSurvey: rows_(TRAIN.TAB_FB_SURVEY, TRAIN.FB_SURVEY_HEADERS.length).map(function (r) {
      return { q1: Number(r[1]), q2: Number(r[2]), q3: String(r[3]), q4: String(r[4]), q5: String(r[5]),
        q6: String(r[6]), q7: String(r[7]), followUp: String(r[8]), name: String(r[8]) === 'Yes' ? (names[String(r[9])] || '') : '' }; }),
    fbCheckin: rows_(TRAIN.TAB_FB_CHECKIN, TRAIN.FB_CHECKIN_HEADERS.length)
      .map(function (r) { return { q1: Number(r[1]), q2: String(r[2]), q3: String(r[3]) }; }),
  };
}
