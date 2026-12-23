// Local stand-in for the Bus Comms server, used ONLY to record training video of the real bus app.
// Serves the (read-only) bus-pwa files and answers every /api/* call from invented data.
// Nothing here ever contacts a real server; unknown API calls are logged.
// createFakeServer(pwaDir, { road: true }) also sends a made-up road for Bus 58, so the app shows Bus Comms 2.0
// (road.js) instead of the 1.0 contact list. Without it the app stays on 1.0, as the current videos were filmed.
const http = require('http'), fs = require('fs'), path = require('path');

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };

const FAMILIES = [
  ['fam01', 'Zoe Okafor', 'Grace Okafor', 'Oak Ave'],
  ['fam02', 'Ethan Chen', 'Lily Chen', 'Park Ln'],
  ['fam03', 'Maya Rivera', 'Elena Rivera', 'Maple St'],
  ['fam04', 'Noah Kim', 'Daniel Kim', 'Park Ln'],
  ['fam05', 'Ava Patel', 'Priya Patel', 'Elm Ct'],
  ['fam06', 'Jack Murphy', 'Sean Murphy', 'Oak Ave'],
  ['fam07', 'Sofia Alvarez', 'Marta Alvarez', 'Maple St'],
  ['fam08', 'Ben Cohen', 'Rachel Cohen', 'Elm Ct'],
];

// Bus Comms 2.0: Bus 58's stops in run order (AM time, PM time) and two staff riders. Same shapes as the
// server's busRoad() and STAFF_STOP_TEXTS. Families are named by their contact id.
const STAFF_TEXTS = {
  AM: { five: "We're about 5 minutes from your pickup.", here: "We're at your stop.", late: "We're running late. Thanks for waiting!" },
  PM: { five: "We're about 5 minutes from your drop-off.", late: "We're running late to your stop." },
};
const STAFF = [{ id: 'staff-jordan', name: 'Jordan P.', role: 'Bus Captain', out: '' }, { id: 'staff-casey', name: 'Casey L.', role: 'Bus Buddy', out: '' }];
const STOPS = [
  { id: 'jordan', place: 'Ramapo Ave', am: '7:41', pm: '4:56', staff: [STAFF[0]] },
  { id: 'oak', place: 'Oak Ave', am: '7:48', pm: '4:49' },
  { id: 'park', place: 'Park Ln', am: '7:55', pm: '4:41', staff: [STAFF[1]] },
  { id: 'maple', place: 'Maple St', am: '8:03', pm: '4:33' },
  { id: 'elm', place: 'Elm Ct', am: '8:11', pm: '4:24' },
];
const mins = t => { const [h, m] = t.split(':'); return +h * 60 + +m; };
const roadSide = key => STOPS.map(s => ({ id: s.id, time: s[key], place: s.place, moved: false,
  fams: FAMILIES.filter(f => f[3] === s.place).map(([id, camper]) => ({ id, campers: [camper] })), staff: (s.staff || []).map(x => ({ ...x })) }))
  .sort((a, b) => mins(a.time) - mins(b.time));

function createFakeServer(pwaDir, opts = {}) {
  const state = { failReply: false, sent: {}, staffTexts: [], broadcasts: [], unknown: [], external: 0 };
  const stamp = () => {
    const d = new Date();
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'America/New_York' }) + ' · ' +
      d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'America/New_York' });
  };

  const contacts = () => FAMILIES.map(([id, camper, parent, stop]) => ({
    id, phone: id, noContact: false, parent, parent1: parent, parent1Phone: id, parent1Status: 'active',
    parent2: null, parent2Phone: null, parent2Status: 'na', activeContact: 'Parent1', activeContacts: ['Parent1'],
    campers: [camper], displayName: camper, busStop: stop, unread: 0,
    attendanceCode: null, attendanceSessions: null, childAttendance: [],
    messages: (id === 'fam03' ? [{ dir: 'out', body: 'Good morning! Maya is on the bus and we are heading to camp.', time: 'Jul 14 · 7:52 AM', sender: 'You' }] : [])
      .concat(state.sent[id] || []),
  }));

  const send = (res, code, obj) => { res.writeHead(code, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(obj)); };

  const server = http.createServer((req, res) => {
    const url = new URL(req.url, 'http://x');
    const p = url.pathname;
    let body = '';
    req.on('data', c => (body += c));
    req.on('end', () => {
      if (p.startsWith('/api/') || p.startsWith('/__')) {
        let json = {}; try { json = JSON.parse(body || '{}'); } catch (e) {}
        if (p === '/api/client-config') return send(res, 200, { token: 'practice-token', trainingMode: false });
        if (p === '/api/config') return send(res, 200, {});
        if (p === '/api/contacts') return send(res, 200, {
          busName: 'Bus 58', busNumber: '58', busGroup: 'LOCAL', session: 'Week 3 · Jul 12-16', weekNumber: 3, demoMode: false,
          preparedMessages: { type: 'individual', label: 'On my way (5 min)',
            message: 'Deerkill Bus : On our way to your stop — see you in about 5 minutes!' },
          contacts: contacts(),
          ...(opts.road ? { road: { AM: roadSide('am'), PM: roadSide('pm') }, staffTexts: STAFF_TEXTS } : {}) });
        if (p === '/api/mark-read') return send(res, 200, { success: true });
        if (p === '/api/reply') {
          if (state.failReply) return req.socket.destroy(); // what "no signal" looks like to the app
          const fam = FAMILIES.find(f => f[0] === json.parentPhone);
          if (!fam) return send(res, 404, { success: false, error: 'Family not found' });
          (state.sent[fam[0]] = state.sent[fam[0]] || []).push({ dir: 'out', body: json.body, time: stamp(), sender: 'You' });
          return send(res, 200, { success: true });
        }
        if (p === '/api/prepared/individual') {
          const fam = FAMILIES.find(f => f[0] === json.parentPhone);
          (state.sent[fam[0]] = state.sent[fam[0]] || []).push({ dir: 'out', body: 'Deerkill Bus : On our way to your stop — see you in about 5 minutes!', time: stamp(), sender: 'Counselor' });
          return send(res, 200, { success: true });
        }
        const staffText = /^\/api\/bus\/58\/staff-text$/.test(p) && STAFF.find(x => x.id === json.staffId);
        if (staffText) {
          state.staffTexts.push({ name: staffText.name, kind: json.kind, text: json.text || '' });
          return send(res, 200, { success: true, message: 'Deerkill Bus 58: ' + (json.text || 'staff text') });
        }
        if (p === '/api/broadcast') {
          state.broadcasts.push(json.body);
          FAMILIES.forEach(([id]) => (state.sent[id] = state.sent[id] || []).push({ dir: 'out', body: json.body, time: stamp(), sender: 'Counselor (broadcast)' }));
          return send(res, 200, { success: true, sent: FAMILIES.length, errors: [] });
        }
        if (p.startsWith('/api/gamebox/')) return send(res, 404, { error: 'No Game Box in the video server yet' });
        if (p === '/api/games/proxy') return send(res, 200, { active: false, status: 'closed' });
        if (p === '/api/award' || p === '/api/whatif/cards' || p === '/api/subscribe') return send(res, 200, {});
        state.unknown.push(req.method + ' ' + p);
        return send(res, 200, {});
      }
      const f = path.join(pwaDir, p === '/' || p === '/login' ? 'index.html' : p);
      if (!f.startsWith(pwaDir) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
      res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' });
      res.end(fs.readFileSync(f));
    });
  });
  return { server, state };
}
module.exports = { createFakeServer };
