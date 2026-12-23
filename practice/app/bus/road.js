// road.js: the "road" screen for the bus app. First slice, demo Bus 58 only.
// index.html decides who gets it (roadWanted) and loads this file on demand, so no other
// bus downloads or runs any of it. It sits on top of Bus Comms 1.0 and reuses the app's
// own state and endpoints: allContacts, busData, API_KEY, _quickLocks, loadContacts().
// If this file fails to load, the counselor simply keeps Bus Comms 1.0.
(() => {
  'use strict';

  // ── MADE-UP STOPS ───────────────────────────────────────
  // Real stops will come from the server. Jake and Sophie Miller and Emma Chen are the demo
  // families on the server, so texts to them use the real send path. Every family in EXTRA
  // exists only in this file: texts to them are pretend and never leave the phone.
  const STOPS = [
    { id: 'park',  am: ['Park Ave', '7:44'],     pm: ['Park Ave', '5:36'],     staff: ['Jordan P.', 'Bus Captain'] },
    { id: 'maple', am: ['Maple Ave', '7:52'],    pm: ['Maple Ave', '5:22'],    campers: ['Jake Miller', 'Sophie Miller'] },
    { id: 'elm',   am: ['Elm St', '7:57'],       pm: ['Elm St', '5:17'],       staff: ['Casey L.', 'Bus Buddy'] },
    { id: 'oak',   am: ['Oak Ridge Rd', '8:04'], pm: ['Oak Ridge Rd', '5:10'], campers: ['Emma Chen'] },
    { id: 'cedar', am: ['Cedar Ct', '8:14'],     pm: ['Spruce St', '4:38'],    campers: ['Ruby Haddad'] },
    { id: 'birch', am: ['Birch Ln', '8:22'],     pm: ['Birch Ln', '4:45'],     campers: ['Noah Fischer'] },
    { id: 'hill',  am: ['Hill Rd', '8:29'],      pm: ['Hill Rd', '4:52'],      campers: ['Aria Patel', 'Eli Brooks'] },
    { id: 'pine',  am: ['Pine St', '8:34'],      pm: ['Pine St', '4:59'],      campers: ['Zoe Okafor'] },
    { id: 'lake',  am: ['Lake Dr', '8:46'],      pm: ['Lake Dr', '4:31'],      campers: ['Sam Lindqvist'] },
    { id: 'mill',  am: ['Mill Rd', '8:50'],      pm: ['Mill Rd', '4:24'],      campers: ['Ines Moreau'] },
    { id: 'glen',  am: ['Glen Rd', '8:54'],      pm: ['Glen Rd', '4:20'],      staff: ['Riley M.', 'Group Counselor'], out: 'Absent' },
    { id: 'river', am: ['River Rd', '8:58'],     pm: ['River Rd', '5:28'],     campers: ['Theo Banks'] },
  ];
  const EXTRA = [
    ['Ruby Haddad', 'Lena Haddad'], ['Noah Fischer', 'Sara Fischer'], ['Aria Patel', 'Raj Patel'],
    ['Eli Brooks', 'Kim Brooks'], ['Zoe Okafor', 'Tola Okafor', 'Abs.'], ['Sam Lindqvist', 'Erik Lindqvist', 'Drop Off'],
    ['Ines Moreau', 'Paul Moreau'], ['Theo Banks', 'Dana Banks'],
  ].map(([camper, parent, code], i) => ({
    phone: `pretend-${i + 1}`, campers: [camper], parent, messages: [], pretend: true, code: code || '',
  }));

  const UNDO_SEC = 4;
  const ICON = {
    horn: 'M4 10v4h4l7 5V5L8 10zM18.5 9a4 4 0 0 1 0 6', att: 'M9 12l2 2 4-5M5 4h14v16H5z',
    game: 'M8 4h8v6a4 4 0 0 1-8 0zM8 6H4c0 3 2 4 4 4M16 6h4c0 3-2 4-4 4M12 14v5M8 20h8',
    what: 'M9 9a3 3 0 1 1 4 3c-1 .4-1 1-1 2M12 17h.01M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z',
    camp: 'M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2',
    find: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM16 16l5 5', back: 'M15 5l-7 7 7 7', menu: 'M4 6.5h16M4 12h16M4 17.5h16',
  };
  const BUS = '<svg class="rd-bus" width="48" height="92" viewBox="0 0 48 92" aria-hidden="true"><g fill="#0B0711"><rect x="1" y="16" width="5" height="14" rx="2"/><rect x="42" y="16" width="5" height="14" rx="2"/><rect x="1" y="64" width="5" height="14" rx="2"/><rect x="42" y="64" width="5" height="14" rx="2"/></g><rect x="4" y="2" width="40" height="88" rx="9" fill="#FFB52E"/><rect x="9" y="7" width="30" height="11" rx="3" fill="#241B30"/><rect x="12" y="26" width="24" height="46" rx="4" fill="#FFD27A"/><rect x="9" y="80" width="30" height="5" rx="2" fill="#241B30"/></svg>';

  const CSS = `
@font-face{font-family:Overpass;src:url(/fonts/overpass.woff2) format('woff2');font-weight:100 900;font-display:swap}
@font-face{font-family:Doto;src:url(/fonts/doto.woff2) format('woff2');font-weight:900;font-display:swap}
#road{position:fixed;inset:0;z-index:120;background:#120C1C;font-family:Overpass,system-ui,sans-serif;font-weight:500;font-size:17px;line-height:1.3;color:#1F1330}
#road[hidden]{display:none}
#road *{box-sizing:border-box}
#road .rd-in{height:100%;max-width:480px;margin:0 auto;display:flex;flex-direction:column;overflow:hidden;background:var(--rbg);color:var(--rink)}
#road.am{--rbg:#F9B233;--rink:#1F1330}#road.pm{--rbg:#3A1D63;--rink:#fff}
#road button,#road input,#road textarea{font:inherit;color:inherit;letter-spacing:normal}
#road button,#road a{cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
#road button{border:0;background:none;text-align:left;padding:0;margin:0}
#road a{color:inherit;text-decoration:none}
#road h1,#road h2,#road p{margin:0}
#road svg.i{flex:none;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}
#road :focus-visible{outline:4px solid #2F7DE1;outline-offset:-4px}
.rd-sign{flex:none;background:#120C1C;color:#fff;display:flex;align-items:center;gap:12px;min-height:94px;padding:calc(8px + env(safe-area-inset-top)) 10px 8px 14px}
.rd-num{font-family:Doto,Overpass,monospace;font-weight:900;color:#FFB52E;line-height:1;font-size:54px;letter-spacing:-2px}
.rd-msg{flex:1;min-width:0;border-left:2px solid #4A3D5C;padding-left:12px}
.rd-msg b{display:block;font-size:23px;line-height:1.08;font-weight:900;color:#FFB52E}
.rd-msg span{display:block;font-size:15px;padding-top:4px;color:#E9E1F2;line-height:1.25}
#road .rd-act{min-height:52px;padding:0 15px;border-radius:12px;background:#FFB52E;color:#120C1C;font-weight:900;flex:none}
.rd-train{flex:none;background:#0B5D3B;color:#fff;font-weight:700;font-size:15px;text-align:center;padding:6px 12px}
.rd-main{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;position:relative}
.rd-row{display:grid;grid-template-columns:72px minmax(0,1fr)}
.rd-tar{position:relative;background:#241B30}
.rd-tar i{position:absolute;left:34px;top:0;bottom:0;width:4px;background:repeating-linear-gradient(#F3EDE0 0 18px,transparent 18px 36px)}
.rd-dot{position:absolute;left:24px;top:24px;width:24px;height:24px;border-radius:50%;background:#FFB52E;border:5px solid #241B30;box-shadow:0 0 0 3px #FFB52E}
.rd-dot.s{background:#CFE8FF;box-shadow:0 0 0 3px #CFE8FF}
.rd-bus{position:absolute;left:12px;top:8px}
.rd-bus.down{animation:rdDown .45s cubic-bezier(.2,.8,.3,1)}.rd-bus.up{animation:rdUp .45s cubic-bezier(.2,.8,.3,1)}
@keyframes rdDown{from{transform:translateY(-64px)}to{transform:none}}@keyframes rdUp{from{transform:translateY(64px)}to{transform:none}}
@media (prefers-reduced-motion:reduce){.rd-bus.down,.rd-bus.up{animation:none}}
.rd-cell{padding:6px 12px 8px 14px;min-width:0}
.rd-tools{flex:none;display:flex;gap:8px;padding:8px 12px;background:#120C1C;color:#fff}
.rd-tools[hidden]{display:none}
#road .rd-tools button{min-height:48px;padding:0 12px;font-weight:700;display:flex;align-items:center;justify-content:center;gap:9px;border-radius:12px;background:#34284A}
#road .rd-tools .g{flex:1;justify-content:flex-start}
#road .rd-tools input{flex:1;min-width:0;height:48px;padding:0 14px;border:0;border-radius:12px}
.rd-stag{display:inline-block;background:#0B3A66;color:#fff;font-size:13px;font-weight:900;line-height:1;border-radius:5px;padding:5px 7px 4px;margin-right:8px;vertical-align:3px}
#road .rd-stop{width:100%;min-height:60px;border-radius:14px;display:flex;align-items:center;gap:10px}
#road .rd-stop.s{background:#CFE8FF;color:#0B3A66;padding:9px 12px}
.rd-stop .n{display:block;font-size:20px;font-weight:900;line-height:1.15;overflow-wrap:anywhere}
.rd-stop .t{font-weight:700;font-size:17px;font-variant-numeric:tabular-nums;text-align:right;max-width:98px}
.rd-stop .b{flex:1;min-width:0}.rd-stop .u{font-size:16px}
.rd-no{display:inline-block;background:#1A1426;color:#fff;font-size:13px;font-weight:900;line-height:1;border-radius:5px;padding:5px 7px 4px;margin-right:8px;white-space:nowrap;vertical-align:2px}
#road .rd-stop.off{background:#E3E1E6;color:#3B3644;padding:9px 12px;box-shadow:inset 0 0 0 2.5px #6B6574}
.rd-stop.off .u{display:block;padding-top:5px;font-weight:700}
.off .n,.rd-fam .x{text-decoration:line-through;text-decoration-thickness:2.5px}
.rd-dot.o{background:#241B30;border-color:#241B30;box-shadow:0 0 0 3px #CFC9D8}
.rd-dot.o::after{content:'';position:absolute;left:-2px;right:-2px;top:5px;height:4px;background:#CFC9D8;transform:rotate(-45deg)}
#road .rd-fam.no{background:#E3E1E6;color:#3B3644;border-radius:10px;padding:8px 10px;margin:6px 0;border:0;box-shadow:inset 0 0 0 2px #6B6574}
#road .rd-fam.no .p{color:#3B3644}
.rd-out{display:block;padding:4px 0 5px;font-size:15.5px;font-weight:700;color:#3B3644}
.rd-card.off{--hc:#3B3644}
.rd-card{background:#fff;color:#1A1426;border-radius:18px;box-shadow:inset 0 0 0 4px #fff,inset 0 0 0 7px var(--hc);padding:18px 16px 16px;--hc:#462770}
.rd-card.s{--hc:#0B3A66}
.rd-card h2{font-size:26px;font-weight:900;line-height:1.1;color:var(--hc);overflow-wrap:anywhere}
.rd-sub{font-size:16px;padding-top:3px;display:flex;justify-content:space-between;gap:8px}.rd-sub b{font-weight:900;white-space:nowrap}
.rd-fams{padding:8px 0 12px}
#road .rd-fam{width:100%;min-height:60px;display:flex;align-items:center;gap:8px;border-bottom:1.5px solid #DDD5E8}
.rd-fam .b{flex:1;min-width:0}.rd-fam .k{display:block;font-size:18.5px;font-weight:700;overflow-wrap:anywhere}.rd-fam .p{font-size:15.5px;color:#544A63}
.rd-fam .g{font-size:15.5px;font-weight:700;color:#0B5D3B;text-align:right;max-width:104px}.rd-fam .g.w{color:#A32A00}
.rd-err{background:#FDE7DF;color:#7A1F00;border-radius:10px;padding:10px 12px;font-size:16px;font-weight:700;margin-bottom:10px}
#road .rd-big{min-height:60px;width:100%;border-radius:14px;display:flex;align-items:center;justify-content:center;gap:10px;font-size:19px;font-weight:900;padding:8px 14px;text-align:center;background:#462770;color:#fff}
#road .rd-big.gold{background:#FFB52E;color:#1F1330}#road .rd-big.line{background:none;color:inherit;box-shadow:inset 0 0 0 2.5px currentColor}
#road .rd-big:disabled{background:#DDD6E6;color:#544A63;cursor:default}
#road .rd-pin{width:100%;min-height:54px;border-radius:12px;background:#fff;color:#1F1330;padding:9px 14px;display:flex;align-items:center;gap:10px}
.rd-pin b{display:block;font-weight:900}.rd-pin span.x{font-size:15.5px;color:#544A63;display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#road .rd-done{min-height:76px;background:#0B5D3B;color:#fff;box-shadow:inset 0 0 0 3px #0B5D3B,inset 0 0 0 5px #fff;font-size:24px}
#road .rd-fld{width:100%;border:2.5px solid #241B30;border-radius:14px;background:#fff;color:#1A1A1A;padding:13px 14px;font-size:17px;resize:none;display:block}
.rd-v{min-height:100%;padding:6px 16px 20px;display:flex;flex-direction:column;background:#fff;color:#1F1330}
.rd-v.pur{background:#462770;color:#fff}.rd-v.grn{background:#0B5D3B;color:#fff}.rd-v.gld{background:#FFB52E}
#road .rd-back{min-height:48px;display:flex;align-items:center;gap:6px;font-weight:700;align-self:flex-start;padding-right:14px}
.rd-v h1{font-size:36px;line-height:1.08;font-weight:900;padding:6px 0;overflow-wrap:anywhere}
.rd-v .lead{font-size:17.5px;padding-bottom:8px}
.rd-q{font-size:23px;font-weight:700;line-height:1.25;padding:14px 0 18px!important}
.rd-bub{background:#462770;color:#fff;border-radius:14px;padding:13px 15px;font-size:18px;overflow-wrap:anywhere}
.rd-bub.in{background:#E4DAF2;color:#1F1330}.rd-at{font-size:15px;padding:4px 0 8px!important}
.rd-list{display:flex;flex-direction:column;gap:10px;padding:8px 0}
#road .rd-li{min-height:66px;width:100%;border-radius:14px;padding:11px 16px;background:#E4DAF2;color:#1F1330;display:block}
#road .gld .rd-li{background:#fff}#road .rd-li.dark,#road .gld .rd-li.dark{background:#1F1330;color:#fff}#road .pur .rd-li{background:#5B3A86;color:#fff}
.rd-li b{display:block;font-size:20px;font-weight:900;line-height:1.2}.rd-li span{font-size:16px}
#road .rd-hwy{width:100%;min-height:64px;border-radius:12px;background:#0B5D3B;color:#fff;box-shadow:inset 0 0 0 3px #0B5D3B,inset 0 0 0 5px #fff;padding:12px 16px;display:flex;align-items:center;gap:10px}
.rd-hwy .b{flex:1;min-width:0}.rd-hwy b{display:block;font-size:19px;font-weight:900;line-height:1.15;overflow-wrap:anywhere}.rd-hwy .b span{font-size:15px}.rd-hwy .n{font-weight:900;white-space:nowrap}
#road .rd-hwy:disabled{cursor:default}#road .rd-hwy.told{background:#E3E1E6;color:#3B3644;box-shadow:inset 0 0 0 2.5px #6B6574}
.rd-dash{flex:none;background:#120C1C;color:#fff;display:flex;gap:5px;padding:8px 8px calc(12px + env(safe-area-inset-bottom))}
#road .rd-dash>*{flex:1 1 66px;min-width:0;min-height:66px;border-radius:14px;background:#34284A;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;font-size:14px;font-weight:700;text-align:center}
#road .rd-dash>.w{flex-basis:84px}#road .rd-dash>.on{background:#FFB52E;color:#1F1330}
#road .rd-tabs{display:flex;gap:6px;padding:8px 0 4px}#road .rd-tabs button{flex:1;min-height:46px;text-align:center;border-radius:23px;font-weight:700;background:#43365A;color:#fff}
#road .rd-tabs button[aria-pressed=true]{background:#fff;color:#1F1330}
.rd-v.drk{background:#241B30;color:#fff}.rd-v.drk h1{font-size:30px}
.rd-tiles{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;padding:12px 0}
#road .rd-tiles button{border-radius:18px;padding:12px 14px;min-height:118px;display:flex;flex-direction:column;justify-content:space-between;gap:8px;color:#1F1330}
.rd-tiles b{font-size:18px;font-weight:900}.rd-tiles span{font-size:21px;font-weight:900;line-height:1.12;overflow-wrap:anywhere}
#road .rd-tiles button:nth-child(1){background:#fff}#road .rd-tiles button:nth-child(2){background:#FFB52E}#road .rd-tiles button:nth-child(3){background:#C9A9F5}#road .rd-tiles button:nth-child(4){background:#FF8A5C}
#road .rd-tiles button:last-child:nth-child(odd){grid-column:span 2}
#road .rd-tiles button[aria-pressed=true]{box-shadow:inset 0 0 0 7px #241B30,0 0 0 4px #fff}
.rd-note{border-radius:12px;background:#43365A;padding:11px 14px;margin:8px 0;font-size:16.5px;overflow-wrap:anywhere}.rd-note.dbl{background:#FFB52E;color:#1F1330;font-weight:900}
.rd-pts{display:flex;justify-content:space-between;gap:10px;padding:9px 0;border-bottom:1.5px solid #4A3D5C}.rd-pts b{font-weight:900}.rd-pts.tot{border:0;font-size:22px;font-weight:900;color:#FFB52E}
.rd-sc{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums}.rd-sc th{font-size:14px;font-weight:700;color:#CFC3DE;text-align:right;padding:6px 8px}.rd-sc td{text-align:right;padding:12px 8px;border-top:1.5px solid #4A3D5C;font-size:18px}
.rd-sc :is(th,td):nth-child(-n+2){text-align:left}.rd-sc td:nth-child(2),.rd-sc td:nth-child(3){font-weight:900}.rd-sc tr.me td{background:#FFB52E;color:#1F1330}
.rd-wg{display:grid;gap:6px;justify-content:center;padding:6px 0 12px}.rd-wg div{display:flex;gap:6px}.rd-wg span{width:min(52px,calc((min(100vw,480px) - 26px)/var(--n) - 6px));aspect-ratio:1;border-radius:8px;box-shadow:inset 0 0 0 2.5px #6B5D80;display:grid;place-items:center;font-size:24px;font-weight:900;padding-top:3px}
.rd-wg .f{box-shadow:inset 0 0 0 2.5px #fff}#road .G{background:#1E7B45;color:#fff;box-shadow:none}#road .Y{background:#FFB52E;color:#1F1330;box-shadow:none}#road .B{background:#5E5668;color:#fff;box-shadow:none}
.rd-kb{display:grid;gap:6px}.rd-kb div{display:flex;gap:5px;justify-content:center}#road .rd-kb button{flex:1;max-width:40px;min-height:52px;border-radius:8px;background:#E4DAF2;color:#1F1330;font-weight:900;font-size:17px;text-align:center}#road .rd-kb .w{max-width:66px;font-size:12px}
.rd-lad{display:flex;gap:4px}.rd-lad i{font-style:normal;min-width:26px;text-align:center;border-radius:7px;padding:4px 3px 2px;background:#241B30;font-weight:900}.rd-lad .on{background:#FFB52E;color:#1F1330}.rd-lad .u{opacity:.5;text-decoration:line-through}
#rdReturn{position:fixed;left:14px;bottom:calc(144px + env(safe-area-inset-bottom));z-index:95;min-height:48px;border:0;border-radius:24px;padding:0 18px;background:#1F1330;color:#FFB52E;font-weight:700;font-size:16px;box-shadow:0 3px 10px rgba(0,0,0,.3)}
#rdReturn[hidden]{display:none}`;

  // ── STATE ───────────────────────────────────────────────
  const S = { view: '', fam: '', thread: '', at: null, move: '', find: false, q: '', draft: {}, err: {}, pend: null, hold: null, busy: '', say: null, preview: '' };
  let root, el = {}, tick = 0, sayTimer = 0, saved = null;

  const esc = escHtml;
  // A central stop bus (60 to 71): the server sends its signs and stops from the BusStops tab.
  const central = () => busData.central || null;
  const run = () => S.preview || central()?.now || ampm;
  const clock = () => new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  const isOff = () => localStorage.getItem('dkRoadOff') === '1';

  // Where the bus is parked and who has been texted, for this run on this phone only.
  // It is never sent anywhere: it is where the counselor tapped, not where the bus is.
  function memo() {
    const key = `${BUS_NUM}${shownAs() ? `as${shownAs()}` : ''}|${new Date().toLocaleDateString('en-CA')}|${run()}|${S.preview ? 'preview' : 'live'}`;
    if (saved && saved.key === key) return saved;
    saved = { key, at: null, texted: {}, crew: {}, told: {} };
    if (!S.preview) {
      try {
        const old = JSON.parse(localStorage.getItem('dkRoad') || 'null');
        if (old && old.key === key) saved = { key, at: old.at || null, texted: old.texted || {}, crew: old.crew || {}, told: old.told || {} };
      } catch { /* start the run fresh */ }
    }
    S.at = saved.at;
    return saved;
  }
  function keep() {
    if (S.preview) return;
    try { localStorage.setItem('dkRoad', JSON.stringify(memo())); } catch { /* storage full */ }
  }

  // ── FAMILIES ────────────────────────────────────────────
  const isThread = c => c.isOffice || c.isAttendance || c.isStaffMessage;
  // A family nobody can text has no phone here. It gets its ID instead, and no text buttons.
  const silent = new WeakMap();
  const person = c => { if (c.phone) return c; if (!silent.has(c)) silent.set(c, { ...c, phone: c.id, noText: true }); return silent.get(c); };
  const families = () => allContacts.filter(c => !isThread(c)).map(person).concat(extra());
  // A real bus the road is turned on for: its own stops and people, matched by the server.
  const real = () => busData.road || null;
  // A bus loaded with Check Routes, shown on the demo bus: its stops, order and times, made-up people.
  const loaded = () => busData.loaded || null;
  const shownAs = () => (busData.demoMode ? central()?.bus || loaded()?.bus || '' : ''); // demo only: the bus being shown
  let loadedFams = { sig: '', list: [] }; // kept between refreshes, for the texts in them
  function extra() {
    if (!busData.demoMode) return []; // made-up people never show on a real bus
    const d = loaded(); if (!d) return EXTRA;
    const sig = `${d.bus}|${d.families.map(f => f.campers.join()).join('|')}`;
    if (loadedFams.sig !== sig) loadedFams = { sig, list: d.families.map((f, i) => ({ phone: `pretend-r${i}`, campers: f.campers, parent: f.parent, messages: [], pretend: true, code: f.code })) };
    return loadedFams.list;
  }
  // A family at two stops on one run is drawn at each, with that stop's campers and its own "texted" mark.
  const fkey = f => f.key || f.phone;
  const famBy = k => (k.includes('@') ? route().flatMap(s => s.fams).find(f => fkey(f) === k) : families().find(f => f.phone === k));
  const last = name => name.trim().split(/\s+/).pop();
  const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

  // One camper's reason for not riding this run, or ''.
  function awayWhy(f, camper) {
    const codes = [];
    if (f.pretend) codes.push(f.code);
    else {
      if (f.attendanceCode) codes.push(f.attendanceCode); // the server sends this only when nobody in the family rides
      (f.childAttendance || []).forEach(c => { if (c.camper === camper) codes.push(c.code); });
      (rosterByPhone[(f.phone || '').replace(/\D/g, '')] || []).forEach(c => { if (c.Name === camper) codes.push(c.AttendanceCode); });
    }
    const code = codes.find(c => c && !isOnBus({ AttendanceCode: c }, run()));
    return code ? (attCodeLabel(code, run()) || code) : '';
  }
  const ridingKids = f => f.campers.filter(c => !awayWhy(f, c));
  const rides = f => ridingKids(f).length > 0;
  const textable = f => rides(f) && !f.noText;
  const whyNot = f => (rides(f) ? '' : awayWhy(f, f.campers[0]) || 'Not riding');

  // When this family got the "5 minutes away" text on this run, from this phone or another one.
  // The wording this family gets today. The server picks it and sends the same one.
  const quickText = f => f.quickMessage || busData.preparedMessages.message;
  function textedAt(f) {
    const mine = memo().texted[fkey(f)];
    if (mine || f.pretend || f.key || S.preview) return mine || '';
    const pm = busData.preparedMessages, day = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    const hit = pm && (f.messages || []).filter(m => {
      if (m.dir !== 'out' || m.isDispatch || m.body !== quickText(f) || !String(m.time).startsWith(day + ' ')) return false;
      const t = /(\d+):\d+\s*([AP]M)/.exec(m.time);
      return !!t && ((+t[1] % 12 + (t[2] === 'PM' ? 12 : 0)) < 13 ? 'AM' : 'PM') === run();
    }).pop();
    return hit ? (/\d+:\d+\s*[AP]M/.exec(hit.time) || [''])[0] : '';
  }

  // "7:52" becomes "7:45-8:00": 15 minutes, on a 0 or a 5, starting about 7 minutes before.
  function span(time) {
    if (!time) return '';
    const [h, m] = time.split(':'), from = Math.round((+h * 60 + +m - 7) / 5) * 5;
    const t = n => `${Math.floor(n / 60 + 11) % 12 + 1}:${String(n % 60).padStart(2, '0')}`;
    return `${t(from)}-${t(from + 15)}`;
  }

  // ── THE ROUTE ───────────────────────────────────────────
  // Signs and stops of a central stop bus, in order. Families go by the stop in the roster. On the
  // demo bus the made-up families are dealt out to the stops.
  function centralRoute() {
    const c = central(), all = families(), items = c[run()], stops = items.filter(x => x.type === 'stop');
    const at = (f, i) => (!c.multi ? stops[0].name : busData.demoMode ? stops[i % stops.length].name : f.busStop || '');
    const goes = names => all.filter((f, i) => textable(f) && (!names || names.includes(at(f, i))));
    const crew = (people, id, place) => (people || []).map((p, i) => ({ id: `${id}-${i}`, place, time: '', staff: [p.name, p.role], sid: p.id ?? undefined, out: p.out, elsewhere: p.elsewhere, fams: [] })).sort((a, b) => !!a.out - !!b.out);
    const list = items.map(x => ({ ...x, central: true, staff: undefined, crew: x.type !== 'sign' ? crew(x.staff, x.id, x.name) : [], place: x.name, time: '', fams: x.type === 'stop' ? all.filter((f, i) => at(f, i) === x.name) : [],
      to: goes(x.stops), hereTo: x.here ? goes(x.here.stops) : [] }));
    const lost = all.filter((f, i) => !stops.some(x => x.name === at(f, i)));
    const loose = crew(c.loose?.[run()], 'loose', '');
    if (lost.length || loose.length) list.push({ id: 'none', place: 'No stop yet', time: '', lost: true, fams: lost, crew: loose });
    return list;
  }
  const toldAt = s => memo().told[s.id] || (s.sent ? s.at || 'earlier' : '');
  const hereAt = s => memo().told[`${s.id}~here`] || '';
  // The text behind a central button. An id ending in ~here is a stop's arrival text.
  function centralText(id) {
    const here = id.endsWith('~here'), s = central() && route().find(x => x.id === id.replace(/~here$/, '')), send = s && (here ? s.here : s.send);
    return send ? { send, stops: here ? send.stops : s.stops, to: here ? s.hereTo : s.to, at: here ? hereAt(s) : toldAt(s) } : null;
  }
  function route() {
    if (central()) return centralRoute();
    const key = run() === 'AM' ? 'am' : 'pm', all = families(), placed = new Set(), placedKids = new Set();
    const mins = t => { const [h, m] = t.split(':'); return +h * 60 + +m; };
    const own = real(), shown = own || loaded();
    const famsAt = s => (own
      ? s.fams.flatMap(x => {
        const f = all.find(y => y.id === x.id); if (!f) return [];
        x.campers.forEach(c => placedKids.add(`${f.phone}|${c}`));
        return [x.campers.length === f.campers.length ? f : { ...f, key: `${f.phone}@${s.id}`, campers: f.campers.filter(c => x.campers.includes(c)) }];
      })
      : all.filter(f => f.campers.some(c => s.campers.includes(c))));
    const worker = (s, p, i) => ({ id: `${s.id}-${i}`, place: s.place, time: s.time, staff: own ? [p.name, p.role] : [p, 'Staff'], sid: own ? p.id : undefined, out: own ? p.out : '', elsewhere: own && p.elsewhere, fams: [] });
    const list = shown ? shown[run()].map(s => { // already in order. Staff can share a stop with campers or with each other
      const fams = famsAt(s), crew = s.staff.map((p, i) => worker(s, p, i)).sort((a, b) => !!a.out - !!b.out);
      fams.forEach(f => placed.add(f.phone));
      return fams.length ? { id: s.id, place: s.place, time: s.time, moved: s.moved, fams, crew } : { ...crew[0], id: s.id, crew: crew.slice(1) };
    }).filter(s => s.staff || s.fams.length) : STOPS.map(s => {
      const fams = s.staff ? [] : all.filter(f => f.campers.some(c => s.campers.includes(c)));
      fams.forEach(f => placed.add(f.phone));
      return { id: s.id, place: s[key][0], time: s[key][1], moved: key === 'pm' && s.am[0] !== s.pm[0], staff: s.staff, out: s.out, fams };
    }).filter(s => s.staff || s.fams.length).sort((a, b) => mins(a.time) - mins(b.time));
    // Nobody may disappear because a stop is missing.
    const lost = own ? all.flatMap(f => { // camper by camper, so a brother or sister with no stop still shows
      const kids = f.campers.filter(c => !placedKids.has(`${f.phone}|${c}`));
      return !kids.length ? [] : [kids.length === f.campers.length ? f : { ...f, key: `${f.phone}@none`, campers: kids }];
    }) : all.filter(f => !placed.has(f.phone));
    if (lost.length) list.push({ id: 'none', place: 'No stop time yet', time: '', lost: true, fams: lost });
    return list;
  }
  const needs = s => s.type !== 'sign' && (s.staff ? !s.out : s.fams.some(rides) || !!s.crew?.some(x => !x.out));
  const crewStop = id => route().flatMap(s => [s, ...(s.crew || [])]).find(s => s.staff && s.id === id); // one staff member
  function current(list) {
    memo();
    if (central()) return list.find(s => s.id === S.at && s.type !== 'sign') || list.find(s => s.type !== 'sign');
    return list.find(s => s.id === S.at) || (run() === 'AM' && list.find(s => !s.staff && needs(s))) || (real() && list.find(needs)) || list[0];
  }
  function stopName(s) {
    if (s.staff) return [s, ...(s.crew || [])].map(x => x.staff[0]).join(' and ');
    if (s.lost || s.central) return s.place;
    const kids = s.fams.flatMap(f => f.campers);
    if (kids.length === 1) return kids[0];
    const names = [...new Set(kids.map(last))];
    return names.length > 3 ? `${names.slice(0, 2).join(', ')} + ${names.length - 2} more` : names.join(', ');
  }
  function stopLine(s) {
    if (s.staff) return s.crew?.length ? `${s.crew.length + 1} staff` : real() ? [s.place, s.staff[1]].filter(Boolean).join(', ') : loaded() ? 'Staff stop' : `${s.place}, ${s.staff[1]}`;
    const on = s.fams.flatMap(ridingKids).length, many = s.fams.flatMap(f => f.campers).length > 1;
    if (s.type === 'crew') return s.crew.map(x => x.staff[0] + (x.out ? ': not riding' : '')).join(', '); // a stop of their own, set in Dispatch
    if (s.central) return plural(on, 'camper riding', 'campers riding') + (s.crew?.some(x => !x.out) ? `, ${s.crew.filter(x => !x.out).length} staff` : '');
    if ((loaded() || real()) && !s.lost) return [s.place, s.moved ? "Not this morning's stop" : '', `${on} riding`, s.crew?.some(x => !x.out) ? `${s.crew.filter(x => !x.out).length} staff` : ''].filter(Boolean).join(', ');
    if (s.lost && !busData.demoMode) return `${[...s.fams.flatMap(f => f.campers), ...(s.crew || []).map(x => x.staff[0])].join(', ').replace(/\.$/, '')}. Ask camp where they get ${run() === 'AM' ? 'on' : 'off'}.`;
    return (s.lost ? 'Ask camp where they get on' : s.place + (s.moved ? ", not this morning's stop" : '')) + (many ? `, ${on} riding` : '');
  }

  // ── STAFF STOPS ─────────────────────────────────────────
  // Same texts and wording as the server's STAFF_STOP_TEXTS. It sends by staff id; the number never
  // reaches the phone. Staff who aren't in staffIds are made up, so their texts are pretend.
  const CREW = { five: '5 minutes away', here: 'At your stop', late: 'Running late' };
  const crewWords = kind => busData.staffTexts?.[run()]?.[kind] || '';
  const crewId = s => s.sid ?? ((busData.staffIds || []).find(p => p.name === s.staff[0])?.id || '');
  const noPhone = s => s.sid === ''; // on a real bus, a staff member with no number
  const crewLog = s => memo().crew[s.id] || [];
  const crewAt = s => crewLog(s).find(m => m.kind === 'five')?.at || '';
  const myName = () => { try { const x = JSON.parse(localStorage.getItem('dkSession') || '{}'); return String(x.staffName || x.name || '').trim().split(/\s+/)[0]; } catch { return ''; } };
  // also: everyone else on staff at that stop
  function textCrew(id, kind, own, also = []) {
    const s = crewStop(id), text = own || crewWords(kind);
    if (!s || s.out || noPhone(s) || !text) return;
    delete S.err[id];
    queue({ kind: 'crew', id, also: also.map(x => x.id), what: kind, own: own || '', to: [s, ...also].map(x => x.staff[0]).join(' and '), text });
  }

  // ── SENDING ─────────────────────────────────────────────
  // Every text waits a few seconds so it can be undone. If the phone locks or the app closes
  // in that time, nothing goes out. The text is held, and the counselor is asked about it
  // when they come back. A job is plain data so it can survive the app being closed.
  const HOLD = 'dkRoadHold';
  function remember(job) {
    if (S.preview) return;
    try { if (job) localStorage.setItem(HOLD, JSON.stringify({ key: memo().key, job })); else localStorage.removeItem(HOLD); } catch { /* storage full */ }
  }
  function recall() {
    try {
      const old = JSON.parse(localStorage.getItem(HOLD) || 'null');
      if (old && old.key === memo().key) { S.hold = old.job; S.view = 'hold'; } else if (old) { // from another run, day or bus: too late to send
        localStorage.removeItem(HOLD);
        say('Not sent', `Your earlier text to ${old.job.to} didn't go out`, true);
      }
    } catch { localStorage.removeItem(HOLD); }
  }
  function queue(job) {
    if (S.hold) return go('hold'); // answer the held one first
    flush();
    S.pend = { job: { ...job, at: clock() }, until: Date.now() + UNDO_SEC * 1000 };
    S.say = null;
    remember(S.pend.job);
    clearInterval(tick);
    tick = setInterval(() => { if (Date.now() >= S.pend.until) flush(); else draw(); }, 250);
    draw();
  }
  function flush() { if (S.pend) { const { job } = S.pend; clearInterval(tick); S.pend = null; start(job); } }
  function start(job) {
    remember(null); S.busy = job.to;
    JOB[job.kind](job).catch(err => say('Not sent', err.message, true)).finally(() => { S.busy = ''; draw(); });
    draw();
  }
  function hold() {
    if (!S.pend) return;
    clearInterval(tick); S.hold = S.pend.job; S.pend = null;
    go('hold');
  }
  function sending() {
    if (!S.pend && !S.busy) return false;
    showToast('A text is still going out. Try again in a moment.', 3500);
    return true;
  }
  function undo() {
    const { job } = S.pend;
    clearInterval(tick); S.pend = null; remember(null); putBack(job);
    say('Stopped', 'Nothing was sent');
  }
  // Give back words the counselor typed themselves.
  const putBack = job => { if (job.kind === 'own') S.draft[job.phone] = job.text; if (job.kind === 'all') S.draft.all = job.text; if (job.kind === 'crew' && job.own) S.draft[`crew-${job.id}`] = job.own; };
  function say(t, s, bad, act) {
    S.say = { t, s, act }; clearTimeout(sayTimer);
    sayTimer = setTimeout(() => { S.say = null; draw(); }, bad ? 8000 : 3200);
    draw();
  }
  async function post(url, body, by) {
    let res;
    try {
      res = await fetch(url, {
        method: 'POST', keepalive: true, // finishes even if the phone locks
        headers: { 'Content-Type': 'application/json', 'x-api-key': API_KEY, 'X-Sent-By': by },
        body: JSON.stringify({ busNumber: BUS_NUM, ...body }),
      });
    } catch { throw new Error('No signal. Try again.'); }
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.success) throw new Error(String(data.error || `Server error ${res.status}`).replace(/^Not sent\. /, ''));
    return data;
  }
  const pretend = f => S.preview || f.pretend;
  const pause = ms => new Promise(r => setTimeout(r, ms));
  function log(phone, body) {
    const f = famBy(phone); // the list may have refreshed while this was sending
    if (f && !S.preview) f.messages.push({ dir: 'out', body, sender: 'Counselor', time: `${new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} · ${clock()}` });
  }
  async function sendQuick(f) {
    if (f.noText) throw new Error('No phone number to text. Call camp.');
    const k = fkey(f);
    if (_quickLocks.has(k)) return; // just sent, here or on Bus Comms 1.0
    _quickLocks.set(k, 'sending');
    const book = memo();
    let sentText = quickText(f);
    try {
      if (pretend(f)) await pause(300);
      else sentText = (await post('/api/prepared/individual', { parentPhone: f.phone }, 'Counselor')).message || sentText;
      _quickLocks.set(k, 'sent');
      setTimeout(() => _quickLocks.delete(k), QUICK_LOCK_MS);
      book.texted[k] = clock(); keep(); log(f.phone, sentText);
    } catch (err) { _quickLocks.delete(k); throw err; }
  }
  // Staff getting on or off with the campers at a stop, who haven't had the 5 minutes text.
  const crewLeft = s => (s.staff ? [] : s.crew || []).filter(x => !x.out && !noPhone(x) && !crewAt(x));
  async function sendCrew(s, kind, text, own = '') {
    if (noPhone(s)) throw new Error('No phone number. Call camp.');
    if (S.preview || !crewId(s)) await pause(300);
    else await post(`/api/bus/${BUS_NUM}/staff-text`, { staffId: crewId(s), kind, text: own, by: myName() }, 'Counselor');
    (memo().crew[s.id] ||= []).push({ kind, text, at: clock() }); keep();
  }
  function textStop(id) {
    const s = route().find(x => x.id === id), todo = s.fams.filter(f => textable(f) && !textedAt(f)), crew = crewLeft(s);
    if (!todo.length && !crew.length) return;
    delete S.err[id];
    const fams = !todo.length ? '' : todo.length === 1 ? todo[0].parent : `${todo.length} families${s.place && !crew.length ? ` at ${s.place}` : ''}`;
    queue({ kind: 'stop', id, to: [fams, ...crew.map(x => x.staff[0])].filter(Boolean).join(' and '), text: todo.length ? quickText(todo[0]) : crewWords('five') });
  }
  const JOB = {
    async stop({ id, to }) {
      const s = route().find(x => x.id === id), bad = [];
      const todo = s ? s.fams.filter(f => textable(f) && !textedAt(f)) : []; // look again: things may have changed while it waited
      const crew = s ? crewLeft(s) : [], all = todo.length + crew.length;
      if (!all) return say('Not sent', 'No one left to text there');
      await Promise.all([...todo.map(f => sendQuick(f).catch(err => { bad.push([f.parent, err.message]); })),
        ...crew.map(x => sendCrew(x, 'five', crewWords('five')).catch(err => { bad.push([x.staff[0], err.message]); }))]);
      if (!bad.length) return say('Sent', `To ${to}`);
      S.err[id] = `Not sent to ${bad.map(x => x[0]).join(', ')}. ${bad[0][1]}`;
      say('Not sent', bad.length < all ? `${all - bad.length} of ${all} went out` : bad[0][1], true);
    },
    async quick({ phone, to }) {
      const f = famBy(phone);
      if (!f || !textable(f) || textedAt(f)) return say('Not sent', f && textedAt(f) ? `Already texted at ${textedAt(f)}` : 'Not riding now');
      await sendQuick(f); say('Sent', `To ${to}`);
    },
    async own(job) {
      try {
        if (pretend({ phone: job.phone, pretend: job.phone.startsWith('pretend-') })) await pause(300); else await post('/api/reply', { parentPhone: job.phone.split('@')[0], body: job.text }, 'Counselor');
        log(job.phone.split('@')[0], job.text); say('Sent', `To ${job.to}`);
      } catch (err) { putBack(job); say('Not sent', err.message, true, ['Open', `fam:${job.phone}`]); }
    },
    async crew(job) {
      const who = [job.id, ...(job.also || [])].map(crewStop).filter(s => s && !s.out), bad = [];
      if (!who.length) return say('Not sent', 'Not riding now');
      await Promise.all(who.map(async s => {
        try { await sendCrew(s, job.what, job.text, job.own); } catch (err) { bad.push([s, err.message]); }
      }));
      if (!bad.length) return say('Sent', `To ${job.to}`);
      putBack(job); S.err[job.id] = `Not sent to ${bad.map(x => x[0].staff[0]).join(' and ')}. ${bad[0][1]}`; say('Not sent', bad[0][1], true, ['Open', `crew:${bad[0][0].id}`]);
    },
    // A sign's or a central stop's text, to every family it's for.
    async told(job) {
      const c = central(), s = centralText(job.id);
      if (!s) return say('Not sent', 'That text is gone. Check the list.', true);
      try {
        let at = clock();
        if (S.preview) await pause(300);
        else if (s.send.via === 'broadcast') await post('/api/broadcast', { body: s.send.text, ...(s.stops && !busData.demoMode ? { stops: s.stops } : {}) }, `Bus ${BUS_NUM}`);
        else if (s.send.via === 'location') await post(`/api/bus/${BUS_NUM}/location`, { messageId: s.send.id, ...(busData.demoMode ? { demoSourceBus: c.bus } : {}) }, `Bus ${BUS_NUM}`);
        else at = (await post(`/api/bus/${BUS_NUM}/geo-text`, { id: s.send.id, as: c.bus }, `Bus ${BUS_NUM}`)).at || at;
        memo().told[job.id] = at; keep();
        say('Sent', `To ${job.to}`);
        if (!S.preview) loadContacts();
      } catch (err) {
        const gone = /already got this/.test(err.message);
        if (gone) { memo().told[job.id] = (/at ([\d:]+ [AP]M)/.exec(err.message) || ['', 'earlier'])[1]; keep(); say('Already sent', 'Families have this one'); return; }
        S.err[job.id] = `Not sent. ${err.message}`; say('Not sent', err.message, true);
      }
    },
    async geo(job) {
      try { await sendGeoText(job.id); say('Sent', 'To everyone riding'); extra().filter(rides).forEach(f => log(f.phone, job.text)); loadContacts(); }
      catch (err) { say('Not sent', err.message.replace(/^Not sent\. /, ''), true); }
    },
    async all(job) {
      try {
        if (S.preview) await pause(300); else await post('/api/broadcast', { body: job.text }, 'Broadcast');
        extra().filter(rides).forEach(f => log(f.phone, job.text));
        say('Sent', 'To everyone riding'); if (!S.preview) loadContacts();
      } catch (err) { putBack(job); say('Not sent', err.message, true, ['Open', 'all']); }
    },
  };
  async function sendDone() {
    go('');
    if (S.preview) return say('All done', 'Preview, nothing was sent');
    S.busy = 'camp'; draw();
    try {
      const res = await fetch('/api/bus/all-done', { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-api-key': API_KEY, 'X-Sent-By': `Bus ${BUS_NUM}` }, body: JSON.stringify({ busNumber: BUS_NUM }) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || `Server error ${res.status}`);
      localStorage.setItem(allDoneKey(), data.time); renderAllDone();
      S.busy = ''; say('All done', 'Camp knows. Nice work.');
    } catch (err) { S.busy = ''; say('Not sent', err instanceof TypeError ? 'No signal. Try again.' : err.message, true, ['Retry', 'done']); }
  }
  const doneAt = () => (S.preview ? '' : localStorage.getItem(allDoneKey()) || '');

  // ── THE SIGN: one message at a time, most urgent first ──
  const shown = (id, cls = 'visible') => document.getElementById(id)?.classList.contains(cls);
  function sign() {
    const L = (t, s, act) => ({ t, s, act }), list = route(), cur = current(list);
    if (S.pend) return L(`Sending in ${Math.max(1, Math.ceil((S.pend.until - Date.now()) / 1000))}`, `To ${S.pend.job.to}`, ['Undo', 'undo']);
    if (S.hold) return L('Not sent yet', `To ${S.hold.to}`, S.view === 'hold' ? null : ['Review', 'hold']);
    if (S.say) return S.say;
    if (S.busy) return L('Sending…', `To ${S.busy}`);
    if (shown('staleNotice')) return L('No signal', `Your list is from ${new Date(_listLoadedAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}`, ['Retry', 'retry']);
    const news = allContacts.find(c => c.isAttendance && c.unread) || allContacts.find(c => isThread(c) && c.unread);
    if (news) return L(news.isAttendance ? 'Change' : 'From camp', news.isAttendance ? 'Attendance update' : `Message from ${news.parent}`, ['See it', `thread:${news.phone}`]);
    if (run() === 'PM' && !doneAt() && cur && cur.id === list.filter(s => !s.lost).pop()?.id) return L('Last stop?', "Once you're off the bus", ['Finish', 'done']);
    if (shown('puzzleLiveBar') && !inGames()) return L('Game on', 'Afternoon puzzle', ['Play', 'puzzle']);
    if (shown('gamesLiveBar') && !inGames()) return L('Game on', shown('doublePtsBanner') ? 'Double points today' : "Today's questions", ['Play', 'play']);
    if (doneAt()) return L('All done', `Sent at ${doneAt()}`);
    if (shown('weeklyAward')) return L('Winner', document.getElementById('awardText').textContent.trim().slice(0, 70));
    const kids = families().flatMap(ridingKids).length, crew = list.reduce((n, s) => n + (s.staff && !s.out ? 1 : 0) + (s.crew || []).filter(x => !x.out).length, 0);
    return L(run() === 'AM' ? 'To camp' : 'Homeward', `${plural(kids, 'camper', 'campers')}, ${crew} staff riding`);
  }

  // ── SCREENS ─────────────────────────────────────────────
  const svg = (d, n = 22) => `<svg class="i" width="${n}" height="${n}" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
  const btn = (act, cls, html, more = '') => `<button type="button" data-a="${esc(act)}" class="${cls}" ${more}>${html}</button>`;
  const STAG = '<span class="rd-stag">STAFF</span>';
  const NO = '<span class="rd-no">NOT RIDING</span>';
  const noTag = s => (s.elsewhere ? '<span class="rd-no">NOT HERE</span>' : NO); // riding, but from another stop
  const tar = (inner = '<i></i>') => `<div class="rd-tar">${inner}</div>`;

  function famRow(f, solo) {
    const why = whyNot(f), at = textedAt(f), one = f.campers.length === 1;
    const tag = f.noText && !why ? '<span class="g" style="color:#8A2400">No phone to text</span>' : at && !why ? `<span class="g">Texted ${esc(at.split(' ')[0])}</span>` : '';
    const names = solo ? esc(f.parent) : f.campers.map(c => (awayWhy(f, c) || why ? `<span class="x">${esc(c)}</span>` : esc(c))).join(' and ');
    // Everyone out: one label for the row. Some out: a label for each one, with the name.
    const out = why ? `<span class="rd-out">${NO}${esc(why)}</span>`
      : f.campers.filter(c => awayWhy(f, c)).map(c => `<span class="rd-out">${NO}${esc(`${c.split(' ')[0]}: ${awayWhy(f, c)}`)}</span>`).join('');
    return btn(`fam:${fkey(f)}`, `rd-fam${why ? ' no' : ''}`, `<span class="b"><span class="k">${names}</span><span class="p">${esc(solo ? (f.noText ? 'Call camp if you need them' : 'Open to write your own') : f.parent || '')}</span>${solo && one ? '' : out}</span>${tag}`);
  }
  function crewRow(s, named) { // named: a row for someone on staff at a stop with other people
    const at = crewAt(s), name = `${STAG}<span class="k" style="display:inline">`;
    if (s.out) return `<div class="rd-fam no"><span class="b">${name}<span class="x">${esc(s.staff[0])}</span></span><span class="rd-out">${noTag(s)}${esc(s.out)}</span></span></div>`;
    if (noPhone(s)) return `<div class="rd-fam"><span class="b">${name}${esc(s.staff[0])}</span><span class="p" style="display:block">Call camp if you need them</span></span><span class="g" style="color:#8A2400">No phone to text</span></div>`;
    if (named) return btn(`crew:${s.id}`, 'rd-fam', `<span class="b">${STAG}<span class="k" style="display:inline">${esc(s.staff[0])}</span><span class="p" style="display:block">Tap to text them</span></span>${at ? `<span class="g">Texted ${esc(at.split(' ')[0])}</span>` : ''}`);
    return btn(`crew:${s.id}`, 'rd-fam', `<span class="b"><span class="k">More texts for ${esc(s.staff[0].split(' ')[0])}</span><span class="p">${run() === 'AM' ? 'At your stop, running late' : 'Running late'}, or write your own</span></span>${at ? `<span class="g">Texted ${esc(at.split(' ')[0])}</span>` : ''}`);
  }
  // ── CENTRAL STOPS: green road signs on the way, then a card for each stop ──
  const shortAt = at => (at === 'earlier' ? 'earlier' : at.split(' ')[0]);
  function signHtml(s) {
    const at = toldAt(s), busy = S.pend || S.busy;
    const line = at ? `Sent ${shortAt(at)}` : s.auto ? "Sends by itself. Tap if it hasn't." : `Tap to text ${plural(s.to.length, 'family', 'families')}`;
    return `<div class="rd-row">${tar()}<div class="rd-cell">${btn(`tell:${s.id}`, `rd-hwy${at ? ' told' : ''}`, `<span class="b"><b>${esc(s.send.label)}</b><span>${esc(line)}</span></span>${at ? '' : `<span class="n">Tell ${s.to.length}</span>`}`, at || busy || !s.to.length ? 'disabled' : '')}${S.err[s.id] ? `<p class="rd-err" role="alert" style="margin-top:8px">${esc(S.err[s.id])}</p>` : ''}</div></div>`;
  }
  function centralHtml(s, list, cur) {
    const q = S.q.trim().toLowerCase(), open = !!q || s === cur, at = hereAt(s), riding = s.fams.filter(rides);
    if (!open) return `<div class="rd-row">${tar('<i></i><span class="rd-dot"></span>')}<div class="rd-cell">${btn(`at:${s.id}`, 'rd-stop', `<span class="b"><span class="n">${esc(s.name)}</span><span class="u">${esc(stopLine(s) + (at ? `, arrived ${shortAt(at)}` : ''))}</span></span><span class="t">${esc(s.window).replace('-', '-<wbr>')}</span>`, 'aria-expanded="false"')}</div></div>`;
    const fams = q ? s.fams.filter(f => `${f.campers.join(' ')} ${f.parent}`.toLowerCase().includes(q)) : s.fams, crew = (s.crew || []).filter(x => !q || x.staff[0].toLowerCase().includes(q));
    const next = list.slice(list.indexOf(s) + 1).find(x => needs(x) && !x.lost), busy = S.pend || S.busy;
    // The button is at the top: a central stop can have more than 20 families under it.
    // On the way, then We've arrived, then Next stop. In the morning there is only Next stop.
    const note = t => `<p style="font-size:15.5px;color:#544A63;padding:6px 0 12px">${esc(t)}</p>`, goes = n => `Goes to ${plural(n, 'family', 'families')}.`;
    const way = !s.send || at ? '' : toldAt(s) ? note(`${s.send.label}: sent ${shortAt(toldAt(s))}`)
      : s.to.length ? btn(`tell:${s.id}`, 'rd-big line', busy ? 'Sending…' : `Text: ${esc(s.send.label)}`, busy ? 'disabled' : '') + note(`${s.auto ? "Sends by itself. Tap if it hasn't. " : ''}${goes(s.to.length)}`) : '';
    const here = !s.here ? (run() === 'AM' && s.fams.length ? note('Tap a family to text them.') : '') : at ? note(`Arrived text sent ${shortAt(at)}`)
      : s.hereTo.length ? btn(`tell:${s.id}~here`, 'rd-big', busy ? 'Sending…' : `Text: ${esc(s.here.label)}`, busy ? 'disabled' : '') + note(goes(s.hereTo.length)) : '';
    const action = q ? '' : way + here + (next ? btn(`next:${next.id}`, `rd-big ${here && s.here && !at ? 'line' : 'gold'}`, 'Next stop') : ''), err = S.err[s.id] || S.err[`${s.id}~here`];
    return `<div class="rd-row">${tar(`<i></i>${BUS.replace('rd-bus', `rd-bus ${q ? '' : S.move}`)}`)}<div class="rd-cell"><section class="rd-card" ${q ? '' : 'data-open'}>
      <h2>${esc(s.name)}</h2><p class="rd-sub"><span>${esc(stopLine(s))}</span>${s.window ? `<b>${esc(s.window)}</b>` : ''}</p>
      <div style="padding-top:12px">${err ? `<p class="rd-err" role="alert">${esc(err)}</p>` : ''}${action}</div>
      <div class="rd-fams">${crew.map(x => crewRow(x, true)).join('')}${fams.map(f => famRow(f, false)).join('')}</div></section></div></div>`;
  }
  function stopHtml(s, list, cur) {
    if (s.type === 'sign') return S.q ? '' : signHtml(s);
    if (s.central) return centralHtml(s, list, cur);
    const open = S.q ? !s.staff : s === cur, name = stopName(s), riding = s.fams.filter(rides), off = s.staff ? !!s.out : !riding.length && !s.crew?.some(x => !x.out), why = !off ? '' : s.staff ? s.out : s.fams.length === 1 ? whyNot(s.fams[0]) : 'No one riding';
    if (!open) {
      const done = s.staff ? crewAt(s) : riding.some(textable) && riding.filter(textable).every(textedAt) ? textedAt(riding.find(textable)) : '';
      const at = done ? `, texted ${done.split(' ')[0]}` : '';
      return `<div class="rd-row">${tar(`<i></i><span class="rd-dot${off ? ' o' : s.staff ? ' s' : ''}"></span>`)}<div class="rd-cell">${btn(`at:${s.id}`, `rd-stop${s.staff ? ' s' : ''}${off ? ' off' : ''}`, `<span class="b">${s.staff ? STAG : ''}<span class="n"${s.staff ? ' style="display:inline"' : ''}>${esc(name)}</span><span class="u"${s.staff ? ' style="display:block"' : ''}>${off ? `${noTag(s)}${esc(why)}<br>` : ''}${esc(stopLine(s) + at)}</span></span><span class="t">${esc(span(s.time)).replace('-', '-<wbr>')}</span>`, 'aria-expanded="false"')}</div></div>`;
    }
    const todo = riding.filter(f => textable(f) && !textedAt(f)), next = list.slice(list.indexOf(s) + 1).find(x => needs(x) && !x.lost);
    const solo = s.fams.length === 1 && s.fams[0].campers.length === 1;
    let action = '';
    const crewOnly = !s.staff && !riding.length && crewLeft(s).length > 0; // no camper riding, but staff are there
    if ((todo.length || crewOnly) && !S.q && !(s.lost && central())) { // a central bus has no 5 minutes text
      const busy = S.pend || S.busy;
      action = btn(`text:${s.id}`, 'rd-big', S.pend ? 'Sending…' : S.busy ? 'Sending…' : 'Text: 5 minutes away', busy ? 'disabled' : '')
        + (crewOnly && next ? `<div style="height:10px"></div>${btn(`next:${next.id}`, 'rd-big line', 'Next stop')}` : '');
    } else if (s.staff && !s.out && !(noPhone(s) && !(s.crew || []).some(x => !x.out && !noPhone(x)))) {
      const five = [s, ...(s.crew || [])].every(x => x.out || noPhone(x) || crewAt(x)), busy = S.pend || S.busy, pm = run() === 'PM', gap = '<div style="height:10px"></div>';
      const go = cls => (next ? btn(`next:${next.id}`, `rd-big ${cls}`, 'Next stop') : '');
      const five5 = cls => btn(`crewfive:${s.id}`, `rd-big ${cls}`, busy ? 'Sending…' : 'Text: 5 minutes away', busy ? 'disabled' : '');
      // Both buttons, because the text is optional. In the afternoon they're on the bus, so moving on comes first.
      action = five ? go('gold') : pm ? `${go('gold')}${gap}${five5('line')}` : `${five5('')}${gap}${go('line')}`;
    } else if (next && !S.q && !s.lost) action = btn(`next:${next.id}`, 'rd-big gold', 'Next stop');
    return `<div class="rd-row">${tar(`<i></i>${BUS.replace('rd-bus', `rd-bus ${S.q ? '' : S.move}`)}`)}<div class="rd-cell"><section class="rd-card${s.staff ? ' s' : ''}${off ? ' off' : ''}" ${S.q ? '' : 'data-open'}>
      <h2>${s.staff ? STAG : ''}<span class="n">${esc(name)}</span></h2>${off ? `<p class="rd-out">${noTag(s)}${esc(why)}</p>` : ''}<p class="rd-sub"><span>${esc(stopLine(s))}</span>${s.time ? `<b>${esc(span(s.time))}</b>` : ''}</p>
      <div class="rd-fams">${s.staff && (!s.out || s.crew?.length) ? (s.crew?.length ? [s, ...s.crew].map(x => crewRow(x, true)).join('') : crewRow(s)) : s.fams.map(f => famRow(f, solo)).join('') + (s.crew || []).map(x => crewRow(x, true)).join('')}</div>${S.err[s.id] ? `<p class="rd-err" role="alert">${esc(S.err[s.id])}</p>` : ''}${action}</section></div></div>`;
  }
  function stopsHtml() {
    const list = route(), cur = current(list), q = S.q.trim().toLowerCase();
    const hit = q ? list.filter(s => s.type !== 'sign' && [s.staff?.[0], ...(s.crew || []).map(x => x.staff[0]), ...s.fams.map(f => `${f.campers.join(' ')} ${f.parent}`)].join(' ').toLowerCase().includes(q)) : list;
    return hit.map(s => stopHtml(s, hit, cur)).join('') || `<div class="rd-row">${tar('')}<p style="padding:20px 14px">No camper or parent by that name on this bus.</p></div>`;
  }
  // Search and the menu sit above the road, so they are there however far down it is scrolled.
  const toolsHtml = () => (S.find
    ? `<input class="rd-fld" id="rdFind" value="${esc(S.q)}" placeholder="Camper or parent" aria-label="Find a camper or parent" autocomplete="off">${btn('unfind', '', 'Done')}`
    : btn('find', 'g', `${svg(ICON.find)}Find a camper`)) + btn('menu', '', svg(ICON.menu, 26), 'aria-label="Menu"');
  function roadHtml() {
    const pins = allContacts.filter(c => isThread(c) && (c.messages || []).length).map(c => {
      const m = c.messages[c.messages.length - 1];
      return `<div class="rd-row">${tar()}<div class="rd-cell">${btn(`thread:${c.phone}`, 'rd-pin', `<span style="flex:1;min-width:0"><b>${c.isAttendance ? 'Attendance' : c.isStaffMessage ? 'From camp' : esc(c.parent)}${c.unread ? ' (new)' : ''}</b><span class="x">${esc(m.body)}</span></span>`)}</div></div>`;
    }).join('');
    const end = run() === 'PM'
      ? `${btn('done', 'rd-big rd-done', doneAt() ? `All Done at ${esc(doneAt())}` : 'All Done', doneAt() ? 'disabled' : '')}<p style="padding-top:8px;font-size:16px">${doneAt() ? 'Sent too early? Text camp right away.' : "The end of the road. Tap it once you're off the bus and the last camper is dropped off."}</p>`
      : '<p style="font-size:26px;font-weight:900;padding-top:12px">Deerkill</p><p style="font-size:16px">Everybody off. Have a great day.</p>';
    return `${S.q ? '' : pins}<div id="rdStops">${stopsHtml()}</div>
      <div class="rd-row" style="min-height:100px">${tar('<i style="bottom:auto;height:36px"></i><span style="position:absolute;left:8px;right:8px;top:34px;height:10px;background:#F3EDE0"></span>')}<div style="padding:10px 12px 24px 14px">${end}</div></div>`;
  }
  const page = (cls, t, lead, body) => `<div class="rd-v ${cls}">${btn('home', 'rd-back', `${svg(ICON.back)}Back`)}<h1>${esc(t)}</h1>${lead ? `<p class="lead">${esc(lead)}</p>` : ''}${body}</div>`;
  const li = (act, t, s, cls = '') => btn(act, `rd-li ${cls}`, `<b>${esc(t)}</b><span>${esc(s)}</span>`);
  const bubbles = (list, name) => list.map(m => `<p class="rd-bub${m.dir === 'out' ? '' : ' in'}">${esc(m.body)}</p><p class="rd-at">${esc(m.time)}${m.isDispatch ? ', from Dispatch' : name && m.sender ? `, ${esc(m.sender)}` : ''}</p>`).join('');

  // ── GAMES ───────────────────────────────────────────────
  // Draws the same games as Bus Comms 1.0, in the road's look. Asking, answering and scoring go through
  // index.html's gamesGet and gamesPost. The afternoon puzzle keeps its state there too (pzState,
  // pzCur, pzBusy, pzMsg), so this only draws it and passes on each tap.
  const G0 = () => ({ tab: 'play', mode: '', qs: null, i: 0, ans: {}, sent: null, busy: false, err: '', rows: null, key: null, pz: '' });
  let G = G0();
  const gameDay = () => { const d = new Date(), z = n => String(n).padStart(2, '0'); return `${z(d.getMonth() + 1)}-${z(d.getDate())}-${d.getFullYear()}`; };
  const inGames = () => S.view === 'games';
  const redraw = () => { if (inGames()) draw(true); };
  const ask = async (k, call) => { // G[k]: null while loading, then the answer or { err }
    const mine = G; mine[k] = null; redraw();
    let v; try { v = await (await call()).json(); if (!v || v.error) throw 0; } catch { v = { err: "That didn't load. Check your signal and try again." }; }
    if (mine === G) { mine[k] = v; redraw(); }
  };
  const loadQs = () => ask('qs', () => gamesGet({ action: 'getQuestions', date: gameDay() }));
  const loadRows = () => ask('rows', () => gamesGet({ action: 'getScoreboard' }));
  const loadKey = () => ask('key', () => gamesGet({ action: 'getAnswers', date: gameDay(), busNumber: BUS_NUM }));
  async function loadPz() {
    const mine = G; mine.pz = 'wait'; pzState = null; redraw();
    await renderPuzzleView();
    if (mine === G) { mine.pz = pzState ? 'ok' : 'err'; redraw(); }
  }
  function openG(mode, tab = 'play') {
    if (!GAMES_API_URL) return say('No games yet', "Games aren't set up right now");
    const keepAns = G.mode === 'q' && mode === 'q' && !G.sent && G.qs?.available; // back to a half-finished game
    if (!keepAns) G = G0();
    Object.assign(G, { mode, tab }); go('games', { say: null });
    if (mode === 'q' && !keepAns) loadQs(); if (mode === 'pz') loadPz(); if (tab === 'scores') loadRows();
  }
  const answerOf = i => (G.qs.questions[i].questionType === 'MC' ? G.ans[i] || '' : (S.draft[`game-${i}`] || '').trim());
  async function sendGame() {
    if (G.busy) return;
    const mine = G, qs = G.qs.questions; G.busy = true; G.err = ''; redraw();
    try {
      const data = await (await gamesPost({ action: 'submitAnswers', busNumber: BUS_NUM, ageGroup: '', source: 'PWA',
        answers: qs.map((q, i) => ({ questionNumber: q.questionNumber, questionText: q.questionText, answerSubmitted: answerOf(i), correctAnswer: q.correctAnswer, questionType: q.questionType, pointValue: q.pointValue })) })).json();
      if (!data.success && data.reason !== 'already_submitted') throw 0;
      mine.sent = data; qs.forEach((q, i) => { delete S.draft[`game-${i}`]; }); mine.rows = null;
    } catch { mine.err = 'Not sent. Your answers are still here. Please try again.'; }
    mine.busy = false;
    if (mine === G && inGames()) { redraw(); el.main.scrollTop = 0; }
  }
  const wait = t => `<p class="rd-q" role="status">${esc(t)}</p>`;
  const oops = (v, again) => `<p class="rd-err" role="alert">${esc(v.err)}</p>${btn(`gload:${again}`, 'rd-big gold', 'Try again')}`;
  const pts = (l, v, cls = '') => `<div class="rd-pts ${cls}"><span>${esc(l)}</span><b>${esc(v)}</b></div>`;
  const gTitle = (t, lead) => `<h1>${esc(t)}</h1>${lead ? `<p class="lead">${esc(lead)}</p>` : ''}`;
  function quizHtml() {
    if (G.sent) {
      const d = G.sent;
      if (!d.success) return gTitle('Your bus already played today') + '<p class="lead">Only the first set of answers counts.</p>' + btn('gtab:scores', 'rd-big gold', 'See the scores');
      return gTitle('Answers are in!') + (d.isDoublePoints ? '<p class="rd-note dbl">Double Points Day: everything counts twice</p>' : '')
        + pts('Right', d.mcCorrect || 0) + pts('Wrong', d.mcWrong || 0) + (d.freeCount ? pts('Written answers', `${d.freeCount} for camp to check`) : '')
        + pts('For playing', `+${d.participationBonus || 0}`) + (d.speedBonus ? pts('Speed bonus', `+${d.speedBonus}`) : '') + pts('Points today', `+${d.pointsEarned}`, 'tot')
        + (d.celebrations || []).map(c => `<p class="rd-note">${esc(c.msg)}</p>`).join('') + '<div style="height:10px"></div>' + btn('gtab:scores', 'rd-big gold', 'See the scores');
    }
    if (!G.qs) return wait("Getting today's questions…");
    if (G.qs.err) return oops(G.qs, 'q');
    const qs = G.qs.available ? G.qs.questions || [] : [];
    if (!qs.length) return gTitle('No questions yet', "Today's haven't been loaded. Check back in a few minutes.") + btn('gload:q', 'rd-big line', 'Check again');
    const i = Math.min(G.i, qs.length - 1), q = qs[i], mc = q.questionType === 'MC', last = i === qs.length - 1, any = qs.some((x, n) => answerOf(n)), has = answerOf(i);
    const left = qs.filter((x, n) => !answerOf(n)).length;
    return gTitle(q.questionText, `Question ${i + 1} of ${qs.length}, ${q.pointValue} points. Read it loud.`)
      + (mc ? `<div class="rd-tiles" role="group" aria-label="Answers">${['A', 'B', 'C', 'D'].filter(l => q[`option${l}`]).map(l => btn(`gpick:${l}`, '', `<b>${l}</b><span>${esc(q[`option${l}`])}</span>`, `aria-pressed="${G.ans[i] === l}" ${G.busy ? 'disabled' : ''}`)).join('')}</div>`
        : `<input class="rd-fld" data-draft="game-${i}" data-a="" value="${esc(S.draft[`game-${i}`] || '')}" placeholder="Your bus's answer" aria-label="Your bus's answer" autocomplete="off" maxlength="200" ${G.busy ? 'disabled' : ''} style="margin:10px 0 14px">`)
      + (G.err ? `<p class="rd-err" role="alert">${esc(G.err)}</p>` : '')
      + (!last ? btn('gnext', `rd-big ${has || !mc ? 'gold' : 'line'}`, has || !mc ? 'Next question' : 'Skip this one')
        : btn('gsend', 'rd-big gold', G.busy ? 'Sending…' : 'Lock it in', G.busy || (mc && !any) ? 'disabled' : '') + (mc && !has && any && left ? `<p style="padding-top:8px;font-size:16px">${left} still blank. You can lock it in anyway.</p>` : ''))
      + (i ? `<div style="height:10px"></div>${btn('gback', 'rd-big line', `Back to question ${i}`, G.busy ? 'disabled' : '')}` : '<p style="padding-top:12px;font-size:16px">Every bus that plays earns points, right or wrong.</p>');
  }
  function puzzleHtml() {
    if (G.pz === 'err') return oops({ err: "The puzzle didn't load. Check your signal and try again." }, 'pz');
    const s = pzState; if (G.pz !== 'ok' || !s) return wait('Getting the puzzle…');
    if (s.error) return oops({ err: "The puzzle didn't load. Please try again." }, 'pz');
    if (!s.available) return gTitle('No puzzle today', 'Afternoon puzzles are Tuesday to Thursday.');
    if (!s.active && s.status === 'NotStarted') return gTitle('Not yet', 'The afternoon puzzle starts at 4:15, Tuesday to Thursday.');
    const word = s.gameType === 'Wordle', done = s.status === 'Solved' || s.status === 'Failed', won = s.status === 'Solved', busy = pzBusy ? 'disabled' : '';
    const guesses = s.guesses || [], n = word ? guesses.length : (s.clues || []).length, max = word ? Number(s.maxGuesses) || 6 : s.cluesTotal, at = word && !done ? n : n - 1;
    const name = { Clue: 'Name That Title', Wordle: 'Bus Wordle' }, list = s.puzzles || [];
    const pick = list.length < 2 ? '' : `<div class="rd-tabs" role="group" aria-label="Pick a puzzle">${list.map(p => btn(`gpz:${p.gameType}`, '', `${esc(name[p.gameType] || p.gameType)}${['Solved', 'Failed'].includes(p.status) ? ', done' : ''}`, `aria-pressed="${p.gameType === s.gameType}" ${busy}`)).join('')}</div>`;
    const lad = `<div class="rd-lad" aria-label="Points for each try">${(s.ladder || []).map((v, i) => `<i class="${i < at ? 'u' : i === at && (!done || won) ? 'on' : ''}">${Number(v) || 0}</i>`).join('')}</div>`;
    const head = done ? '' : `<div class="rd-pts" style="border:0;align-items:center"><b>${word ? `Guess ${n + 1} of ${max}` : `Clue ${n} of ${max}`}</b>${lad}</div>`;
    const msg = pzMsg ? `<p class="rd-err" role="alert" style="margin-top:10px">${esc(pzMsg)}</p>` : '';
    const sc = pzScores[s.gameType], end = !done ? '' : gTitle(won ? 'Solved!' : 'So close!', `${word ? 'The word was' : 'It was'} ${s.answerDisplay || ''}`)
      + (sc ? pts('Puzzle', `+${Number(sc.puzzlePoints) || 0}`) + pts('For playing', sc.participationAlreadyEarned ? 'already earned' : `+${Number(sc.participationBonus) || 0}`) + (sc.isDoublePoints ? pts('Double Points Day', '×2') : '') : '')
      + pts('Points', `+${Number(s.pointsEarned) || 0}`, 'tot') + btn('gtab:scores', 'rd-big gold', 'See the scores') + '<div style="height:14px"></div>';
    if (!word) {
      const clues = (s.clues || []).map((c, i) => { const g = guesses[i]; return `<p class="rd-note"><b>Clue ${i + 1}.</b> ${esc(c)}</p>${g && g.result !== 'Correct' ? `<p style="padding:0 14px 4px;font-size:15.5px;color:#CFC3DE">${g.action === 'Pass' ? 'Skipped' : `Not "${esc(g.input)}"`}</p>` : ''}`; }).join('');
      return pick + end + (done ? '' : gTitle(name.Clue, s.category || 'Movie or book')) + head + clues + (done ? '' : `<input class="rd-fld" data-draft="pz" value="${esc(S.draft.pz || '')}" placeholder="Your bus's guess" aria-label="Your bus's guess" autocomplete="off" autocapitalize="words" enterkeyhint="go" maxlength="100" style="margin:10px 0">${btn('gguess', 'rd-big gold', pzBusy ? 'Checking…' : 'Guess', busy)}<div style="height:10px"></div>${n < max ? btn('gpass', 'rd-big line', 'Next clue, for fewer points', busy) : ''}${msg}`);
    }
    const len = Number(s.wordLength) || 5, say1 = { G: 'right spot', Y: 'wrong spot', B: 'not in the word' }, rank = { G: 3, Y: 2, B: 1 }, best = {};
    guesses.forEach(g => [...(g.word || '')].forEach((c, i) => { const p = (g.pattern || '')[i]; if (!best[c] || rank[p] > rank[best[c]]) best[c] = p; }));
    const rows = Array.from({ length: done ? n : max }, (_, r) => `<div>${Array.from({ length: len }, (_x, c) => {
      const g = guesses[r], ch = g ? (g.word || '')[c] || '' : r === n && !done ? pzCur[c] || '' : '', p = g ? 'GYB'.includes((g.pattern || '')[c] || '-') ? g.pattern[c] : '' : '';
      return `<span class="${p || (ch ? 'f' : '')}" ${p ? `role="img" aria-label="${esc(ch)}, ${say1[p]}"` : ''}>${esc(ch)}</span>`;
    }).join('')}</div>`).join('');
    const kb = ['QWERTYUIOP', 'ASDFGHJKL', '>ZXCVBNM<'].map(r => `<div>${[...r].map(k => btn(`gkey:${k}`, `${k === '>' || k === '<' ? 'w' : ''} ${best[k] || ''}`, k === '>' ? (pzBusy ? '…' : 'ENTER') : k === '<' ? 'ERASE' : k, `${busy} ${best[k] ? `aria-label="${k}, ${say1[best[k]]}"` : ''}`)).join('')}</div>`).join('');
    return pick + end + (done ? '' : gTitle(name.Wordle, s.category ? `Hint: ${s.category}` : '')) + head + `<div class="rd-wg" style="--n:${len}">${rows}</div>` + (done ? '' : `<div class="rd-kb">${kb}</div>${msg}<p style="padding-top:10px;font-size:15.5px">Green: right spot. Gold: in the word, wrong spot. Gray: not in the word.</p>`);
  }
  function scoresHtml() {
    if (!G.rows) return wait('Getting the scores…');
    if (G.rows.err) return oops(G.rows, 'scores');
    const rows = Array.isArray(G.rows) ? G.rows : [], me = rows.findIndex(r => String(r.busNumber) === String(BUS_NUM));
    if (!rows.length) return gTitle('No scores yet', 'They start with the first game.');
    const row = i => { const r = rows[i]; return `<tr class="${i === me ? 'me' : ''}"><td>${i + 1}</td><td>Bus ${esc(r.busNumber)}${r.currentStreak > 1 ? `<span style="display:block;font-size:14px;font-weight:500">${Number(r.currentStreak)} days in a row</span>` : ''}</td><td>${Number(r.totalPoints) || 0}</td><td>${Number(r.weekPoints) || 0}</td><td>${Number(r.todayPoints) || 0}</td></tr>`; };
    return gTitle('Scoreboard') + `<table class="rd-sc"><thead><tr><th>#</th><th>Bus</th><th>Total</th><th>Week</th><th>Today</th></tr></thead><tbody>${rows.slice(0, 10).map((r, i) => row(i)).join('')}${me >= 10 ? `<tr><td colspan="5" style="text-align:center;padding:2px">…</td></tr>${row(me)}` : ''}</tbody></table>`;
  }
  function keyHtml() {
    if (!G.key) return wait('Checking…');
    if (G.key.err) return oops(G.key, 'answers');
    if (!G.key.available) return gTitle("Today's answers", G.key.reason && G.key.reason !== 'not_submitted' ? G.key.reason : 'These show after your bus plays.');
    return gTitle("Today's answers") + [...G.key.answers].sort((a, b) => a.questionNumber - b.questionNumber).map(a => `<p class="rd-note"><b>${esc(a.questionNumber)}.</b> ${esc(a.correctAnswerText || a.correctAnswer)}</p>`).join('');
  }
  function gamesHtml() {
    const tabs = `<div class="rd-tabs" role="group" aria-label="Games">${[['play', 'Play'], ['scores', 'Scores'], ['answers', 'Answers']].map(([k, l]) => btn(`gtab:${k}`, '', l, `aria-pressed="${G.tab === k}"`)).join('')}</div>`;
    const both = G.mode && bgGameIsActive && pzIsActive ? `<div style="height:14px"></div>${btn(G.mode === 'q' ? 'puzzle' : 'play', 'rd-big line', G.mode === 'q' ? 'Play the puzzle' : "Play today's questions")}` : '';
    const idle = () => gTitle('No game right now', 'Questions come in the morning. Puzzles start at 4:15, Tuesday to Thursday.') + btn('puzzle', 'rd-big line', "See today's puzzle");
    const body = G.tab === 'scores' ? scoresHtml() : G.tab === 'answers' ? keyHtml() : (G.mode === 'q' ? quizHtml() : G.mode === 'pz' ? puzzleHtml() : idle()) + both;
    const box = `<div style="height:14px"></div>${btn('gamebox', 'rd-big line', 'Game Box: Silly Stories, Window Hunt and more')}`;
    return `<div class="rd-v drk">${btn('home', 'rd-back', `${svg(ICON.back)}Back`)}${tabs}${body}${box}</div>`;
  }

  const VIEW = {
    games: gamesHtml,
    fam() {
      const f = famBy(S.fam); if (!f) return null;
      const s = route().find(x => x.fams.some(y => fkey(y) === fkey(f))), why = whyNot(f), at = textedAt(f), busy = S.pend || S.busy;
      if (f.noText) return page('', f.campers.join(' and '), [f.parent, s?.place].filter(Boolean).join(', '), `${why ? `<p class="rd-out" style="padding-bottom:8px">${NO}${esc(why)}</p>` : ''}<p class="lead">There is no phone number to text for this family. If you need them, call the office.</p><div class="rd-list"><a class="rd-li dark" href="tel:8453541466"><b>Call the office</b><span>845-354-1466</span></a></div>`);
      const quick = why || central() ? '' : `<p class="rd-q">${esc(quickText(f))}</p>${btn(`quick:${fkey(f)}`, 'rd-big', at ? `Texted at ${esc(at)}` : 'Send this', at || busy ? 'disabled' : '')}`;
      return page('', f.campers.join(' and '), [f.parent, s?.place].filter(Boolean).join(', '),
        `${f.campers.map(c => [c, awayWhy(f, c) || why]).filter(x => x[1]).map(x => `<p class="rd-out" style="padding-bottom:8px">${NO}${esc(`${x[0].split(' ')[0]}: ${x[1]}`)}</p>`).join('')}${bubbles(f.messages || [])}${quick}<div style="padding:14px 0 0"><textarea class="rd-fld" rows="3" data-draft="${esc(fkey(f))}" aria-label="Write your own text" placeholder="Or write your own. They can't text back.">${esc(S.draft[fkey(f)] || '')}</textarea></div>${btn(`own:${fkey(f)}`, 'rd-big', 'Send your text', `style="margin-top:8px" data-send ${S.draft[fkey(f)] ? '' : 'disabled'}`)}`);
    },
    crew() {
      const s = crewStop(S.crew); if (!s || s.out || noPhone(s)) return null;
      const key = `crew-${s.id}`, busy = S.pend || S.busy ? 'disabled' : '', first = s.staff[0].split(' ')[0];
      const list = Object.keys(CREW).filter(crewWords).map(kind => {
        const sent = crewLog(s).filter(m => m.kind === kind).pop();
        return btn(`crewsend:${s.id}:${kind}`, 'rd-li', `<b>${CREW[kind]}${sent ? `, sent ${esc(sent.at.split(' ')[0])}` : ''}</b><span>${esc(crewWords(kind))}</span>`, busy);
      }).join('');
      return page('', s.staff[0], `${[s.place, s.staff[1]].filter(Boolean).join(', ')}. ${first} can't text back. If you need an answer, call camp.`,
        `${S.err[s.id] ? `<p class="rd-err" role="alert">${esc(S.err[s.id])}</p>` : ''}${bubbles(crewLog(s).map(m => ({ dir: 'out', body: m.text, time: m.at })))}<div class="rd-list">${list}</div><div style="padding:6px 0 0"><textarea class="rd-fld" rows="3" maxlength="240" data-draft="${esc(key)}" aria-label="Write your own text to ${esc(first)}" placeholder="Or write your own. ${esc(first)} can't text back.">${esc(S.draft[key] || '')}</textarea></div>${btn(`crewown:${s.id}`, 'rd-big', 'Send your text', `style="margin-top:8px" data-send ${S.draft[key] && !busy ? '' : 'disabled'}`)}`);
    },
    all() {
      const n = families().filter(textable).length, geo = run() === 'PM' && !S.preview && !central() ? geoTexts() : [];
      return page('pur', 'Text the whole bus', `Goes to ${plural(n, 'family', 'families')}. Families with no one riding are skipped.`,
        `${busData.preparedMessages.type === 'broadcast' && !central() ? `<div class="rd-list">${li('fill', 'Use the arrival text', busData.preparedMessages.message)}</div>` : ''}${geo.length ? `<div class="rd-list">${geo.map(t => (t.sent ? `<p class="lead">${esc(t.label)}: already sent${t.at ? ` at ${esc(t.at)}` : ''}.</p>` : li(`geo:${t.id}`, t.label, t.message))).join('')}</div>` : ''}<textarea class="rd-fld" rows="4" data-draft="all" aria-label="Type your message" placeholder="Type your message">${esc(S.draft.all || '')}</textarea>${btn('sendall', 'rd-big gold', `Text ${plural(n, 'family', 'families')}`, `style="margin-top:12px;min-height:66px" data-send ${S.draft.all ? '' : 'disabled'}`)}`);
    },
    thread() {
      const c = allContacts.find(x => x.phone === S.thread); if (!c) return null;
      return page('', c.isAttendance ? 'Attendance' : c.isStaffMessage ? 'From camp' : c.parent, c.isAttendance ? 'Opening this tells camp you saw it.' : `To answer, text camp at 845-418-3337.`, `${bubbles((c.messages || []).slice(-15), true)}${btn('home', 'rd-big', 'Got it', 'style="margin-top:8px"')}`);
    },
    hold: () => {
      const j = S.hold; if (!j) return null;
      const what = j.kind === 'stop' || j.kind === 'quick' ? 'The 5 minutes text' : 'Your text';
      return `<div class="rd-v gld"><h1 style="font-size:40px;padding-top:18px">Still want to send this?</h1><p class="lead">${what} to ${esc(j.to)} didn't go out. Your phone locked or the app closed before it was sent. You tapped it at ${esc(j.at)}.</p>${j.text ? `<p class="rd-bub" style="margin:8px 0 16px">${esc(j.text)}</p>` : ''}${btn('holdsend', 'rd-big', 'Yes, send it now', 'style="min-height:66px"')}${btn('holddrop', 'rd-big line', "No, don't send", 'style="margin-top:10px"')}</div>`;
    },
    done: () => `<div class="rd-v grn">${btn('home', 'rd-back', `${svg(ICON.back)}Back`)}<h1 style="font-size:44px">Is everyone off the bus?</h1><p class="lead">Finish only when you're off the bus and the last camper has been dropped off. You can't take it back.</p>${btn('yesdone', 'rd-big gold', 'Yes, All Done', 'style="min-height:66px;margin-top:8px"')}${btn('home', 'rd-big line', 'Not yet', 'style="margin-top:10px"')}</div>`,
    camp: () => page('gld', 'Reach camp', '', `<div class="rd-list"><a class="rd-li dark" href="tel:8453541466"><b>Call the office</b><span>845-354-1466</span></a><a class="rd-li" href="sms:8454183337"><b>Text camp</b><span>845-418-3337, text only</span></a>${li('share', 'Share my location', 'If the GPS tracker counselor is absent, or camp asks')}</div>`),
    pickas: () => {
      const grid = (t, p, nums) => `<h2 style="font-size:20px;padding-top:14px">${t}</h2><p class="lead" style="padding-bottom:8px">${esc(p)}</p><div style="display:flex;flex-wrap:wrap;gap:8px">${nums.map(n => btn(`shownas:${n}`, `rd-big${n === shownAs() ? '' : ' line'}`, n, `style="width:64px;padding-left:0;padding-right:0;text-align:center" aria-label="Bus ${n}${n === shownAs() ? ', showing now' : ''}"`)).join('')}</div>`;
      const r = busData.loadedChoices || [], c = busData.centralChoices || [];
      return page('', 'Show another bus', 'Demo only. The people are made up.', `${shownAs() ? `<div class="rd-list">${li('shownas:', 'Back to Bus 58', 'The sample road')}</div>` : ''}${r.length ? grid('Neighborhood buses', `${busData.loadedFrom}. The stop order, times and number of people are the ones loaded in Dispatch.`, r) : '<p class="lead">To see neighborhood buses, load a file with Check Routes in Dispatch.</p>'}${c.length ? grid('Central stop buses', 'Signs, stops and texts from the BusStops tab.', c) : ''}<div style="height:20px"></div>`);
    },
    menu: () => page('', 'Menu', busData.demoMode ? `Bus ${BUS_NUM} demo. The stops and most of the families are made up.` : '', `<div class="rd-list">${busData.demoMode ? `${S.preview ? li('live', 'Stop the preview', 'Back to the run for right now') : li('preview', `See the ${run() === 'AM' ? 'afternoon' : 'morning'} road`, 'A preview. Nothing is sent.')}${li('pickas', 'Show another bus', shownAs() ? `Showing Bus ${shownAs()}` : 'Loaded routes and central stop buses')}` : ''}${li('old', 'Switch to Bus Comms 1.0', 'The version from 2026. You can switch back any time.')}${li('logout', 'Switch bus or log out', '')}</div>`),
  };

  // ── DRAWING ─────────────────────────────────────────────
  const DASH = [['Text all', ICON.horn, 'all'], ['Attendance', ICON.att, ''], ['Games', ICON.game, 'games'], ['What if', ICON.what, 'whatif'], ['Camp', ICON.camp, 'camp']];
  let lastMain = '', lastSign = '', lastDash = '', lastTools = null;
  function put(node, html) { node.innerHTML = html; }

  function draw(force) {
    if (!root || root.hidden) return;
    root.className = run() === 'AM' ? 'am' : 'pm';
    const s = sign(), sg = `<span class="rd-num">${esc(shownAs() || BUS_NUM)}</span><div class="rd-msg"><b>${esc(s.t)}</b><span>${esc(s.s)}</span></div>${s.act ? btn(s.act[1], 'rd-act', esc(s.act[0])) : ''}`;
    if (sg !== lastSign) {
      const had = el.sign.contains(document.activeElement);
      el.sign.setAttribute('aria-live', S.pend ? 'off' : 'polite'); // don't read out every second
      put(el.sign, sg); lastSign = sg;
      if (had) el.sign.querySelector('button')?.focus({ preventScroll: true });
    }
    const train = document.getElementById('trainingBanner')?.style.display === 'block';
    el.train.hidden = !train && !S.preview && !shownAs();
    el.train.textContent = S.preview ? `Preview of the ${run() === 'AM' ? 'morning' : 'afternoon'}. Nothing is sent.` : train ? 'Training Mode. Texts are not actually sent.' : `Demo. Bus 58 shown as Bus ${shownAs()}.`;
    const dash = DASH.map(([l, d, v]) => (v ? btn(v, `${v === S.view ? 'on' : ''}`, `${svg(d, 26)}${l}`) : `<a class="w" href="${esc(document.getElementById('navAttendance').href)}" target="_blank" rel="noopener noreferrer">${svg(d, 26)}${l}</a>`)).join('');
    if (dash !== lastDash) { put(el.dash, dash); lastDash = dash; }

    // The held text and All Done questions need an answer first, so they get the whole screen.
    el.tools.hidden = S.view === 'hold' || S.view === 'done' || inGames(); // the games need the room
    if (S.find !== lastTools) { put(el.tools, toolsHtml()); lastTools = S.find; } // only when it changes, so typing is never interrupted

    let html = S.view ? VIEW[S.view]() : roadHtml();
    if (html === null) { S.view = ''; html = roadHtml(); }
    if (!force && html === lastMain) return;
    const box = document.activeElement, typing = el.main.contains(box) && /^(TEXTAREA|INPUT)$/.test(box.tagName);
    if (typing && !force) return; // never redraw under someone's thumbs
    const was = el.main.contains(box) ? box.dataset.a : '', top = el.main.scrollTop;
    put(el.main, html); lastMain = html; el.main.scrollTop = top;
    if (was) [...el.main.querySelectorAll('[data-a]')].find(b => b.dataset.a === was)?.focus({ preventScroll: true });
  }
  function follow() {
    const card = el.main.querySelector('[data-open]');
    if (card) el.main.scrollTop += card.getBoundingClientRect().top - el.main.getBoundingClientRect().top - 72;
  }
  function go(view, more) {
    document.activeElement?.blur();
    Object.assign(S, { view, move: '' }, more); draw(true);
    if (view) { el.main.scrollTop = 0; el.main.querySelector('h1')?.setAttribute('tabindex', '-1'); el.main.querySelector('h1')?.focus({ preventScroll: true }); } else follow();
  }
  function drive(id) {
    const list = route(), from = list.indexOf(current(list)), to = list.findIndex(s => s.id === id);
    memo().at = id; keep();
    S.find = false; S.q = '';
    go('', { at: id, move: to > from ? 'down' : to < from ? 'up' : '' });
    S.move = ''; lastMain = ''; // a later refresh must not replay the drive
  }

  // ── TAPS ────────────────────────────────────────────────
  const TAP = {
    undo, home: () => go(''), all: () => go(S.view === 'all' ? '' : 'all'), camp: () => go(S.view === 'camp' ? '' : 'camp'), pickas: () => go('pickas'), menu: () => go(S.view === 'menu' ? '' : 'menu', { find: false, q: '' }),
    at: drive, next: drive, text: textStop, fam: p => go('fam', { fam: p, say: null }),
    quick: p => { const f = famBy(p); go(''); queue({ kind: 'quick', phone: p, to: f.parent, text: quickText(f) }); },
    hold: () => go('hold'),
    holdsend: () => { const j = S.hold; S.hold = null; go(''); start(j); },
    holddrop: () => { const j = S.hold; S.hold = null; remember(null); putBack(j); go(''); say('Not sent', `Nothing went to ${j.to}`); },
    own: p => { const t = (S.draft[p] || '').trim(); if (!t) return; if (S.hold) return go('hold'); delete S.draft[p]; go(''); queue({ kind: 'own', phone: p, to: famBy(p).parent, text: t }); },
    fill: () => { S.draft.all = busData.preparedMessages.message; go('all'); },
    sendall: () => { const t = (S.draft.all || '').trim(); if (!t) return; if (S.hold) return go('hold'); delete S.draft.all; go(''); queue({ kind: 'all', to: plural(families().filter(textable).length, 'family', 'families'), text: t }); },
    crew: id => go('crew', { crew: id, say: null }),
    crewfive: id => { const s = crewStop(id), [one, ...more] = [s, ...(s?.crew || [])].filter(x => x && !x.out && !noPhone(x) && !crewAt(x)); if (one) textCrew(one.id, 'five', '', more); },
    crewsend: p => { if (S.hold) return go('hold'); const [id, kind] = p.split(':'); go(''); textCrew(id, kind); },
    crewown: id => { const key = `crew-${id}`, t = (S.draft[key] || '').trim(); if (!t) return; if (S.hold) return go('hold'); delete S.draft[key]; go(''); textCrew(id, 'own', t); },
    geo: id => { const t = geoTexts().find(x => x.id === id); if (!t) return; go(''); queue({ kind: 'geo', id, to: 'everyone riding', text: t.message }); },
    tell: id => {
      const s = centralText(id); if (!s || s.at || !s.to.length) return;
      delete S.err[id]; queue({ kind: 'told', id, to: plural(s.to.length, 'family', 'families'), text: s.send.text });
    },
    shownas: n => { // demo only
      if (S.hold) return go('hold'); if (sending()) return;
      if (n) localStorage.setItem('dkRoadAs', n); else localStorage.removeItem('dkRoadAs');
      go('', { preview: '', at: null, err: {}, find: false, q: '' }); say('Changing…', n ? `Showing Bus ${n}` : 'Back to Bus 58');
      loadContacts().then(() => { saved = null; S.say = null; go(''); });
    },
    thread: p => {
      const c = allContacts.find(x => x.phone === p); if (!c) return;
      c.unread = 0;
      fetch('/api/mark-read', { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-api-key': API_KEY }, body: JSON.stringify({ busNumber: BUS_NUM, parentPhone: p }) }).catch(() => {});
      go('thread', { thread: p });
    },
    find: () => { go('', { find: true }); el.main.scrollTop = 0; document.getElementById('rdFind').focus(); },
    unfind: () => go('', { find: false, q: '' }),
    retry: () => { say('Checking…', 'Getting your list'); loadContacts().then(() => { S.say = null; draw(); }); },
    done: () => { if (!doneAt()) go('done', { say: null }); }, yesdone: sendDone,
    games: () => (inGames() ? go('') : openG(pzIsActive ? 'pz' : bgGameIsActive ? 'q' : '', pzIsActive || bgGameIsActive ? 'play' : 'scores')), play: () => openG('q'), puzzle: () => openG('pz'),
    gtab: t => { G.tab = t; draw(true); el.main.scrollTop = 0; if (t === 'scores') loadRows(); if (t === 'answers') loadKey(); },
    gload: k => ({ q: loadQs, pz: loadPz, scores: loadRows, answers: loadKey })[k](),
    gpick: l => { G.ans[G.i] = l; draw(true); }, gnext: () => { G.i++; draw(true); el.main.scrollTop = 0; }, gback: () => { G.i--; draw(true); el.main.scrollTop = 0; }, gsend: sendGame,
    gpz: t => { if (t === pzSelected || pzBusy) return; pzSelected = t; pzCur = ''; pzMsg = ''; delete S.draft.pz; loadPz(); },
    gkey: k => { pzKey({ '>': '⏎', '<': '⌫' }[k] || k); redraw(); },
    gpass: () => pzSend({ pass: true }),
    gguess: () => { const v = (S.draft.pz || '').trim(); if (!v) { pzMsg = 'Type a guess first.'; return redraw(); } el.main.querySelector('[data-draft]')?.blur(); pzSend({ guess: v }).then(() => { if (!pzMsg) delete S.draft.pz; redraw(); }); },
    whatif: () => openWhatIf(), gamebox: () => openGameBox(), share: () => shareCounselorLocation(),
    preview: () => { if (S.hold) return go('hold'); if (sending()) return; go('', { preview: run() === 'AM' ? 'PM' : 'AM', at: null, err: {} }); },
    live: () => go('', { preview: '', at: null, err: {} }),
    old: () => { if (S.hold) return go('hold'); if (sending()) return; localStorage.setItem('dkRoadOff', '1'); S.view = ''; render(); },
    logout: () => {
      if (S.hold) return go('hold');
      if (sending()) return;
      logoutSession();
    },
  };

  function build() {
    const css = document.createElement('style'); css.textContent = CSS; document.head.appendChild(css);
    root = document.createElement('div'); root.id = 'road'; root.hidden = true;
    root.innerHTML = '<div class="rd-in"><header class="rd-sign"></header><div class="rd-train" hidden></div><div class="rd-tools"></div><main class="rd-main"></main><nav class="rd-dash" aria-label="Dashboard"></nav></div>';
    el = { sign: root.querySelector('header'), train: root.querySelector('.rd-train'), tools: root.querySelector('.rd-tools'), main: root.querySelector('main'), dash: root.querySelector('nav') };
    document.body.appendChild(root);
    const ret = document.createElement('button'); ret.id = 'rdReturn'; ret.type = 'button'; ret.hidden = true; ret.textContent = 'Back to Bus Comms 2.0';
    ret.onclick = () => { localStorage.removeItem('dkRoadOff'); if (currentContact) showContacts(); render(); }; document.body.appendChild(ret); el.ret = ret;

    root.addEventListener('click', e => {
      const b = e.target.closest('[data-a]'); if (!b || b.disabled) return;
      const [name, ...rest] = b.dataset.a.split(':'); TAP[name]?.(rest.join(':'));
    });
    root.addEventListener('input', e => {
      if (e.target.id === 'rdFind') { S.q = e.target.value; S.view = ''; draw(true); el.main.scrollTop = 0; return; }
      const k = e.target.dataset.draft; if (!k) return;
      S.draft[k] = e.target.value; lastMain = '';
      const send = el.main.querySelector('[data-send]'); if (send) send.disabled = !e.target.value.trim() || !!S.busy;
    });
    root.addEventListener('keydown', e => { // a real keyboard in the games
      if (!inGames() || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === 'Enter' && e.target.dataset?.draft === 'pz') { e.preventDefault(); TAP.gguess(); }
      else if (e.target.tagName !== 'INPUT' && G.tab === 'play' && G.mode === 'pz' && pzState?.gameType === 'Wordle' && pzState.active && /^([a-z]|Backspace)$/i.test(e.key)) { e.preventDefault(); pzKey(e.key === 'Backspace' ? '⌫' : e.key.toUpperCase()); redraw(); }
    });
    document.addEventListener('visibilitychange', () => (document.hidden ? hold() : draw()));
    window.addEventListener('pagehide', hold);
    // Bus Comms 1.0 still runs underneath. When one of its notices changes, so does the sign.
    const watch = new MutationObserver(() => draw());
    ['staleNotice', 'gamesLiveBar', 'puzzleLiveBar', 'doublePtsBanner', 'weeklyAward', 'trainingBanner'].forEach(id => { const n = document.getElementById(id); if (n) watch.observe(n, { attributes: true, attributeFilter: ['class', 'style'] }); });
    new MutationObserver(() => { if (!inGames() || G.mode !== 'pz' || G.pz !== 'ok') return; redraw(); if (['Solved', 'Failed'].includes(pzState?.status)) el.main.scrollTop = 0; }).observe(document.getElementById('bgModalBody'), { childList: true }); // 1.0 redraws the puzzle after each guess
  }

  // Called by index.html after every list refresh.
  function render() {
    if (!busData.preparedMessages) return hide();
    if (!root) build();
    const first = root.hidden;
    root.hidden = isOff(); el.ret.hidden = !isOff();
    if (root.hidden) return;
    draw(first);
    if (first) { if (!S.hold && !S.pend) recall(); if (S.hold) go('hold'); else follow(); }
  }
  function hide() {
    if (!root) return;
    clearInterval(tick); S.pend = null; // still remembered, so the counselor is asked when they're back
    root.hidden = true; el.ret.hidden = true;
    S.hold = null;
    Object.assign(S, { view: '', find: false, q: '', preview: '', draft: {}, err: {}, say: null });
    G = G0(); saved = null; lastMain = lastSign = lastDash = ''; lastTools = null;
  }
  window.Road = { render, hide };
})();
