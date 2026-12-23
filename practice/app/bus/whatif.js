// whatif.js — "What if..?" staff help tool for the Bus PWA.
// Loaded lazily by openWhatIf() in index.html on the first tap of the ? button, and
// precached by sw.js, so it never touches the PWA's startup path and still opens
// offline. Card text comes from /api/whatif/cards (cached in localStorage by
// prefetchWhatIfCards in index.html). Every piece of sheet text is rendered with
// textContent; only the trusted ICONS constants below are written as SVG markup.
// The "Fun on the bus" door also shows this week's featured Game Box games (read from
// the Game Box copy saved on the phone, dkGameBox). Tapping one closes What if..? and
// opens that game with window.openGameBox(id). Never shown in the urgent door.
(function () {
  'use strict';
  if (window.WhatIf) return;

  const STORE_KEY = 'dkWhatIf';
  const STALE_MS  = 60 * 60 * 1000;
  const DOORS = [
    { id: 'urgent', label: "Something's wrong" },
    { id: 'kids',   label: 'Kids & behavior' },
    { id: 'fun',    label: 'Fun on the bus' },
  ];
  const DEFAULTS = {
    quick_mode_morning:   '7:30-9:30',
    quick_mode_afternoon: '16:00-17:45',
    safety_line:          'Your safety and your campers’ safety come first. Keep everyone safe, then call camp. If you believe a life is at risk, call 911 first.',
    nurse_line_morning:   'Morning run: bring the camper to the nurse as soon as you arrive at camp.',
    nurse_line_afternoon: 'Afternoon run: call or text camp right away so we can reach the family.',
    medical_reminder:     'Bus counselors don’t give medicine or treatment. Comfort the camper, stay with them, and tell camp.',
    welcome_line:         'Not sure what to do next? That’s what this is for.',
    thanks_default:       'Thanks for checking. That’s what great counselors do.',
  };

  const ICONS = {
    shield: 'M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6z',
    phone: 'M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2',
    text: 'M4 5h16v11H8l-4 4z',
    camp: 'M3 20h18M5 20L12 5l7 15M10 20l2-4 2 4',
    siren: 'M7 18v-6a5 5 0 0 1 10 0v6M5 18h14v3H5zM12 2v2M4.2 5.2l1.4 1.4M19.8 5.2l-1.4 1.4',
    nurse: 'M4 8h16v12H4zM9 8V5h6v3M12 11v6M9 14h6',
    bus: 'M5 4h14a1 1 0 0 1 1 1v12H4V5a1 1 0 0 1 1-1zM4 11h16M7 17v2M17 17v2M7 14h.01M17 14h.01',
    seats: 'M5 3v11h6M5 14v6M11 11v9M13 3v11h6M13 14v6M19 11v9',
    split: 'M12 4v16M10 12H4M4 12l3-3M4 12l3 3M14 12h6M20 12l-3-3M20 12l-3 3',
    count: 'M5 5v14M9 5v14M13 5v14M17 5v14M3 15l18-6',
    check: 'M5 12l5 5 9-10',
    clock: 'M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0M12 7v5l3 3',
    walk: 'M6 7.5C6 5.5 6.8 4 8 4s2 1.5 2 3.5S9.2 11 8 11 6 9.5 6 7.5zM7 13h2v2H7zM14 12.5c0-2 .8-3.5 2-3.5s2 1.5 2 3.5-.8 3.5-2 3.5-2-1.5-2-3.5zM15 18h2v2h-2z',
    eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM9 12a3 3 0 1 0 6 0a3 3 0 1 0-6 0',
    bag: 'M6 7h12l-1 13H7zM9 7a3 3 0 0 1 6 0',
    'stop-hand': 'M7 11V6a1.5 1.5 0 0 1 3 0v4M10 10V4.5a1.5 1.5 0 0 1 3 0V10M13 10V5.5a1.5 1.5 0 0 1 3 0V11M16 11V8a1.5 1.5 0 0 1 3 0v6a7 7 0 0 1-7 7h-1a6 6 0 0 1-5-3l-2.5-4a1.5 1.5 0 0 1 2.5-1.6L7 14',
    quiet: 'M3 10v4h4l5 4V6L7 10zM16 12h5',
    calm: 'M2 9c3-3 5-3 8 0s5 3 8 0 3-2 4-1M2 15c3-3 5-3 8 0s5 3 8 0 3-2 4-1',
    talk: 'M3 5h12v8H8l-3 3v-3H3zM17 9h4v8h-2v3l-3-3h-4v-2',
    ear: 'M7 10a5 5 0 0 1 10 0c0 3-3 4-3 7a3 3 0 0 1-5.5 1.5M10 10a2 2 0 0 1 4 0',
    pencil: 'M4 20l1-5L16 4l4 4L9 19zM14 6l4 4',
    heart: 'M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z',
    buddy: 'M5 8a3 3 0 1 0 6 0a3 3 0 1 0-6 0M13 8a3 3 0 1 0 6 0a3 3 0 1 0-6 0M2 20a6 6 0 0 1 12 0M10 20a6 6 0 0 1 12 0',
    fair: 'M12 4v16M8 20h8M5 7h14M5 7l-3 6h6zM19 7l-3 6h6z',
    list: 'M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01',
    choice: 'M12 21v-7M12 14L6 6M12 14l6-8M6 6h3M6 6v3M18 6h-3M18 6v3',
    music: 'M9 18V5l11-2v13M3 18a3 3 0 1 0 6 0a3 3 0 1 0-6 0M14 16a3 3 0 1 0 6 0a3 3 0 1 0-6 0',
    game: 'M6 8h12a4 4 0 0 1 0 8H6a4 4 0 0 1 0-8zM8 10v4M6 12h4M15 11h.01M17 13h.01',
    star: 'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z',
    sun: 'M8 12a4 4 0 1 0 8 0a4 4 0 1 0-8 0M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4',
    sunset: 'M7 17a5 5 0 0 1 10 0M2 17h20M5 21h14M12 8v3M4.2 10.2l1.4 1.4M19.8 10.2l-1.4 1.4',
    close: 'M6 6l12 12M18 6L6 18',
    back: 'M15 6l-6 6 6 6',
    chevron: 'M9 6l6 6-6 6',
    down: 'M6 9l6 6 6-6',
    arrow: 'M12 4v14M6 12l6 6 6-6',
  };

  const CSS = `
.wi-overlay{position:fixed;inset:0;z-index:150;background:rgba(26,16,48,.55);display:none;align-items:flex-end}
.wi-overlay.open{display:flex}
.wi-sheet{background:var(--cream);width:100%;max-height:92dvh;overflow-y:auto;border-radius:18px 18px 0 0;padding:0 14px calc(18px + var(--safe-bottom));-webkit-overflow-scrolling:touch}
.wi-handle{width:44px;height:5px;border-radius:3px;background:var(--purple-border);margin:10px auto 6px}
.wi-head{display:flex;align-items:flex-start;gap:10px;padding:4px 4px 10px}
.wi-head-text{flex:1;display:flex;flex-direction:column;gap:4px}
.wi-title{font-size:26px;font-weight:900;color:var(--purple)}
.wi-sub{font-size:15px;color:var(--muted)}
.wi-iconbtn{width:44px;height:44px;border-radius:50%;border:none;background:var(--purple-light);color:var(--purple);display:flex;align-items:center;justify-content:center;flex-shrink:0;cursor:pointer}
.wi-back{display:flex;align-items:center;gap:4px;min-height:44px;padding:0 6px;background:none;border:none;color:var(--purple);font-size:15px;font-weight:800;cursor:pointer}
.wi-chip{display:inline-block;padding:4px 10px;border-radius:999px;background:var(--gold-light);color:#7A4A00;font-size:12px;font-weight:800;letter-spacing:.5px;text-transform:uppercase}
.wi-chip.prep{background:#E3F4EF;color:#0F5B46;text-transform:none;letter-spacing:0}
.wi-safety{display:flex;align-items:center;gap:10px;padding:12px 14px;background:var(--purple);border-radius:12px;margin-bottom:12px}
.wi-safety span{flex:1;font-size:15px;font-weight:700;color:#fff;line-height:1.3}
.wi-safety a{padding:10px 12px;border-radius:8px;background:var(--gold);color:var(--purple);font-size:14px;font-weight:900;text-decoration:none;white-space:nowrap}
.wi-tabs{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px;padding:4px;background:var(--paper);border-radius:12px;margin-bottom:10px}
.wi-tab{min-height:50px;border:none;border-radius:9px;background:transparent;color:#5E564D;font-size:13px;font-weight:800;line-height:1.2;font-family:inherit;cursor:pointer}
.wi-tab[aria-selected="true"]{background:#fff;color:var(--purple);font-weight:900;box-shadow:0 1px 3px rgba(0,0,0,.12)}
.wi-search{width:100%;padding:12px 14px;border:1.5px solid #E5E0D8;border-radius:10px;background:#fff;font-size:16px;font-family:inherit;margin-bottom:10px;color:var(--ink)}
.wi-list{display:flex;flex-direction:column;gap:8px}
.wi-row{display:flex;align-items:center;gap:12px;width:100%;min-height:52px;padding:12px 14px;background:#fff;border:1px solid #E5E0D8;border-radius:12px;text-align:left;font-family:inherit;color:var(--ink);cursor:pointer}
.wi-row-title{flex:1;font-size:16px;font-weight:700}
.wi-gb{background:#FEF3DC;border:1.5px solid #F5C77A;border-radius:14px;padding:12px;margin-bottom:10px}
.wi-gb-h{font-size:12px;font-weight:800;letter-spacing:.5px;text-transform:uppercase;color:#7A4A00;margin:0 0 8px}
.wi-gb .wi-row{border-color:#F5C77A}
.wi-row-dot{width:34px;height:34px;border-radius:50%;background:var(--gold-light);display:flex;align-items:center;justify-content:center;flex-shrink:0}
.wi-empty{padding:18px 6px;text-align:center;color:var(--muted);font-size:15px}
.wi-foot{text-align:center;font-size:12px;color:#6B6359;padding:12px 0 2px}
.wi-h1{margin:2px 4px 12px;font-size:26px;font-weight:900;color:var(--purple);line-height:1.15}
.wi-label{display:block;font-size:12px;font-weight:800;letter-spacing:1.5px;color:#6B6359;margin:4px 4px 8px}
.wi-step{display:flex;gap:12px;align-items:center;padding:10px 12px;background:#fff;border:1px solid #E5E0D8;border-radius:12px;margin-bottom:8px}
.wi-step-text{font-size:16px;line-height:1.35}
.wi-step-icon{position:relative;width:42px;height:42px;border-radius:50%;background:var(--gold-light);display:flex;align-items:center;justify-content:center;flex-shrink:0}
.wi-step-num{position:absolute;right:-4px;top:-4px;width:19px;height:19px;border-radius:50%;background:var(--purple);color:var(--gold);font-size:11px;font-weight:900;display:flex;align-items:center;justify-content:center}
.wi-nurse{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:4px 0 6px}
.wi-nurse-box{position:relative;padding:12px 10px 10px;border-radius:12px;background:#fff;border:1.5px solid #E5E0D8;display:flex;flex-direction:column;align-items:center;gap:4px;text-align:center}
.wi-nurse-box.now{background:var(--gold-light);border:2px solid var(--gold)}
.wi-nurse-box b{font-size:12px;letter-spacing:1px;color:#6B6359}
.wi-nurse-box span{font-size:14px;font-weight:800;color:var(--purple);line-height:1.25}
.wi-now{position:absolute;top:-9px;right:8px;padding:1px 8px;border-radius:999px;background:var(--purple);color:var(--gold);font-size:10px;font-weight:900;letter-spacing:1px}
.wi-note{font-size:13px;color:#6B4A00;margin:0 4px 12px}
.wi-actions{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin:4px 0 12px}
.wi-btn{min-height:52px;border-radius:10px;font-size:16px;font-weight:900;text-decoration:none;display:flex;align-items:center;justify-content:center;gap:8px;box-sizing:border-box}
.wi-btn.primary{background:var(--purple);color:#fff}
.wi-btn.outline{background:#fff;border:2px solid var(--purple);color:var(--purple)}
.wi-btn.gold{background:var(--gold);color:var(--purple)}
.wi-more{width:100%;min-height:44px;padding:0 14px;border-radius:10px;border:none;background:var(--purple-light);color:var(--purple);font-size:15px;font-weight:800;font-family:inherit;display:flex;align-items:center;justify-content:space-between;cursor:pointer}
.wi-deeper{padding:12px 14px;margin-top:8px;border-radius:10px;background:#fff;border:1px solid #E5E0D8;font-size:15px;line-height:1.5;white-space:pre-line}
.wi-thanks{display:flex;align-items:center;gap:10px;padding:14px 4px 4px;margin-top:12px;border-top:1px solid #E5E0D8}
.wi-thanks span{font-size:14px;color:var(--purple);font-weight:700;line-height:1.35}
.wi-diagram{background:#fff;border:1px solid #E5E0D8;border-radius:14px;padding:14px;margin:4px 0 12px}
.wi-q{padding:12px;border-radius:12px;background:var(--purple);color:#fff;text-align:center;font-size:16px;font-weight:800;line-height:1.3}
.wi-branches{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
.wi-branch{display:flex;flex-direction:column;align-items:center}
.wi-stem{width:2px;height:12px;background:var(--purple)}
.wi-pill{padding:3px 10px;border-radius:999px;font-size:12px;font-weight:900;border:1.5px solid var(--purple);color:var(--purple);background:var(--purple-light)}
.wi-pill.yes{background:var(--gold);border-color:var(--gold)}
.wi-node{width:100%;box-sizing:border-box;padding:10px 8px;border-radius:12px;display:flex;flex-direction:column;align-items:center;gap:4px;text-align:center;font-size:15px;font-weight:900;color:var(--purple);background:#fff;border:1.5px solid var(--purple)}
.wi-node.gold{background:var(--gold);border-color:var(--gold)}
.wi-node.soft{background:var(--gold-light);border-color:var(--gold)}
.wi-node.dark{background:var(--purple);color:#fff}
.wi-bus{width:132px;flex-shrink:0;box-sizing:border-box;padding:10px 8px;border:3px solid var(--purple);border-radius:20px 20px 8px 8px;background:var(--cream);display:flex;flex-direction:column;gap:5px;position:relative}
.wi-busrow{display:flex;justify-content:space-between;align-items:center;height:22px}
.wi-seat{width:40px;height:22px;border-radius:4px;box-sizing:border-box;background:var(--purple-light);border:1px solid var(--purple-border);font-size:12px;font-weight:900;display:flex;align-items:center;justify-content:center;color:var(--purple)}
.wi-seat.a{background:var(--gold);border-color:var(--gold)}
.wi-seat.b{background:var(--purple);border-color:var(--purple);color:#fff}
.wi-you{width:22px;height:22px;border-radius:50%;background:var(--purple);color:var(--gold);font-size:8px;font-weight:900;display:flex;align-items:center;justify-content:center}
.wi-aisle{position:absolute;left:62px;top:40px;bottom:40px;border-left:3px dashed var(--gold)}
.wi-legend{flex:1;display:flex;flex-direction:column;gap:10px;justify-content:center;font-size:14px;line-height:1.35}
.wi-legend div{display:flex;gap:8px;align-items:flex-start}
.wi-badge{width:24px;height:24px;border-radius:50%;background:var(--gold);color:var(--purple);font-size:12px;font-weight:900;display:flex;align-items:center;justify-content:center;flex-shrink:0}
`;

  const state = { door: 'urgent', query: '', data: null, quick: true, pinged: new Set() };
  let overlay = null;
  let sheet = null;

  // ── tiny DOM helpers ───────────────────────────────────
  function el(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function icon(name, size, color) {
    const d = ICONS[name];
    if (!d) return null;
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('width', size || 22);
    svg.setAttribute('height', size || 22);
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', color || 'currentColor');
    svg.setAttribute('stroke-width', '2');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    svg.setAttribute('aria-hidden', 'true');
    const p = document.createElementNS(ns, 'path');
    p.setAttribute('d', d);
    svg.appendChild(p);
    return svg;
  }
  function add(parent, ...kids) { kids.forEach(k => k && parent.appendChild(k)); return parent; }

  // ── data ───────────────────────────────────────────────
  function readStore() {
    try { return JSON.parse(localStorage.getItem(STORE_KEY) || 'null'); } catch { return null; }
  }
  function settings() {
    return Object.assign({}, DEFAULTS, (state.data && state.data.settings) || {});
  }
  async function refresh() {
    const stored = readStore();
    const v = stored && stored.data && stored.data.version ? '?v=' + encodeURIComponent(stored.data.version) : '';
    const key = typeof API_KEY !== 'undefined' ? API_KEY : '';
    const res = await fetch('/api/whatif/cards' + v, { headers: { 'x-api-key': key } });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const data = await res.json();
    const next = data.unchanged && stored ? Object.assign({}, stored, { savedAt: Date.now() })
                                          : { data, savedAt: Date.now() };
    try { localStorage.setItem(STORE_KEY, JSON.stringify(next)); } catch { /* storage full: still use it */ }
    return next.data;
  }
  function ping(id) {
    if (state.pinged.has(id)) return;
    state.pinged.add(id);
    const key = typeof API_KEY !== 'undefined' ? API_KEY : '';
    fetch('/api/whatif/open', {
      method: 'POST', keepalive: true,
      headers: { 'Content-Type': 'application/json', 'x-api-key': key },
      body: JSON.stringify({ id }),
    }).catch(() => {});
  }

  // ── time & camp numbers ────────────────────────────────
  function minutes(hm) { const [h, m] = hm.split(':').map(Number); return h * 60 + m; }
  function inWindow(spec, now) {
    const parts = String(spec || '').split('-');
    if (parts.length !== 2) return false;
    const t = now.getHours() * 60 + now.getMinutes();
    return t >= minutes(parts[0]) && t <= minutes(parts[1]);
  }
  function campHref(kind) {
    const a = document.querySelector('#campPopover a[href^="' + kind + ':"]');
    return a ? a.getAttribute('href') : null;
  }

  // ── shared pieces ──────────────────────────────────────
  function safetyStrip() {
    const wrap = el('div', 'wi-safety');
    add(wrap, icon('shield', 22, '#F5A623'), el('span', null, settings().safety_line));
    const tel = campHref('tel');
    if (tel) { const a = el('a', null, 'Call camp'); a.href = tel; add(wrap, a); }
    return wrap;
  }
  function callButtons(withNine11) {
    const row = el('div', 'wi-actions');
    if (withNine11) {
      const a = el('a', 'wi-btn gold'); a.href = 'tel:911';
      add(a, icon('siren', 20), document.createTextNode('Call 911'));
      add(row, a);
    }
    const tel = campHref('tel');
    if (tel) {
      const a = el('a', 'wi-btn primary'); a.href = tel;
      add(a, icon('phone', 18, '#F5A623'), document.createTextNode('Call camp'));
      add(row, a);
    }
    const sms = campHref('sms');
    if (sms && !withNine11) {
      const a = el('a', 'wi-btn outline'); a.href = sms;
      add(a, icon('text', 18), document.createTextNode('Text camp'));
      add(row, a);
    }
    return row.children.length ? row : null;
  }
  function header(onBack) {
    const head = el('div', 'wi-head');
    if (onBack) {
      const b = el('button', 'wi-back'); b.type = 'button';
      add(b, icon('back', 18), document.createTextNode('What if..?'));
      b.addEventListener('click', onBack);
      add(head, b, el('div', 'wi-head-text'));
    } else {
      const t = el('div', 'wi-head-text');
      add(t, el('div', 'wi-title', 'What if..?'), el('div', 'wi-sub', settings().welcome_line));
      if (!state.quick) add(t, el('span', 'wi-chip prep', 'Prep time · deeper tips shown'));
      add(head, t);
    }
    const x = el('button', 'wi-iconbtn'); x.type = 'button';
    x.setAttribute('aria-label', 'Close');
    add(x, icon('close', 20));
    x.addEventListener('click', close);
    add(head, x);
    return head;
  }

  // ── home: doors, search, list ──────────────────────────
  function renderHome() {
    sheet.replaceChildren(el('div', 'wi-handle'), header(null));
    if (state.door === 'urgent' && !state.query) sheet.appendChild(safetyStrip());

    const tabs = el('div', 'wi-tabs'); tabs.setAttribute('role', 'tablist');
    DOORS.forEach(d => {
      const t = el('button', 'wi-tab', d.label); t.type = 'button';
      t.setAttribute('role', 'tab');
      t.setAttribute('aria-selected', String(d.id === state.door && !state.query));
      t.addEventListener('click', () => { state.door = d.id; state.query = ''; renderHome(); });
      tabs.appendChild(t);
    });
    sheet.appendChild(tabs);

    const search = el('input', 'wi-search');
    search.type = 'search';
    search.placeholder = 'Try: throw up, flat tire, crying…';
    search.setAttribute('aria-label', 'Search What if cards');
    search.value = state.query;
    search.addEventListener('input', () => { state.query = search.value; renderList(list); });
    sheet.appendChild(search);

    if (state.door === 'fun' && !state.query) { const gb = gameBoxStrip(); if (gb) sheet.appendChild(gb); }
    const list = el('div', 'wi-list');
    sheet.appendChild(list);
    renderList(list);
    sheet.appendChild(el('div', 'wi-foot',
      state.quick ? 'Quick mode during bus runs · works offline' : 'Prep mode outside bus runs · works offline'));
  }

  // This week's featured Game Box games, from the copy Game Box keeps on the phone.
  const GB_NAMES = {
    'silly-stories': 'Silly Stories', 'window-hunt': 'Window Hunt', 'bus-bingo': 'Bus Bingo',
    'twenty-q': '20 Questions', 'five-clues': '5-Clue Countdown', 'two-truths': 'Two Truths and a Lie',
    'glass-door': 'Green Glass Door', 'higher-lower': 'Higher or Lower', 'camp-feud': 'Camp Feud',
  };
  // Where each game's content sits in the saved copy. A featured game is only listed when
  // the phone already has something to play for it (Game Box would otherwise open its home).
  const GB_DATA = {
    'silly-stories': 'stories', 'window-hunt': 'spy', 'bus-bingo': 'spy', 'twenty-q': 'twentyQ',
    'five-clues': 'fiveClues', 'two-truths': 'twoTruths', 'glass-door': 'glassDoor',
    'higher-lower': 'higherLower', 'camp-feud': 'feud',
  };
  function gameBoxStrip() {
    if (typeof window.openGameBox !== 'function') return null;
    let d = null;
    try { d = (JSON.parse(localStorage.getItem('dkGameBox') || 'null') || {}).data || null; } catch { d = null; }
    const unlocked = (d && d.unlocked) || [];
    const featured = ((d && d.featured) || [])
      .filter(id => GB_NAMES[id] && (!unlocked.length || unlocked.includes(id)) && ((d[GB_DATA[id]] || []).length > 0))
      .slice(0, 3);
    const box = el('div', 'wi-gb');
    box.appendChild(el('div', 'wi-gb-h', featured.length ? 'Game Box · this week' : 'Game Box'));
    const list = el('div', 'wi-list');
    const go = id => { close(); window.openGameBox(id); };
    (featured.length ? featured : ['']).forEach(id => {
      const row = el('button', 'wi-row'); row.type = 'button';
      add(row, el('span', 'wi-row-title', id ? GB_NAMES[id] : 'Open Game Box: games for the ride'), icon('chevron', 18, '#7A7268'));
      row.addEventListener('click', () => go(id));
      list.appendChild(row);
    });
    if (featured.length) {
      const all = el('button', 'wi-row'); all.type = 'button';
      add(all, el('span', 'wi-row-title', 'All games'), icon('chevron', 18, '#7A7268'));
      all.addEventListener('click', () => go(''));
      list.appendChild(all);
    }
    box.appendChild(list);
    return box;
  }

  function renderList(list) {
    list.replaceChildren();
    const cards = (state.data && state.data.cards) || [];
    if (!cards.length) {
      list.appendChild(el('div', 'wi-empty',
        'Cards haven’t loaded yet. Keep everyone safe and call camp, and try again when you have signal.'));
      const btns = callButtons(false);
      if (btns) list.appendChild(btns);
      return;
    }
    const q = state.query.trim().toLowerCase();
    const shown = q
      ? cards.filter(c => (c.title + ' ' + c.search + ' ' + c.steps.join(' ')).toLowerCase().includes(q))
      : cards.filter(c => c.door === state.door);
    if (!shown.length) {
      list.appendChild(el('div', 'wi-empty', 'Nothing matches that. Try another word, or call camp.'));
      return;
    }
    shown.forEach(c => {
      const row = el('button', 'wi-row'); row.type = 'button';
      if (c.door === 'urgent') {
        const dot = el('span', 'wi-row-dot');
        add(dot, icon((c.icons && c.icons[0]) || 'shield', 18, '#462770'));
        row.appendChild(dot);
      }
      add(row, el('span', 'wi-row-title', c.title), icon('chevron', 18, '#7A7268'));
      row.addEventListener('click', () => renderCard(c));
      list.appendChild(row);
    });
  }

  // ── card ───────────────────────────────────────────────
  function renderCard(c) {
    ping(c.id);
    const s = settings();
    const door = DOORS.find(d => d.id === c.door);
    sheet.replaceChildren(el('div', 'wi-handle'), header(() => renderHome()));
    const chipRow = el('div'); chipRow.style.margin = '0 4px 6px';
    add(chipRow, el('span', 'wi-chip', door ? door.label : ''));
    if (c.ages && c.ages !== 'All') {
      const age = el('span', 'wi-chip', c.ages); age.style.marginLeft = '6px';
      add(chipRow, age);
    }
    add(sheet, chipRow, el('h2', 'wi-h1', c.title));
    if (c.door === 'urgent') sheet.appendChild(safetyStrip());
    if (c.visual === 'decide-911') sheet.appendChild(diagram911());

    sheet.appendChild(el('span', 'wi-label', 'DO THIS FIRST'));
    c.steps.forEach((txt, i) => {
      const step = el('div', 'wi-step');
      const badge = el('span', 'wi-step-icon');
      const ic = icon((c.icons && c.icons[i]) || 'check', 22, '#462770');
      add(badge, ic, el('span', 'wi-step-num', String(i + 1)));
      add(step, badge, el('span', 'wi-step-text', txt));
      sheet.appendChild(step);
    });

    if (c.nurse) {
      const morning = new Date().getHours() < 12;
      const grid = el('div', 'wi-nurse');
      [['sun', 'MORNING RUN', 'To the nurse when you arrive', morning],
       ['sunset', 'AFTERNOON RUN', 'Call or text camp right away', !morning]].forEach(([ic, lbl, txt, now]) => {
        const box = el('div', 'wi-nurse-box' + (now ? ' now' : ''));
        if (now) box.appendChild(el('span', 'wi-now', 'NOW'));
        add(box, icon(ic, 26, now ? '#462770' : '#6B6359'), el('b', null, lbl), el('span', null, txt));
        grid.appendChild(box);
      });
      add(sheet, grid, el('div', 'wi-note', (morning ? s.nurse_line_morning : s.nurse_line_afternoon) + ' ' + s.medical_reminder));
    }

    if (c.visual === 'sweep-path') sheet.appendChild(diagramSweep());
    if (c.visual === 'seat-split') sheet.appendChild(diagramSeatSplit());

    const btns = c.callCamp ? callButtons(c.visual === 'decide-911') : null;
    if (btns) sheet.appendChild(btns);

    if (c.deeper) {
      const more = el('button', 'wi-more'); more.type = 'button';
      const body = el('div', 'wi-deeper', c.deeper);
      let open = !state.quick;
      const paint = () => {
        more.replaceChildren(document.createTextNode(open ? 'Why this works' : 'More: why this works'),
          icon(open ? 'down' : 'chevron', 18));
        body.style.display = open ? '' : 'none';
        more.setAttribute('aria-expanded', String(open));
      };
      more.addEventListener('click', () => { open = !open; paint(); });
      paint();
      add(sheet, more, body);
    }

    const thanks = el('div', 'wi-thanks');
    add(thanks, icon('heart', 22, '#F5A623'), el('span', null, c.thanks || s.thanks_default));
    sheet.appendChild(thanks);
    sheet.scrollTop = 0;
  }

  // ── diagrams (built-in, drawn with DOM) ────────────────
  function node(cls, ic, icColor, text) {
    const n = el('div', 'wi-node' + (cls ? ' ' + cls : ''));
    add(n, icon(ic, 24, icColor), el('span', null, text));
    return n;
  }
  function diagram911() {
    const box = el('div', 'wi-diagram');
    const branches = el('div', 'wi-branches');
    const yes = el('div', 'wi-branch');
    add(yes, el('span', 'wi-stem'), el('span', 'wi-pill yes', 'YES'), el('span', 'wi-stem'),
      node('gold', 'siren', '#462770', '1. Call 911'), icon('arrow', 18, '#462770'),
      node('soft', 'phone', '#462770', '2. Then call camp'));
    const no = el('div', 'wi-branch');
    add(no, el('span', 'wi-stem'), el('span', 'wi-pill', 'NO / NOT SURE'), el('span', 'wi-stem'),
      node('', 'shield', '#462770', '1. Keep everyone safe'), icon('arrow', 18, '#462770'),
      node('dark', 'phone', '#F5A623', '2. Call camp'));
    add(branches, yes, no);
    add(box, el('div', 'wi-q', 'Do you believe a life is at risk right now?'), branches);
    return box;
  }
  function busOutline(rows, extraClass) {
    const bus = el('div', 'wi-bus' + (extraClass ? ' ' + extraClass : ''));
    const front = el('span', null, 'FRONT');
    front.style.cssText = 'text-align:center;font-size:9px;font-weight:800;letter-spacing:1px;color:#6B6359';
    bus.appendChild(front);
    rows.forEach(r => {
      const row = el('div', 'wi-busrow');
      const you = el('span', r.you ? 'wi-you' : null, r.you ? 'YOU' : '');
      if (!r.you) you.style.width = '22px';
      add(row, el('span', 'wi-seat' + (r.l ? ' a' : ''), r.l || ''), you,
        el('span', 'wi-seat' + (r.r ? ' b' : ''), r.r || ''));
      bus.appendChild(row);
    });
    return bus;
  }
  function legend(items) {
    const lg = el('div', 'wi-legend');
    items.forEach(([badge, text]) => {
      const row = el('div');
      const b = el('span', 'wi-badge', badge);
      if (badge === 'B') { b.style.background = '#462770'; b.style.color = '#fff'; }
      add(row, b, el('span', null, text));
      lg.appendChild(row);
    });
    return lg;
  }
  function diagramSweep() {
    const box = el('div', 'wi-diagram');
    box.style.cssText = 'display:flex;gap:14px';
    const bus = busOutline(Array.from({ length: 9 }, () => ({})));
    bus.appendChild(el('span', 'wi-aisle'));
    add(box, bus, legend([
      ['1', 'Start at the front once everyone is off.'],
      ['→', 'Walk to the back. Look on, under and between every seat.'],
      ['2', 'Touch the back seat. Found a camper? Keep them with you and call camp.'],
    ]));
    return box;
  }
  function diagramSeatSplit() {
    const box = el('div', 'wi-diagram');
    box.style.cssText = 'display:flex;gap:14px;align-items:center';
    const rows = [{ l: 'A' }, {}, { you: true }, {}, { r: 'B' }, {}, {}];
    add(box, busOutline(rows), legend([
      ['A', 'One camper up front, near you.'],
      ['B', 'The other on the opposite side, several rows back.'],
      ['•', 'You in the aisle between them, facing both.'],
    ]));
    return box;
  }

  // ── open / close ───────────────────────────────────────
  function build() {
    if (overlay) return;
    const style = el('style'); style.id = 'whatif-css'; style.textContent = CSS;
    document.head.appendChild(style);
    overlay = el('div', 'wi-overlay');
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', 'What if help');
    sheet = el('div', 'wi-sheet');
    overlay.appendChild(sheet);
    overlay.addEventListener('click', e => { if (e.target === overlay) close(); });
    document.body.appendChild(overlay);
  }

  function open() {
    build();
    const stored = readStore();
    state.data = stored && stored.data ? stored.data : null;
    const s = settings();
    const now = new Date();
    state.quick = inWindow(s.quick_mode_morning, now) || inWindow(s.quick_mode_afternoon, now);
    state.door = state.quick ? 'urgent' : 'kids';
    state.query = '';
    renderHome();
    overlay.classList.add('open');

    const stale = !stored || Date.now() - (stored.savedAt || 0) > STALE_MS;
    if (stale) {
      refresh().then(data => {
        const wasEmpty = !state.data;
        state.data = data;
        if (wasEmpty && overlay.classList.contains('open')) renderHome();
      }).catch(() => { /* offline: keep whatever we have */ });
    }
  }

  function close() {
    if (overlay) overlay.classList.remove('open');
  }

  window.WhatIf = { open, close };
})();