// Practice-mode environment for the real Bus Comms counselor app (practice/app/bus/index.html).
// The runner inlines this file at the very top of the app's <head>, before any app script runs.
// It answers every server call locally with made-up data, fakes the clock, keeps storage in memory,
// and refuses anything else. Nothing ever leaves the browser: no texts, no camp server, no sheets.
// Read by: practice/app/runner.js. Config arrives as window.__PRACTICE (set just before this file).
(function () {
  'use strict';
  const P = window.__PRACTICE || {};
  const BUS = String(P.bus || '21');
  const tell = (type, data) => { try { window.parent.postMessage({ dkPractice: true, type, data: data || {} }, window.location.origin === 'null' ? '*' : window.location.origin); } catch (e) { /* parent gone */ } };

  // ── Clock: a fixed practice time that keeps ticking ──────────────
  const RealDate = Date;
  const offset = P.clock ? new RealDate(P.clock).getTime() - RealDate.now() : 0;
  class PracticeDate extends RealDate {
    constructor(...a) { if (a.length) super(...a); else super(RealDate.now() + offset); }
    static now() { return RealDate.now() + offset; }
  }
  window.Date = PracticeDate;

  // ── Storage: in memory only, gone when practice ends ─────────────
  function memStore() {
    const m = new Map();
    return {
      getItem: k => (m.has(String(k)) ? m.get(String(k)) : null),
      setItem: (k, v) => { m.set(String(k), String(v)); },
      removeItem: k => { m.delete(String(k)); },
      clear: () => m.clear(),
      key: i => [...m.keys()][i] ?? null,
      get length() { return m.size; },
    };
  }
  for (const name of ['localStorage', 'sessionStorage']) {
    try { Object.defineProperty(window, name, { value: memStore(), configurable: true }); } catch (e) { tell('error', { msg: 'storage shim failed: ' + name }); }
  }
  const GPS_APP = P.app === 'gps';
  if (P.session && GPS_APP) {
    window.localStorage.setItem('dkGpsSession', JSON.stringify({ busNumber: BUS, staffName: 'Practice Counselor', role: 'Counselor',
      staffPhone: '', token: 'practice-gps', date: new Date().toISOString().slice(0, 10) }));
  } else if (P.session) {
    window.localStorage.setItem('dkSession', JSON.stringify({
      busNumber: BUS, staffName: 'Practice Counselor', role: 'Counselor', isAdmin: false,
      loginTime: new Date().toISOString(), loginExpiry: Date.now() + 864e5, token: 'practice', loginKey: 'practice-login' }));
  }
  window.localStorage.setItem('installDismissed', '1');

  // ── Phone features: no push, no service worker, fixed GPS ────────
  const swListeners = [];
  const fakeSW = {
    register: () => Promise.resolve({}),
    ready: new Promise(() => {}),
    addEventListener: (t, fn) => { if (t === 'message') swListeners.push(fn); },
    removeEventListener: () => {},
  };
  try { Object.defineProperty(navigator, 'serviceWorker', { value: fakeSW, configurable: true }); } catch (e) { /* ignore */ }
  try { delete window.PushManager; window.PushManager = undefined; } catch (e) { /* ignore */ }
  const fakePos = { coords: { latitude: 40.9128, longitude: -74.0721, accuracy: 12, heading: null, speed: 0 }, timestamp: Date.now() };
  try {
    Object.defineProperty(navigator, 'geolocation', { configurable: true, value: {
      getCurrentPosition: ok => setTimeout(() => ok(fakePos), 400),
      watchPosition: ok => { setTimeout(() => ok(fakePos), 400); return 1; },
      clearWatch: () => {},
    } });
  } catch (e) { /* ignore */ }
  // The runner calls this to simulate a "Location Requested" notification tap.
  window.__practiceLocationRequest = () => swListeners.forEach(fn => fn({ data: { type: 'trigger-gps-share' } }));

  // ── Map: Leaflet comes from a local copy; its tiles are drawn here instead of fetched from a map server ──
  let realL;
  Object.defineProperty(window, 'L', { configurable: true, get: () => realL, set: v => {
    realL = v;
    if (!v || !v.GridLayer) return;
    const Paper = v.GridLayer.extend({ createTile: function (c) {
      const t = document.createElement('canvas'); t.width = t.height = 256;
      const g = t.getContext('2d'); g.fillStyle = '#F2EFE6'; g.fillRect(0, 0, 256, 256);
      g.strokeStyle = '#FFFFFF'; g.lineWidth = 14;
      const off = ((c.x * 37 + c.y * 11) % 5) * 20;   // simple street grid, steady between tiles
      g.beginPath(); g.moveTo(0, 60 + off); g.lineTo(256, 60 + off); g.moveTo(90 + off, 0); g.lineTo(90 + off, 256); g.stroke();
      g.fillStyle = '#DCEBD3'; g.fillRect(150 - off / 2, 120, 70, 70);
      return t; } });
    v.tileLayer = () => new Paper({ attribution: 'Practice map' });
  } });

  // ── Links that would leave the app: show a practice note instead ──
  document.addEventListener('click', e => {
    const a = e.target.closest && e.target.closest('a[href]');
    if (!a) return;
    const href = a.getAttribute('href') || '';
    if (/^(tel:|sms:|https?:|mailto:)/i.test(href)) {
      e.preventDefault(); e.stopPropagation();
      tell('link', { href, text: (a.textContent || '').trim().slice(0, 60) });
    }
  }, true);
  // Ending a Share My Location session makes no server call, so watch the End Session button.
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('#btnStop');
    if (b && !b.disabled) setTimeout(() => tell('gps:end', {}), 0);
  }, true);
  window.open = (url) => { tell('link', { href: String(url || '') }); return null; };

  // ── Made-up bus ──────────────────────────────────────────────────
  const fam = (n, parent, campers, stop, extra) => Object.assign({
    id: '+1201555' + String(100 + n).padStart(4, '0'), parent, campers, busStop: stop, messages: [] }, extra || {});
  const FAMILIES = [
    fam(1, 'Ana Rivera',   ['Mia Rivera'],            'Maple Ave & 3rd St'),
    fam(2, 'Grace Chen',   ['Leo Chen', 'Ava Chen'],  'Maple Ave & 3rd St'),
    fam(3, 'Daniel Okafor',['Zoe Okafor'],            'Birch Ln (house)', { attendanceCode: 'Abs.', attendanceSessions: 'BOTH' }),
    fam(4, 'Sara Fischer', ['Noah Fischer'],          'Oak Ridge Rd & Elm St'),
    fam(5, 'Raj Patel',    ['Aria Patel'],            'Oak Ridge Rd & Elm St'),
    fam(6, 'Kim Brooks',   ['Eli Brooks'],            'Cedar Ct (house)'),
    fam(7, 'Mark Novak',   ['Lily Novak'],            'Willow St & Park Pl'),
    fam(8, 'Luis Torres',  ['Maya Torres'],           'Willow St & Park Pl'),
  ];
  const MULTI = {
    '70': { stops: ['Newport', 'Hamilton Park', 'PS16'], messages: [
      { id: 'hoboken',  label: 'Entered Hoboken',          message: 'Bus 70 has entered Hoboken!',            stops: ['Newport', 'Hamilton Park', 'PS16'] },
      { id: 'newport',  label: 'Approaching Newport',      message: 'Bus 70 is approaching Newport',          stops: ['Newport', 'Hamilton Park', 'PS16'] },
      { id: 'hamilton', label: 'Heading to Hamilton Park', message: 'Bus 70 is heading to Hamilton Park',     stops: ['Hamilton Park', 'PS16'] },
      { id: 'ps16',     label: 'Heading to PS16',          message: 'Bus 70 is heading to PS16!',             stops: ['PS16'] } ] },
  };
  const ms = MULTI[BUS];
  if (ms) FAMILIES.forEach((f, i) => { f.busStop = ms.stops[i % ms.stops.length]; });
  const threads = { attendance: [], staff: [] };
  (P.seed || []).forEach(s => {
    if (s.thread === 'attendance') threads.attendance.push({ dir: 'in', body: s.body, time: s.time || clockStr(), read: false, sender: 'Attendance' });
    const f = FAMILIES.find(x => x.id === s.family);
    if (f) f.messages.push({ dir: s.dir || 'in', body: s.body, time: s.time || clockStr(), read: s.dir === 'out', sender: s.dir === 'out' ? 'Counselor' : '' });
  });
  function clockStr() { return new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }); }
  const isAM = () => new Date().getHours() < 12;
  const sess = () => (new Date().getHours() < 13 ? 'AM' : 'PM');

  function contactOf(f) {
    const riding = !(f.attendanceCode && (f.attendanceSessions === 'BOTH' || f.attendanceSessions === sess()));
    return {
      id: f.id, phone: f.id, noContact: false, isOverridden: false,
      parent: f.parent, parent1: f.parent, parent1Phone: f.id, parent1Status: 'active',
      parent2: null, parent2Phone: null, parent2Status: 'na',
      activeContact: 'Parent1', activeContacts: ['Parent1'],
      campers: f.campers, displayName: f.campers.join(' & '), busStop: f.busStop,
      messages: f.messages.slice(), unread: f.messages.filter(m => m.dir === 'in' && !m.read).length,
      attendanceCode: riding ? null : f.attendanceCode, attendanceSessions: riding ? null : f.attendanceSessions, childAttendance: [],
    };
  }
  function contactsBody() {
    const list = FAMILIES.map(contactOf).sort((a, b) => b.unread - a.unread);
    const pinned = [];
    if (threads.attendance.length) pinned.push({
      id: 'attendance_' + BUS, phone: 'attendance_' + BUS, noContact: false, isAttendance: true,
      parent: 'Attendance System', parent1: 'Attendance System', parent1Phone: 'attendance_' + BUS, parent1Status: 'active',
      parent2: null, parent2Phone: null, parent2Status: 'na', activeContact: 'Parent1', activeContacts: ['Parent1'],
      campers: ['Attendance Update'], displayName: '📋 Attendance', busStop: null,
      messages: threads.attendance.slice(), unread: threads.attendance.filter(m => !m.read).length,
      attendanceCode: null, attendanceSessions: null, childAttendance: [] });
    return {
      busName: 'Bus ' + BUS, busNumber: BUS, busGroup: ms ? 'MULTI_STOP' : 'BERGEN',
      session: '1st Session · Practice', weekNumber: 2,
      preparedMessages: ms ? { type: 'multistop', locationMessages: ms.messages, stops: ms.stops }
        : { type: 'individual', message: localMsg(), label: isAM() ? 'On my way (5 min)' : 'Heading back (5 min)', variantNote: 'Practice' },
      stops: ms ? ms.stops : null, contacts: [...pinned, ...list], demoMode: false, demoTypeConfigs: null,
      ...roadBody(),
    };
  }
  // ── Bus Comms 2.0 (road.js), only for a task with setup.road ─────
  // Bus 21 gets a made-up road: its stops in order, with two staff riders. Bus 70 gets central stops with
  // the same location texts as Bus Comms 1.0. Same shapes the server sends (busRoad, centralRoad, STAFF_STOP_TEXTS).
  const STAFF_TEXTS = {
    AM: { five: "We're about 5 minutes from your pickup.", here: "We're at your stop.", late: "We're running late. Thanks for waiting!" },
    PM: { five: "We're about 5 minutes from your drop-off.", late: "We're running late to your stop." },
  };
  const STAFF = [{ id: 'staff-jordan', name: 'Jordan P.', role: 'Bus Captain', out: '' }, { id: 'staff-casey', name: 'Casey L.', role: 'Bus Buddy', out: '' }];
  const ROAD_STOPS = [ // AM time, PM time; PM runs the other way
    { id: 'jordan', place: 'Ramapo Ave', am: '7:38', pm: '4:52', staff: [STAFF[0]] },
    { id: 'maple', place: 'Maple Ave & 3rd St', am: '7:46', pm: '4:44' },
    { id: 'birch', place: 'Birch Ln (house)', am: '7:53', pm: '4:37' },
    { id: 'oak', place: 'Oak Ridge Rd & Elm St', am: '7:59', pm: '4:30', staff: [STAFF[1]] },
    { id: 'cedar', place: 'Cedar Ct (house)', am: '8:06', pm: '4:22' },
    { id: 'willow', place: 'Willow St & Park Pl', am: '8:12', pm: '4:15' },
  ];
  const mins = t => { const [h, m] = t.split(':'); return +h * 60 + +m; };
  function roadSide(run) {
    const key = run === 'AM' ? 'am' : 'pm';
    return ROAD_STOPS.map(s => ({ id: s.id, time: s[key], place: s.place, moved: false,
      fams: FAMILIES.filter(f => f.busStop === s.place).map(f => ({ id: f.id, campers: f.campers.slice() })), staff: (s.staff || []).map(x => ({ ...x })) }))
      .sort((a, b) => mins(a.time) - mins(b.time));
  }
  function centralSide(run) {
    const am = run === 'AM', stop = (name, i) => {
      const m = !am && ms.messages.find(x => x.stops[0] === name && x.id !== 'hoboken');
      return { id: 'c-' + i, type: 'stop', name, window: am ? ['7:30-7:45', '7:45-8:00', '8:00-8:15'][i] : '', stops: m ? m.stops.slice() : [name], auto: !!m,
        send: m ? { via: 'location', id: m.id, label: m.label, text: m.message } : null, sent: false, at: '',
        staff: i === 0 ? [{ ...STAFF[1] }] : [],
        ...(am ? {} : { here: { via: 'broadcast', label: "We've arrived", stops: [name],
          text: `Deerkill Bus ${BUS}: We've arrived at ${name}. We hope to see you soon. Please call camp at 845-354-1466 if you'll be delayed.` } }) };
    };
    const h = ms.messages.find(x => x.id === 'hoboken');
    const signs = am || !h ? [] : [{ id: 'c-hoboken', type: 'sign', name: h.label, window: '', stops: h.stops, auto: true,
      send: { via: 'location', id: h.id, label: h.label, text: h.message }, sent: false, at: '' }];
    return [...signs, ...ms.stops.map(stop)];
  }
  const roadBody = () => (!P.road ? {} : ms
    ? { central: { bus: BUS, now: isAM() ? 'AM' : 'PM', multi: true, AM: centralSide('AM'), PM: centralSide('PM') }, staffTexts: STAFF_TEXTS }
    : { road: { AM: roadSide('AM'), PM: roadSide('PM') }, staffTexts: STAFF_TEXTS });
  const localMsg = () => isAM()
    ? `Deerkill Bus ${BUS}: On our way to your stop — see you in about 5 minutes!`
    : `Deerkill Bus ${BUS}: Heading home from camp! We'll be at your stop in about 5 minutes.`;
  const famByPhone = p => FAMILIES.find(f => f.id === p);

  // ── Made-up Bus Games ────────────────────────────────────────────
  const QUESTIONS = (P.games && P.games.questions) || [
    { questionNumber: 1, questionType: 'MC', questionText: 'Which planet is known as the Red Planet?', optionA: 'Venus', optionB: 'Mars', optionC: 'Jupiter', optionD: 'Saturn', correctAnswer: 'B', pointValue: 1 },
    { questionNumber: 2, questionType: 'MC', questionText: 'How many legs does a spider have?', optionA: '6', optionB: '8', optionC: '10', correctAnswer: 'B', pointValue: 1 },
    { questionNumber: 3, questionType: 'MC', questionText: 'What do bees make?', optionA: 'Milk', optionB: 'Honey', optionC: 'Butter', optionD: 'Jam', correctAnswer: 'B', pointValue: 1 },
    { questionNumber: 4, questionType: 'MC', questionText: 'Which is the biggest ocean?', optionA: 'Atlantic', optionB: 'Indian', optionC: 'Arctic', optionD: 'Pacific', correctAnswer: 'D', pointValue: 2 },
  ];
  let submitted = null;
  const gamesLive = () => { const d = new Date(), h = d.getHours() + d.getMinutes() / 60, wd = d.getDay(); return wd >= 2 && wd <= 5 && h >= 8.5 && h < 9.5; };
  const SCORES = [['34', 61, 3], ['21', 54, 4], ['47', 52, 2], ['8', 49, 1], ['62', 45, 2], ['26', 40, 1], ['80', 38, 1]];
  function scoreboard() {
    return SCORES.map(([b, t, s]) => ({ busNumber: b, totalPoints: t + (b === BUS && submitted ? submitted.pointsEarned : 0),
      currentStreak: s, weekPoints: Math.round(t / 4), todayPoints: b === BUS && submitted ? submitted.pointsEarned : 0 }))
      .sort((a, b) => b.totalPoints - a.totalPoints);
  }
  function games(params) {
    switch (params.action) {
      case 'gameStatus': return { active: gamesLive(), activatedAt: null, doublePointsDay: false, isDoublePointsDay: false, puzzleActive: false, puzzleType: '' };
      case 'getQuestions': return gamesLive() || submitted ? { available: true, questions: QUESTIONS } : { available: false };
      case 'submitAnswers': {
        if (submitted) return { success: false, reason: 'already_submitted' };
        const mc = (params.answers || []).filter(a => a.questionType === 'MC');
        const right = mc.filter(a => a.answerSubmitted === a.correctAnswer);
        const pts = right.reduce((s, a) => s + Number(a.pointValue || 1), 0);
        submitted = { success: true, mcCorrect: right.length, mcWrong: mc.length - right.length, freeCount: 0,
          participationBonus: 2, speedBonus: 0, pointsEarned: pts + 2, isDoublePoints: false, celebrations: [] };
        tell('games:submit', { correct: right.length, total: mc.length, blanks: mc.filter(a => !a.answerSubmitted).length });
        return submitted;
      }
      case 'getScoreboard': return scoreboard();
      case 'getAnswers': {
        const ok = !!submitted;
        tell('games:answers', { available: ok });
        return ok ? { available: true, answers: QUESTIONS.map(q => ({ questionNumber: q.questionNumber, correctAnswer: q.correctAnswer,
          correctAnswerText: q.correctAnswer + '. ' + (q['option' + q.correctAnswer] || '') })) } : { available: false, reason: 'not_submitted' };
      }
      default: return null;
    }
  }

  // Card fixture rows → the shape /api/whatif/cards sends (same steps as parseWhatifCards in server.js).
  const DOORS = ['urgent', 'kids', 'fun'];
  function whatifCards(rows) {
    return rows.filter(r => DOORS.includes(String(r.door || '').toLowerCase()) && r.title && r.step_1).map(r => ({
      id: String(r.id).toLowerCase(), door: String(r.door).toLowerCase(), sort: Number.isFinite(+r.sort) ? +r.sort : 99, title: r.title,
      ages: ['All', 'Younger', 'Older', 'Mixed'].includes(r.ages) ? r.ages : 'All',
      callCamp: String(r.call_camp || '').toUpperCase() === 'Y' || r.call_camp === true,
      nurse: String(r.nurse_rule || '').toUpperCase() === 'Y' || r.nurse_rule === true,
      steps: [r.step_1, r.step_2, r.step_3].filter(Boolean),
      icons: String(r.step_icons || '').split(',').slice(0, 3).map(x => x.trim().toLowerCase()),
      deeper: r.deeper || '', thanks: r.thank_you || '', search: String(r.search_words || '').toLowerCase(), visual: r.visual || '',
    })).sort((a, b) => (DOORS.indexOf(a.door) - DOORS.indexOf(b.door)) || (a.sort - b.sort));
  }

  // ── Fake server ──────────────────────────────────────────────────
  const json = (body, status) => Promise.resolve(new Response(body === null ? null : JSON.stringify(body),
    { status: status || 200, headers: { 'Content-Type': 'application/json' } }));
  const failOnce = new Set(P.failOnce || []);
  const realFetch = window.fetch.bind(window);
  window.fetch = function (input, opts) {
    const url = typeof input === 'string' ? input : (input && input.url) || '';
    const method = ((opts && opts.method) || 'GET').toUpperCase();
    let body = {};
    try { body = opts && opts.body ? JSON.parse(opts.body) : {}; } catch (e) { body = {}; }
    const u = new URL(url, 'https://practice.invalid');
    const path = u.pathname, q = Object.fromEntries(u.searchParams);
    // Only the app's own relative API paths are answered; any absolute URL is refused.
    const local = url.startsWith('/') && !url.startsWith('//');
    if (local && failOnce.has(path)) {
      failOnce.delete(path); tell('offline', { path });
      return Promise.reject(new TypeError('Failed to fetch'));
    }
    if (local) {
      if (path === '/api/client-config') return json({ token: 'practice', vapidPublicKey: '', gamesApiUrl: 'practice', demoMode: false, trainingMode: false, bus71Active: false });
      if (path === '/api/config') return json({ scriptUrl: '' });
      if (path === '/api/staff/login') {
        const pin = String(body.pin || '');
        const ok = String(body.busNumber) === BUS && pin === (P.pin || '1234' + BUS.padStart(2, '0'));
        tell('login', { ok });
        if (!ok) return json({ error: 'PIN not recognized' }, 401);
        return json({ success: true, session: { busNumber: BUS, staffName: 'Practice Counselor', staffPhone: '', role: 'Counselor', isAdmin: false, loginTime: new Date().toISOString(), token: 'practice', loginKey: 'practice-login' } });
      }
      if (path === '/api/contacts') return json(contactsBody());
      if (path === '/api/mark-read') {
        const p = String(body.parentPhone || '');
        if (p === 'attendance_' + BUS) threads.attendance.forEach(m => { m.read = true; });
        const f = famByPhone(p); if (f) f.messages.forEach(m => { m.read = true; });
        tell('open', { thread: p, attendance: p === 'attendance_' + BUS, family: f ? f.campers.join(' & ') : null });
        return json({ success: true });
      }
      if (path === '/api/reply') {
        const f = famByPhone(String(body.parentPhone || ''));
        if (!f || !body.body) return json({ error: 'Missing required fields' }, 400);
        f.messages.push({ dir: 'out', body: String(body.body), time: clockStr(), read: true, sender: 'Counselor' });
        tell('reply', { family: f.campers.join(' & '), phone: f.id, body: String(body.body) });
        return json({ success: true, sid: 'SMpractice', sids: ['SMpractice'] });
      }
      if (path === '/api/prepared/individual') {
        const f = famByPhone(String(body.parentPhone || ''));
        if (!f) return json({ error: 'Family not found in roster' }, 404);
        const m = localMsg(); f.messages.push({ dir: 'out', body: m, time: clockStr(), read: true, sender: 'Counselor' });
        tell('quick', { family: f.campers.join(' & '), phone: f.id });
        return json({ success: true, sid: 'SMpractice', sids: ['SMpractice'], message: m });
      }
      if (path === '/api/broadcast') {
        if (!body.body) return json({ error: 'Missing fields' }, 400);
        const stops = Array.isArray(body.stops) ? body.stops.map(String) : null;
        const to = stops ? FAMILIES.filter(f => stops.includes(f.busStop)) : FAMILIES;
        to.forEach(f => f.messages.push({ dir: 'out', body: String(body.body), time: clockStr(), read: true, sender: 'Counselor (broadcast)' }));
        tell('broadcast', { body: String(body.body), sent: to.length, stops: stops ? stops.slice().sort().join('|') : '' });
        return json({ success: true, sent: to.length, errors: [] });
      }
      if (path === '/api/bus/all-done') {
        if (new Date().getHours() < 12) { tell('alldone', { ok: false, early: true }); return json({ error: 'All Done is for the afternoon drop-off — available after 12 PM.' }, 400); }
        if (window.__allDone) { tell('alldone', { ok: true, again: true }); return json({ success: true, alreadyDone: true, time: window.__allDone }); }
        window.__allDone = clockStr(); tell('alldone', { ok: true });
        return json({ success: true, alreadyDone: false, time: window.__allDone });
      }
      const staffText = /^\/api\/bus\/([^/]+)\/staff-text$/.exec(path);
      if (staffText) {
        const who = STAFF.find(x => x.id === body.staffId), run = sess();
        const words = body.kind === 'own' ? String(body.text || '').replace(/\s+/g, ' ').trim() : (STAFF_TEXTS[run][body.kind] || '');
        if (!who || staffText[1] !== BUS) return json({ error: "Not sent. They aren't riding this bus on this run." }, 404);
        if (!words) return json({ error: 'Not sent. Type a message first.' }, 400);
        tell('staff', { name: who.name, kind: String(body.kind || ''), own: body.kind === 'own' });
        return json({ success: true, message: `Deerkill Bus ${BUS}: ${words}` });
      }
      const loc = /^\/api\/bus\/([^/]+)\/location$/.exec(path);
      if (loc) {
        const m = ms && ms.messages.find(x => x.id === body.messageId);
        if (!m || loc[1] !== BUS) return json({ error: 'Unknown message ID' }, 400);
        const to = FAMILIES.filter(f => m.stops.includes(f.busStop));
        to.forEach(f => f.messages.push({ dir: 'out', body: m.message, time: clockStr(), read: true, sender: 'Counselor' }));
        tell('location', { id: m.id, sent: to.length });
        return json({ success: true, sent: to.length, message: m.message, stops: m.stops, errors: [] });
      }
      if (path === '/api/gps/token') {
        const pin = String(body.pin || '');
        const ok = pin === (P.pin || '1234' + BUS.padStart(2, '0'));
        tell('login', { ok, app: 'gps' });
        if (!ok) return json({ error: 'PIN not recognized' }, 401);
        return json({ token: 'practice-gps', session: { busNumber: BUS, staffName: 'Practice Counselor', staffPhone: '', role: 'Counselor', isAdmin: false, loginTime: new Date().toISOString(), token: 'practice-gps' } });
      }
      if (path === '/api/gps/ping') {
        tell('gps', { lat: body.lat, lon: body.lon, manual: Number(body.accuracy) === 0, app: GPS_APP ? 'gps' : 'bus' });
        return json({ success: true });
      }
      if (path === '/api/subscribe') return json({ success: true });
      if (path.startsWith('/api/gamebox/')) return json({ error: 'Game Box is not in practice mode yet' }, 404); // the app shows no games
      if (path === '/api/award') return json({ award: null });
      if (path === '/api/games/checkin') return json({ ok: true });
      if (path === '/api/games/proxy') {
        const r = games(method === 'GET' ? q : body);
        return r === null ? json({ error: 'Action not permitted for this token' }, 403) : json(r);
      }
      if (path === '/api/whatif/cards') return realFetch(P.whatifCards || '../whatif-cards.json').then(r => r.json()).then(d => json({ version: 'practice', cards: whatifCards(d.cards || []), settings: d.settings || {} }));
      if (path === '/api/whatif/open') { tell('whatif:open', { id: body.id || body.cardId || '' }); return json(null, 204); }
    }
    // Same-site static files the app loads itself (relative paths resolve under practice/app/bus/).
    if (!local && !/^[a-z]+:/i.test(url)) return realFetch(input, opts);
    tell('refused', { url: url.slice(0, 120), method });
    return Promise.reject(new TypeError('Practice mode: request blocked'));
  };
  tell('shim', { ok: true });
})();
