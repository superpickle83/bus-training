// gamebox.js — "Game Box" bus games for the Bus PWA (Silly Stories and Window Hunt, with points).
// Loaded lazily by openGameBox() in index.html on the first tap, and precached by sw.js,
// so it never touches the PWA's startup path and still opens offline. Content comes
// from /api/gamebox/content (cached in localStorage by prefetchGameBox in index.html).
// Every piece of sheet text, and every word typed by a counselor, is rendered with
// textContent; only the trusted ICONS constants below are written as SVG path data.
// Step 2: a finished game (story revealed, Window Hunt round done) is reported to
// POST /api/gamebox/play. Only the game id, the story or item id, a random playId and
// the time it finished are sent, never the words a counselor typed. With no signal the
// play waits in localStorage (dkGameBoxQueue) and is sent on the next open or when the
// phone comes back online. The server decides whether it counts; this file only shows
// the answer.
// Step 3: after a story is revealed, "Send to the office" posts the story id and the
// words to POST /api/gamebox/share (this is the only time typed words leave the phone,
// and only when the counselor taps it). The server rebuilds the story, caps shares per
// bus per day and the office reads each one before Morning Meet. Sharing needs signal;
// nothing is queued.
// Step 4: Bus Bingo. One phone, two sides of the bus racing for a line. Boards are
// built on the phone from the Spy items (bingo=Y, ages All) that fit the bus's route
// (BusAreas: main areas, plus at most 3 squares from its brief areas), mixed by
// bingo_mix. A seeded shuffle of date + bus + round (+ side for the layout and free
// space) means both counselor phones on one bus show the same boards, every bus gets
// different ones, and they change every day. Both sides race for the same 15 items in
// different spots. Free spaces: each side gets one, both on the same kind of square
// (corners/center sit on 3 lines, the rest on 2), so neither side starts ahead.
// A bingo counts as a finished game (recordPlay); marks stay on the phone only.
// Step 5: six read-aloud games (20 Questions, 5-Clue Countdown, Two Truths and a Lie,
// Green Glass Door, Higher or Lower, Camp Feud). The counselor reads from the phone and
// the bus answers out loud. Answers sit in an "Only you can see" card that hides with a
// tap. Each item is finished once (guessed, revealed, cleared) and that counts as the
// game being played (recordPlay). Recently used items are skipped (dkGameBoxUsed).
(function () {
  'use strict';
  if (window.GameBox) return;

  const STORE_KEY = 'dkGameBox';
  const QUEUE_KEY = 'dkGameBoxQueue';
  const TODAY_KEY = 'dkGameBoxToday';
  const BINGO_KEY = 'dkGameBoxBingo';
  const USED_KEY  = 'dkGameBoxUsed';
  const QUEUE_MAX = 20;
  const STALE_MS  = 60 * 60 * 1000;

  // Games this file can play. Others in the Schedule tab stay hidden until their deploy.
  const GAMES = {
    'silly-stories': { title: 'Silly Stories', sub: 'Ask the bus for 10 words, then read the story out loud.', icon: 'book', tint: '#EDE8F5', ink: '#462770' },
    'window-hunt':   { title: 'Window Hunt', sub: 'Call out something to find. First to spot it wins.', icon: 'search', tint: '#FEF3DC', ink: '#9A5B00' },
    'bus-bingo':     { title: 'Bus Bingo', sub: 'Left side vs right side. First to get a line wins.', icon: 'grid', tint: '#DCFCE7', ink: '#15803D' },
    'twenty-q':      { title: '20 Questions', sub: 'You know the secret. The bus asks yes-or-no questions.', icon: 'help', tint: '#E0F2FE', ink: '#0369A1', data: 'twentyQ' },
    'five-clues':    { title: '5-Clue Countdown', sub: 'Read the hardest clue first. Fewer clues, more points.', icon: 'star', tint: '#FEF3DC', ink: '#9A5B00', data: 'fiveClues' },
    'two-truths':    { title: 'Two Truths and a Lie', sub: 'Read three facts. The bus votes on the fake one.', icon: 'list', tint: '#FCE7F3', ink: '#9D174D', data: 'twoTruths' },
    'glass-door':    { title: 'Green Glass Door', sub: 'Some things can come through. Can they crack the rule?', icon: 'door', tint: '#DCFCE7', ink: '#15803D', data: 'glassDoor' },
    'higher-lower':  { title: 'Higher or Lower', sub: 'Guess the number. You say higher or lower.', icon: 'arrows', tint: '#EDE8F5', ink: '#462770', data: 'higherLower' },
    'camp-feud':     { title: 'Camp Feud', sub: 'Name the top 5 answers before 3 strikes.', icon: 'trophy', tint: '#FEE2E2', ink: '#B91C1C', data: 'feud' },
  };

  const DEFAULTS = {
    welcome_line:  'Ready-to-play games for the ride. No printing, and they work with no signal.',
    no_names_line: 'No names. Keep it silly, not personal.',
    reveal_line:   'Silly is great. If a word isn’t OK for the whole bus, pick a different one.',
    seat_line:     'Stay in your seat and spot from your own window. Point with your eyes, not out the window.',
    hunt_goal:     '5',
    points_gamebox: '10',
    counted_line:  'Counted for today. Your bus earned its Game Box points.',
    again_line:    'Played again. Already counted today, so keep the fun going!',
    share_note:    'Want the whole camp to hear it? Send it to the office. They read every story first.',
  };
  const SHARE_TEXT = {
    sending:   'Sending…',
    cap:       'Your bus already sent today’s stories. Save the next one for tomorrow!',
    practice:  'Practice mode: this story wasn’t sent.',
    duplicate: 'Already sent to the office.',
    offline:   'No signal right now. Try again when you have a connection.',
    refused:   'This story couldn’t be sent.',
  };
  const BANNERS = {
    window:   'Nice game! Points only count during bus runs, but play any time.',
    practice: 'Practice mode: no points today.',
    saved:    'Saved on your phone. It’ll send itself when you have signal.',
  };

  // Plain-language prompt, hint and sample word for each word type (the server allows only these).
  const WORDS = {
    'noun':                ['A thing', 'Like a shoe, a rock or a trumpet', 'trumpet'],
    'plural noun':         ['More than one thing', 'Like socks or pickles', 'pickles'],
    'verb':                ['An action word', 'Like jump, wiggle or sneeze', 'wiggle'],
    'verb ending in -ing': ['An action word ending in -ing', 'Like hopping or giggling', 'giggling'],
    'verb past tense':     ['Something you did', 'Like jumped, danced or wiggled', 'wiggled'],
    'adjective':           ['A describing word', 'Like fuzzy, enormous or stinky', 'sparkly'],
    'adverb':              ['A word ending in -ly', 'Like loudly or sneakily', 'sneakily'],
    'animal':              ['An animal', 'The sillier the better', 'llama'],
    'food':                ['A food', 'Something you eat (or wouldn’t!)', 'spaghetti pancakes'],
    'place':               ['A place', 'Anywhere: the moon, the pool, the mall', 'the Gaga pit'],
    'number':              ['A number', 'Any number at all', '47'],
    'color':               ['A color', 'Any color', 'purple'],
    'body part':           ['A body part', 'Like elbow, knee or nose', 'elbow'],
    'sound':               ['A sound', 'Like moo, splat or kaboom', 'KABOOM'],
    'silly word':          ['A silly made-up word', 'Like flibberjib', 'flibberjib'],
    'exclamation':         ['Something you shout', 'Like Yikes! or Holy guacamole!', 'Holy guacamole'],
    'person at camp':      ['A person at camp', 'A job, not a name: lifeguard, bus driver', 'lifeguard'],
  };

  const ICONS = {
    book:   'M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5zM8 7h8M8 11h5',
    search: 'M11 18a7 7 0 1 1 0-14 7 7 0 0 1 0 14zM21 21l-5-5',
    close:  'M6 6l12 12M18 6L6 18',
    back:   'M15 6l-6 6 6 6',
    chevron:'M9 6l6 6-6 6',
    eye:    'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM9 12a3 3 0 1 0 6 0a3 3 0 1 0-6 0',
    star:   'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z',
    grid:   'M4 4h16v16H4zM4 9.33h16M4 14.67h16M9.33 4v16M14.67 4v16',
    help:   'M12 21a9 9 0 1 1 0-18 9 9 0 0 1 0 18zM9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .9-1 1.7M12 17h.01',
    list:   'M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01',
    door:   'M6 21V3h12v18M3 21h18M14.5 12h.01',
    arrows: 'M8 20V4M4 8l4-4 4 4M16 4v16M12 16l4 4 4-4',
    trophy: 'M8 4h8v5a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M9 20h6',
  };

  const CSS = `
.gb-overlay{position:fixed;inset:0;z-index:150;background:rgba(26,16,48,.55);display:none;align-items:flex-end}
.gb-overlay.open{display:flex}
.gb-sheet{background:var(--cream);width:100%;height:94dvh;overflow-y:auto;border-radius:18px 18px 0 0;padding:0 14px calc(18px + var(--safe-bottom));-webkit-overflow-scrolling:touch;box-sizing:border-box}
.gb-handle{width:44px;height:5px;border-radius:3px;background:var(--purple-border);margin:10px auto 6px}
.gb-head{display:flex;align-items:center;gap:10px;padding:4px 4px 10px}
.gb-head-text{flex:1;min-width:0}
.gb-eyebrow{font-size:11px;font-weight:800;letter-spacing:2px;text-transform:uppercase;color:#7A4A00}
.gb-title{font-size:24px;font-weight:900;color:var(--purple);line-height:1.15}
.gb-iconbtn{width:44px;height:44px;border-radius:50%;border:none;background:var(--purple-light);color:var(--purple);display:flex;align-items:center;justify-content:center;flex-shrink:0;cursor:pointer}
.gb-p{font-size:15px;color:#5E564D;line-height:1.4;margin:0 4px 12px}
.gb-h2{font-size:13px;font-weight:900;letter-spacing:1.5px;text-transform:uppercase;color:#7A4A00;margin:14px 4px 8px}
.gb-h2.muted{color:#5E564D}
.gb-list{display:flex;flex-direction:column;gap:10px}
.gb-game{display:flex;align-items:center;gap:14px;width:100%;min-height:80px;padding:14px;background:#fff;border:2px solid #F5C77A;border-radius:16px;text-align:left;font-family:inherit;color:var(--ink);cursor:pointer}
.gb-game.plain{border:1.5px solid #E5E0D8;min-height:64px}
.gb-gicon{width:52px;height:52px;border-radius:14px;display:flex;align-items:center;justify-content:center;flex-shrink:0}
.gb-gtext{flex:1;min-width:0}
.gb-gname{font-size:17px;font-weight:800}
.gb-gsub{font-size:13px;color:#5E564D;margin-top:3px;line-height:1.35}
.gb-row{display:flex;align-items:center;gap:10px;width:100%;min-height:56px;padding:12px 14px;background:#fff;border:1.5px solid #E5E0D8;border-radius:12px;text-align:left;font-family:inherit;color:var(--ink);cursor:pointer}
.gb-row span:first-child{flex:1;font-size:16px;font-weight:700}
.gb-age{font-size:12px;font-weight:800;color:var(--purple);background:var(--purple-light);padding:3px 9px;border-radius:999px}
.gb-empty{padding:18px 6px;text-align:center;color:#5E564D;font-size:15px}
.gb-progress{height:8px;background:#E5E0D8;border-radius:999px;overflow:hidden;margin:0 4px 12px}
.gb-progress div{height:8px;background:var(--gold)}
.gb-meta{display:flex;justify-content:space-between;font-size:14px;margin:0 4px 8px}
.gb-meta b{color:var(--purple)}
.gb-card{background:#fff;border:1.5px solid #E5E0D8;border-radius:18px;padding:18px;display:flex;flex-direction:column;gap:10px;margin-bottom:12px}
.gb-label{font-size:26px;font-weight:900;line-height:1.2;color:var(--ink)}
.gb-hint{font-size:15px;color:#5E564D}
.gb-input{font-size:20px;padding:14px;border:2px solid var(--purple-border);border-radius:12px;background:var(--cream);color:var(--ink);font-family:inherit;width:100%;box-sizing:border-box}
.gb-note{font-size:13px;color:#6B4A00;background:var(--gold-light);border-radius:10px;padding:8px 10px;line-height:1.4}
.gb-note.purple{background:var(--purple-light);color:#3B2160}
.gb-btns{display:flex;gap:10px;margin-bottom:10px}
.gb-btn{flex:1;min-height:52px;border-radius:14px;border:1.5px solid var(--purple-border);background:#fff;color:var(--purple);font-size:15px;font-weight:800;font-family:inherit;cursor:pointer}
.gb-btn.primary{border:none;background:var(--purple);color:#fff}
.gb-btn.primary:disabled{background:#A89BC0}
.gb-btn.green{border:none;background:#15803D;color:#fff;font-size:18px}
.gb-kicker{font-size:12px;font-weight:800;letter-spacing:1.5px;text-transform:uppercase;color:#6B6359}
.gb-story-title{margin:0;font-size:22px;color:var(--purple)}
.gb-story{margin:0;font-size:19px;line-height:1.55}
.gb-story mark{background:var(--gold-light);color:#7A4A00;font-weight:800;padding:0 3px;border-radius:4px;border-bottom:2px solid var(--gold)}
.gb-spot{background:#fff;border:1.5px solid #E5E0D8;border-radius:22px;padding:24px 16px;text-align:center;margin-bottom:12px}
.gb-emoji{font-size:80px;line-height:1.1;margin:10px 0 6px}
.gb-item{font-size:28px;font-weight:900;line-height:1.2}
.gb-level{font-size:12px;font-weight:800;letter-spacing:1px;text-transform:uppercase;margin-top:8px}
.gb-dots{display:flex;gap:6px;margin-top:10px}
.gb-dots span{flex:1;height:12px;border-radius:999px;background:#E5E0D8}
.gb-dots span.on{background:#15803D}
.gb-done{background:#F0FDF4;border:1px solid #BBF7D0;color:#14532D;border-radius:12px;padding:12px 14px;font-size:15px;font-weight:700;margin-bottom:12px}
.gb-banner{border-radius:12px;padding:10px 14px;font-size:14px;font-weight:700;line-height:1.35;margin:0 0 12px}
.gb-banner.first{background:#F0FDF4;border:1px solid #BBF7D0;color:#14532D}
.gb-banner.again,.gb-banner.window,.gb-banner.practice{background:var(--purple-light);color:#3B2160}
.gb-banner.saved{background:var(--gold-light);color:#6B4A00}
.gb-chip{font-size:12px;font-weight:800;padding:5px 10px;border-radius:999px;white-space:nowrap;background:#F3EFE7;color:#5E564D}
.gb-chip.on{background:#DCFCE7;color:#14532D}
.gb-foot{display:flex;gap:10px;align-items:center;justify-content:center;margin:18px 0 4px;font-size:13px;color:#7A7268}
.gb-link{background:none;border:0;padding:8px;font:inherit;font-size:14px;font-weight:700;color:#462770;text-decoration:underline;cursor:pointer}
.gb-link:disabled{color:#7A7268;text-decoration:none;cursor:default}
.gb-share{margin-top:12px}
.gb-sides{display:flex;gap:8px;margin-bottom:10px}
.gb-sides button{flex:1;min-height:48px;border-radius:24px;border:2px solid #462770;background:#fff;color:#462770;font:inherit;font-size:15px;font-weight:800;cursor:pointer}
.gb-sides button[aria-pressed=true]{background:#462770;color:#fff}
.gb-bingo{display:grid;gap:6px;margin-bottom:12px}
.gb-sq{position:relative;aspect-ratio:1;min-height:70px;border:1.5px solid #E5E0D8;border-radius:12px;background:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;padding:4px;font:inherit;color:var(--ink);cursor:pointer;overflow:hidden}
.gb-sq .e{font-size:26px;line-height:1}
.gb-sq .t{font-size:11px;font-weight:700;line-height:1.15;text-align:center;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.gb-sq.on{background:#DCFCE7;border-color:#15803D}
.gb-sq.on::after{content:'\\2713';position:absolute;top:3px;right:6px;font-size:14px;font-weight:900;color:#15803D}
.gb-sq.line{background:#15803D;color:#fff;border-color:#15803D}
.gb-sq.line::after{color:#fff}
.gb-sq.free{background:#FEF3DC;border-color:#F5A623;cursor:default}
.gb-sq.free.line{background:#15803D}
.gb-secret{background:#1F1330;color:#fff;border-radius:16px;padding:12px 16px;margin-bottom:12px;cursor:pointer;border:0;width:100%;text-align:left;font:inherit}
.gb-secret small{display:block;font-size:11px;font-weight:800;letter-spacing:1px;text-transform:uppercase;color:#C4B3E0}
.gb-secret b{display:block;font-size:22px;line-height:1.2;margin-top:2px}
.gb-secret.hidden b{filter:blur(9px)}
.gb-say{font-size:22px;font-weight:800;line-height:1.3;color:var(--ink)}
.gb-big{font-size:56px;font-weight:900;line-height:1;color:#462770;text-align:center}
.gb-sub{font-size:14px;color:#5E564D;text-align:center}
.gb-clue{display:flex;gap:10px;align-items:flex-start;font-size:18px;line-height:1.35;padding:10px 0;border-top:1px solid #F0EBE0}
.gb-clue:first-child{border-top:0}
.gb-pts{flex:none;min-width:44px;text-align:center;font-size:12px;font-weight:900;border-radius:999px;padding:4px 6px;background:#FEF3DC;color:#9A5B00}
.gb-tt{display:flex;gap:10px;align-items:flex-start;padding:12px;border:1.5px solid #E5E0D8;border-radius:14px;font-size:18px;line-height:1.35;background:#fff;margin-bottom:8px}
.gb-tt .k{flex:none;width:32px;height:32px;border-radius:50%;background:#EDE8F5;color:#462770;font-weight:900;display:flex;align-items:center;justify-content:center}
.gb-tt.lie{border-color:#B91C1C;background:#FEF2F2}.gb-tt.lie .k{background:#B91C1C;color:#fff}
.gb-tt.true{border-color:#15803D;background:#F0FDF4}.gb-tt.true .k{background:#15803D;color:#fff}
.gb-pair{display:flex;flex-direction:column;gap:8px;font-size:22px;font-weight:800}
.gb-pair span{border-radius:12px;padding:10px 14px}
.gb-pair .y{background:#DCFCE7;color:#14532D}.gb-pair .n{background:#FEE2E2;color:#7F1D1D}
.gb-hl{font-size:40px;font-weight:900;text-align:center;padding:10px;border-radius:14px}
.gb-hl.up{background:#E0F2FE;color:#0369A1}.gb-hl.down{background:#FEF3DC;color:#9A5B00}.gb-hl.ok{background:#15803D;color:#fff}
.gb-guesses{display:flex;flex-wrap:wrap;gap:6px}
.gb-guesses span{font-size:13px;font-weight:700;background:#F3EFE7;border-radius:999px;padding:4px 10px}
.gb-bar{display:flex;align-items:center;gap:10px;width:100%;min-height:56px;padding:8px 12px;border-radius:12px;border:0;background:#462770;color:#fff;font:inherit;text-align:left;cursor:pointer;margin-bottom:6px}
.gb-bar .n{flex:none;width:30px;height:30px;border-radius:50%;background:#F5A623;color:#1F1330;font-weight:900;display:flex;align-items:center;justify-content:center}
.gb-bar .a{flex:1;font-size:18px;font-weight:800}
.gb-bar .a small{display:block;font-size:12px;font-weight:600;color:#C4B3E0}
.gb-bar.open{background:#FEF3DC;color:#1F1330;cursor:default}
.gb-bar.open .a small{color:#7A7268}
.gb-strikes{display:flex;gap:8px;justify-content:center;margin:6px 0 12px}
.gb-strikes span{width:46px;height:46px;border-radius:10px;border:2px solid #D6CFC4;color:#D6CFC4;font-size:28px;font-weight:900;display:flex;align-items:center;justify-content:center}
.gb-strikes span.on{border-color:#B91C1C;background:#B91C1C;color:#fff}
.gb-win{background:#15803D;color:#fff;border-radius:14px;padding:14px;font-size:20px;font-weight:900;text-align:center;margin-bottom:12px}
.gb-share p{margin:0 0 10px;font-size:14px;line-height:1.4;color:#3B2160}
.gb-share-msg{font-size:14px;font-weight:700;margin-top:10px;color:#3B2160}
.gb-share-msg.ok{color:#14532D}
`;

  const state = { data: null, screen: 'home', story: null, words: [], w: 0, hunt: null, banner: '', shareId: '', shared: '' };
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
  function button(cls, text, onClick) {
    const b = el('button', cls, text); b.type = 'button';
    b.addEventListener('click', onClick);
    return b;
  }

  // ── data ───────────────────────────────────────────────
  function readStore() {
    try { return JSON.parse(localStorage.getItem(STORE_KEY) || 'null'); } catch { return null; }
  }
  // A saved copy from before a game was added has no list for it at all (not an empty
  // list). Treat that copy as out of date and fetch the whole thing again right away.
  function missingGames(data) {
    if (!data) return true;
    return !Array.isArray(data.stories) || !Array.isArray(data.spy) ||
      Object.values(GAMES).some(g => g.data && !Array.isArray(data[g.data]));
  }
  function settings() {
    return Object.assign({}, DEFAULTS, (state.data && state.data.settings) || {});
  }
  async function refresh(full) {
    const stored = readStore();
    const v = !full && stored && stored.data && stored.data.version && !missingGames(stored.data)
      ? '?v=' + encodeURIComponent(stored.data.version) : '';
    const key = typeof API_KEY !== 'undefined' ? API_KEY : '';
    const res = await fetch('/api/gamebox/content' + v, { headers: { 'x-api-key': key } });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const data = await res.json();
    // week, featured, unlocked and myBus come on every reply, even "unchanged" ones.
    const live = { week: data.week, featured: data.featured, unlocked: data.unlocked, myBus: data.myBus };
    const merged = data.unchanged && stored && stored.data && !missingGames(stored.data) ? Object.assign({}, stored.data, live) : data;
    const next = { data: merged, savedAt: Date.now() };
    try { localStorage.setItem(STORE_KEY, JSON.stringify(next)); } catch { /* storage full: still use it */ }
    return merged;
  }
  function available() {
    const d = state.data || {};
    const unlocked = new Set(d.unlocked && d.unlocked.length ? d.unlocked : Object.keys(GAMES));
    const has = id => GAMES[id] && unlocked.has(id) &&
      (id === 'silly-stories' ? (d.stories || []).length > 0
        : id === 'bus-bingo' ? !!bingoBoardFor(1)
        : GAMES[id].data ? (d[GAMES[id].data] || []).length > 0
        : (d.spy || []).length > 0);
    const featured = (d.featured || []).filter(has);
    const others = Object.keys(GAMES).filter(id => has(id) && !featured.includes(id));
    return { featured, others };
  }

  // ── plays (points) ─────────────────────────────────────
  function localDate() {
    const d = new Date();
    return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
  }
  function countedToday() {
    try { const t = JSON.parse(localStorage.getItem(TODAY_KEY) || 'null'); return !!(t && t.date === localDate()); }
    catch { return false; }
  }
  function markCounted() {
    try { localStorage.setItem(TODAY_KEY, JSON.stringify({ date: localDate() })); } catch { /* ignore */ }
  }
  function readQueue() {
    try { const q = JSON.parse(localStorage.getItem(QUEUE_KEY) || '[]'); return Array.isArray(q) ? q : []; }
    catch { return []; }
  }
  function writeQueue(q) {
    try { localStorage.setItem(QUEUE_KEY, JSON.stringify(q.slice(-QUEUE_MAX))); } catch { /* ignore */ }
  }
  function newPlayId() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    return Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 12);
  }
  // Resolves to the server's answer, or null when it couldn't be sent (then it stays queued).
  async function sendPlay(p) {
    const key = typeof API_KEY !== 'undefined' ? API_KEY : '';
    try {
      const res = await fetch('/api/gamebox/play', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-api-key': key },
        body: JSON.stringify(p),
      });
      if (res.status >= 500 || res.status === 429) return null;
      if (!res.ok) return { counted: false, reason: 'refused' };   // 4xx: don't retry
      return await res.json();
    } catch { return null; }
  }
  function bannerFor(r) {
    if (!r) return 'saved';
    if (r.counted) { markCounted(); return 'first'; }
    if (r.alreadyToday) { markCounted(); return 'again'; }
    if (r.reason === 'practice') return 'practice';
    if (r.reason === 'outside_window' || r.reason === 'not_a_camp_day') return 'window';
    return '';
  }
  async function recordPlay(game, itemId) {
    const p = { game, itemId: itemId || '', playId: newPlayId(), clientTime: Date.now() };
    const r = await sendPlay(p);
    if (!r) writeQueue(readQueue().concat([p]));
    showBanner(bannerFor(r));
  }
  let flushing = false;
  async function flushQueue() {
    if (flushing) return;
    const q = readQueue();
    if (!q.length) return;
    flushing = true;
    const left = [];
    let best = '';
    for (const p of q) {
      const r = await sendPlay(p);
      if (!r) { left.push(p); continue; }
      const b = bannerFor(r);
      if (b === 'first' || (b === 'again' && best !== 'first')) best = b;
    }
    writeQueue(left);
    flushing = false;
    if (best && overlay && overlay.classList.contains('open')) showBanner(best);
  }
  function showBanner(kind) {
    state.banner = kind;
    if (!sheet) return;
    const old = sheet.querySelector('.gb-banner');
    if (old) old.remove();
    const chip = sheet.querySelector('.gb-chip');
    if (chip) paintChip(chip);
    const text = kind === 'first' ? settings().counted_line : kind === 'again' ? settings().again_line : BANNERS[kind];
    if (!text) return;
    const b = el('div', 'gb-banner ' + kind, text);
    b.setAttribute('role', 'status');
    const head = sheet.querySelector('.gb-head');
    if (head) head.after(b);
  }
  function paintChip(chip) {
    const on = countedToday();
    const short = chip.dataset.short === '1';
    const pts = parseInt(settings().points_gamebox, 10) || 10;
    chip.className = 'gb-chip' + (on ? ' on' : '');
    chip.hidden = short && !on;     // inside a game, only show it once points are earned
    chip.textContent = on ? '\u2713 ' + pts + ' pts' + (short ? '' : ' today') : 'Not played yet';
  }

  // ── header ─────────────────────────────────────────────
  function header(title, onBack) {
    const head = el('div', 'gb-head');
    if (onBack) {
      const b = el('button', 'gb-iconbtn'); b.type = 'button';
      b.setAttribute('aria-label', 'Back');
      add(b, icon('back', 20));
      b.addEventListener('click', onBack);
      head.appendChild(b);
    }
    const t = el('div', 'gb-head-text');
    const wk = state.data && state.data.week ? ' · Week ' + state.data.week : '';
    add(t, el('div', 'gb-eyebrow', 'Game Box' + (onBack ? '' : wk)), el('div', 'gb-title', title));
    head.appendChild(t);
    const chip = el('span', 'gb-chip');
    if (onBack) chip.dataset.short = '1';
    paintChip(chip);
    head.appendChild(chip);
    const x = el('button', 'gb-iconbtn'); x.type = 'button';
    x.setAttribute('aria-label', 'Close');
    add(x, icon('close', 20));
    x.addEventListener('click', close);
    head.appendChild(x);
    return head;
  }
  function paint(...kids) {
    state.banner = '';
    sheet.replaceChildren(el('div', 'gb-handle'), ...kids.filter(Boolean));
    sheet.scrollTop = 0;
  }

  // ── home ───────────────────────────────────────────────
  function gameCard(id, featured) {
    const g = GAMES[id];
    const b = el('button', 'gb-game' + (featured ? '' : ' plain')); b.type = 'button';
    const ic = el('span', 'gb-gicon'); ic.style.background = g.tint;
    add(ic, icon(g.icon, 28, g.ink));
    const txt = el('span', 'gb-gtext');
    add(txt, el('div', 'gb-gname', g.title), el('div', 'gb-gsub', g.sub));
    add(b, ic, txt, icon('chevron', 18, '#7A7268'));
    b.addEventListener('click', () => launch(id));
    return b;
  }
  function launch(id) {
    if (id === 'silly-stories') return renderStoryList();
    if (id === 'bus-bingo') return startBingo();
    if (id === 'window-hunt') return startHunt();
    return startRead(id);
  }
  function renderHome() {
    state.screen = 'home';
    const { featured, others } = available();
    const body = [header('Game Box', null), el('p', 'gb-p', settings().welcome_line)];
    if (!featured.length && !others.length) {
      body.push(el('div', 'gb-empty', state.data
        ? 'No games are ready yet. Check back soon!'
        : 'Games haven’t loaded yet. Open Game Box again when you have signal, and they’ll work offline after that.'));
    }
    if (featured.length) {
      body.push(el('h2', 'gb-h2', 'Featured this week'));
      const list = el('div', 'gb-list');
      featured.forEach(id => list.appendChild(gameCard(id, true)));
      body.push(list);
    }
    if (others.length) {
      body.push(el('h2', 'gb-h2 muted', featured.length ? 'More games' : 'Games'));
      const list = el('div', 'gb-list');
      others.forEach(id => list.appendChild(gameCard(id, false)));
      body.push(list);
    }
    const check = button('gb-link', state.checking ? 'Checking for new games…' : 'Check for new games', () => {
      if (state.checking) return;
      state.checking = true; renderHome();
      refresh(true).then(data => { state.data = data; state.checking = false; state.checkMsg = 'Up to date.'; })
        .catch(() => { state.checking = false; state.checkMsg = 'No signal. Try again in a bit.'; })
        .then(() => { if (overlay.classList.contains('open') && state.screen === 'home') renderHome(); });
    });
    check.disabled = !!state.checking;
    const foot = el('div', 'gb-foot');
    add(foot, check, state.checkMsg ? el('span', null, state.checkMsg) : null);
    state.checkMsg = '';
    body.push(foot);
    paint(...body);
  }

  // ── Silly Stories ──────────────────────────────────────
  function blanksOf(story) { return story.segments.filter(s => s.b); }
  function renderStoryList() {
    state.screen = 'stories';
    const list = el('div', 'gb-list');
    (state.data.stories || []).forEach(s => {
      const row = el('button', 'gb-row'); row.type = 'button';
      add(row, el('span', null, s.title), el('span', 'gb-age', s.ages));
      row.addEventListener('click', () => { state.story = s; state.words = []; state.w = 0; renderWord(); });
      list.appendChild(row);
    });
    paint(header('Silly Stories', renderHome),
      el('p', 'gb-p', 'Pick a story. Ask the bus for each word, and don’t read the story until the end!'), list);
  }
  function renderWord(draft) {
    state.screen = 'word';
    const s = settings();
    const blanks = blanksOf(state.story);
    const blank = blanks[state.w];
    const info = WORDS[blank.b] || [blank.b, '', 'banana'];
    const last = state.w === blanks.length - 1;

    const meta = el('div', 'gb-meta');
    add(meta, el('b', null, state.story.title), el('span', null, 'Word ' + (state.w + 1) + ' of ' + blanks.length));
    const prog = el('div', 'gb-progress'); const bar = el('div');
    bar.style.width = Math.round((state.w / blanks.length) * 100) + '%';
    prog.appendChild(bar);

    const card = el('div', 'gb-card');
    const label = el('label', 'gb-label', info[0]); label.htmlFor = 'gb-word';
    const input = el('input', 'gb-input');
    input.id = 'gb-word'; input.maxLength = 30; input.autocomplete = 'off';
    input.setAttribute('autocapitalize', 'off'); input.setAttribute('spellcheck', 'false');
    input.placeholder = 'Type what the bus shouts out';
    input.value = draft != null ? draft : (state.words[state.w] || '');
    add(card, label, el('div', 'gb-hint', blank.h || info[1]), input,
      el('div', 'gb-note', s.no_names_line), el('div', 'gb-note', s.reveal_line));

    const next = button('gb-btn primary', last ? 'Reveal the story' : 'Next word', () => {
      const word = input.value.trim().slice(0, 30);
      if (!word) return;
      state.words[state.w] = word;
      if (last) renderReveal(); else { state.w++; renderWord(); }
    });
    const sync = () => { next.disabled = !input.value.trim(); };
    input.addEventListener('input', sync);
    input.addEventListener('keydown', e => { if (e.key === 'Enter') next.click(); });
    sync();
    const sample = button('gb-btn', 'Use a sample word', () => { input.value = info[2]; sync(); });
    const btns = el('div', 'gb-btns'); add(btns, sample, next);

    const back = state.w > 0
      ? () => { state.words[state.w] = input.value.trim(); state.w--; renderWord(); }
      : renderStoryList;
    paint(header('Silly Stories', back), meta, prog, card, btns);
  }
  async function sendShare() {
    const key = typeof API_KEY !== 'undefined' ? API_KEY : '';
    try {
      const res = await fetch('/api/gamebox/share', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-api-key': key },
        body: JSON.stringify({ storyId: state.story.id, words: state.words.slice(), shareId: state.shareId }),
      });
      if (res.status >= 500 || res.status === 429) return null;
      if (!res.ok) return { shared: false, reason: 'refused' };
      return await res.json();
    } catch { return null; }
  }
  function shareCard() {
    const card = el('div', 'gb-card gb-share');
    const msg = el('div', 'gb-share-msg');
    msg.setAttribute('role', 'status');
    const btn = button('gb-btn primary', 'Send to the office', async () => {
      btn.disabled = true; msg.className = 'gb-share-msg'; msg.textContent = SHARE_TEXT.sending;
      const r = await sendShare();
      if (!r) { btn.disabled = false; msg.textContent = SHARE_TEXT.offline; return; }
      if (r.shared) {
        state.shared = state.shareId;
        msg.className = 'gb-share-msg ok';
        msg.textContent = 'Sent to the office!' +
          (r.left > 0 ? ' Your bus can send ' + r.left + ' more today.' : '');
        btn.hidden = true;
        return;
      }
      msg.textContent = SHARE_TEXT[r.reason] || SHARE_TEXT.refused;
      btn.hidden = true;
    });
    if (state.shared && state.shared === state.shareId) {
      btn.hidden = true; msg.className = 'gb-share-msg ok'; msg.textContent = SHARE_TEXT.duplicate;
    }
    add(card, el('p', null, settings().share_note), btn, msg);
    return card;
  }
  function renderReveal() {
    state.screen = 'reveal';
    state.shareId = newPlayId();
    const card = el('div', 'gb-card');
    const p = el('p', 'gb-story');
    let k = 0;
    state.story.segments.forEach(seg => {
      if (seg.b) p.appendChild(el('mark', null, state.words[k++] || '___'));
      else p.appendChild(document.createTextNode(seg.t));
    });
    add(card, el('div', 'gb-kicker', 'Read it out loud'), el('h2', 'gb-story-title', state.story.title), p);
    const btns = el('div', 'gb-btns');
    add(btns,
      button('gb-btn', 'New words', () => { state.words = []; state.w = 0; renderWord(); }),
      button('gb-btn', 'Another story', renderStoryList));
    paint(header('Silly Stories', renderStoryList), card, btns, shareCard());
    recordPlay('silly-stories', state.story.id);
  }

  // ── Window Hunt ────────────────────────────────────────
  function huntItems() {
    const d = state.data || {};
    const area = (d.busAreas || {})[d.myBus] || null;
    const main = area ? area.main : [];
    const brief = area ? area.brief : [];
    const fits = (it, list) => it.where.some(w => list.includes(w));
    const mainItems = (d.spy || []).filter(it => it.where.includes('any') || fits(it, main));
    const briefItems = shuffle((d.spy || []).filter(it => !mainItems.includes(it) && fits(it, brief))).slice(0, 4);
    return shuffle(mainItems.concat(briefItems));
  }
  function shuffle(a) {
    a = a.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  function startHunt() {
    state.hunt = { items: huntItems(), i: 0, spotted: 0 };
    renderHunt();
  }
  function renderHunt() {
    state.screen = 'hunt';
    const s = settings();
    const goal = Math.max(1, parseInt(s.hunt_goal, 10) || 5);
    const h = state.hunt;
    if (!h.items.length) {
      paint(header('Window Hunt', renderHome), el('div', 'gb-empty', 'No Window Hunt items are ready yet.'));
      return;
    }
    const it = h.items[h.i % h.items.length];
    const lv = { easy: ['Easy', '#15803D'], medium: ['Medium', '#B45309'], hard: ['Hard', '#B91C1C'] }[it.level] || ['', '#5E564D'];

    const seat = el('div', 'gb-note purple', s.seat_line); seat.style.marginBottom = '12px';
    const done = h.spotted >= goal
      ? el('div', 'gb-done', 'Great spotting! That’s a full round. Keep going, or tap New round.')
      : null;
    const spot = el('div', 'gb-spot');
    const emoji = el('div', 'gb-emoji', it.emoji); emoji.setAttribute('aria-hidden', 'true');
    const level = el('div', 'gb-level', lv[0]); level.style.color = lv[1];
    add(spot, el('div', 'gb-kicker', 'Everyone look for…'), emoji, el('div', 'gb-item', it.item), level);

    const btns = el('div', 'gb-btns');
    add(btns,
      button('gb-btn', 'Skip', () => { h.i++; renderHunt(); }),
      button('gb-btn green', 'Spotted!', () => {
        h.spotted++; h.i++; renderHunt();
        if (h.spotted === goal) recordPlay('window-hunt', it.id);
      }));
    btns.lastChild.style.flex = '1.6';

    const prog = el('div', 'gb-card');
    const row = el('div', 'gb-meta'); row.style.margin = '0';
    add(row, el('b', null, 'Spotted ' + Math.min(h.spotted, goal) + ' of ' + goal),
      el('span', null, h.spotted >= goal ? 'Round done!' : (goal - h.spotted) + ' to go'));
    const dots = el('div', 'gb-dots');
    for (let k = 0; k < goal; k++) dots.appendChild(el('span', k < h.spotted ? 'on' : null));
    add(prog, row, dots);

    let again = null;
    if (h.spotted >= goal) { again = el('div', 'gb-btns'); again.appendChild(button('gb-btn', 'New round', startHunt)); }
    paint(header('Window Hunt', renderHome), seat, done, spot, btns, prog, again);
  }

  // ── Bus Bingo ──────────────────────────────────────────
  const BINGO_SIDES = { L: 'Left side', R: 'Right side' };
  function seededRng(str) {
    let h = 1779033703 ^ str.length;
    for (let i = 0; i < str.length; i++) { h = Math.imul(h ^ str.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
    let a = h >>> 0;
    return function () {                                   // mulberry32
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function seededShuffle(list, rng) {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  function bingoLines(n) {
    const lines = [];
    for (let r = 0; r < n; r++) lines.push(Array.from({ length: n }, (_, c) => r * n + c));
    for (let c = 0; c < n; c++) lines.push(Array.from({ length: n }, (_, r) => r * n + c));
    lines.push(Array.from({ length: n }, (_, i) => i * n + i));
    lines.push(Array.from({ length: n }, (_, i) => i * n + (n - 1 - i)));
    return lines;
  }
  // Builds both sides' boards for this bus, today, this round. null if there aren't enough items.
  function bingoBoardFor(round) {
    const d = state.data || {};
    const s = settings();
    const n = s.bingo_size === '3' ? 3 : 4;
    const cells = n * n;
    const useFree = s.bingo_free_space !== 'none';
    const need = cells - (useFree ? 1 : 0);
    const area = (d.busAreas || {})[d.myBus] || null;
    const main = area ? area.main : [];
    const brief = area ? area.brief : [];
    const ok = it => it.bingo && (!it.ages || it.ages === 'All');
    const fits = (it, list) => it.where.some(w => list.includes(w));
    const spy = (d.spy || []).filter(ok).slice().sort((x, y) => (x.id < y.id ? -1 : 1));
    const mainItems = spy.filter(it => it.where.includes('any') || fits(it, main));
    const briefItems = spy.filter(it => !mainItems.includes(it) && fits(it, brief));
    if (mainItems.length + Math.min(3, briefItems.length) < need) return null;

    const seed = localDate() + '|' + (d.myBus || '0') + '|' + round;
    const rng = seededRng(seed + '|items');
    const pool = seededShuffle(mainItems.concat(briefItems), rng);
    const isBrief = new Set(briefItems.map(it => it.id));
    const mix = (n === 4 && /^\d+,\d+,\d+$/.test(s.bingo_mix || '') ? s.bingo_mix : '6,5,4').split(',').map(Number);
    const picked = [];
    let briefUsed = 0;
    const take = (filter, count) => {
      for (const it of pool) {
        if (count <= 0 || picked.length >= need) break;
        if (picked.includes(it) || !filter(it)) continue;
        if (isBrief.has(it.id)) { if (briefUsed >= 3) continue; briefUsed++; }
        picked.push(it); count--;
      }
    };
    if (n === 4) ['easy', 'medium', 'hard'].forEach((lv, i) => take(it => it.level === lv, mix[i] || 0));
    take(() => true, need - picked.length);               // short on a level: fill from the rest
    if (picked.length < need) return null;

    // Free spaces: both sides on the same kind of square, each side its own square.
    let freeKind = [];
    if (useFree) {
      if (n === 3) freeKind = [4];
      else {
        const three = [0, 3, 12, 15, 5, 6, 9, 10];
        const two = [1, 2, 4, 7, 8, 11, 13, 14];
        freeKind = seededRng(seed + '|free')() < 0.5 ? three : two;
      }
    }
    const sides = {};
    Object.keys(BINGO_SIDES).forEach(side => {
      const r = seededRng(seed + '|' + side);
      const free = useFree ? freeKind[Math.floor(r() * freeKind.length)] : -1;
      const order = seededShuffle(picked, r);
      const squares = [];
      let k = 0;
      for (let i = 0; i < cells; i++) squares.push(i === free ? null : order[k++]);
      sides[side] = { free, squares };
    });
    return { n, round, sides };
  }
  function loadBingo() {
    try {
      const b = JSON.parse(localStorage.getItem(BINGO_KEY) || 'null');
      if (b && b.date === localDate() && b.bus === ((state.data || {}).myBus || '')) return b;
    } catch { /* corrupt: start over */ }
    return null;
  }
  function saveBingo() {
    try { localStorage.setItem(BINGO_KEY, JSON.stringify(state.bingoSave)); } catch { /* storage full */ }
  }
  function startBingo() {
    const saved = loadBingo();
    state.bingoSave = saved || { date: localDate(), bus: (state.data || {}).myBus || '', round: 1, marks: { L: [], R: [] }, won: { L: false, R: false }, recorded: false };
    state.bingoSide = state.bingoSide || 'L';
    state.bingoNewArmed = false;
    renderBingo();
  }
  function bingoLinesWon(board, side) {
    const b = board.sides[side];
    const marks = new Set(state.bingoSave.marks[side]);
    const done = i => i === b.free || marks.has(i);
    return bingoLines(board.n).filter(line => line.every(done));
  }
  function renderBingo() {
    state.screen = 'bingo';
    const s = settings();
    const save = state.bingoSave;
    const board = bingoBoardFor(save.round);
    if (!board) {
      paint(header('Bus Bingo', renderHome), el('div', 'gb-empty', 'There aren’t enough bingo items for your route yet. Ask the office to publish more.'));
      return;
    }
    const side = state.bingoSide;
    const b = board.sides[side];
    const marks = new Set(save.marks[side]);
    const winLines = bingoLinesWon(board, side);
    const onLine = new Set(winLines.flat());

    const seat = el('div', 'gb-note purple', s.seat_line); seat.style.marginBottom = '10px';
    const meta = el('div', 'gb-meta');
    add(meta, el('b', null, 'Round ' + save.round), el('span', null, 'Same boards on both counselor phones'));

    const sides = el('div', 'gb-sides');
    sides.setAttribute('role', 'group'); sides.setAttribute('aria-label', 'Which side');
    Object.keys(BINGO_SIDES).forEach(k => {
      const t = button('', BINGO_SIDES[k] + (save.won[k] ? ' \u{1F3C6}' : ''), () => { state.bingoSide = k; renderBingo(); });
      t.setAttribute('aria-pressed', String(k === side));
      sides.appendChild(t);
    });

    const winner = Object.keys(BINGO_SIDES).filter(k => save.won[k]);
    const win = winner.length ? el('div', 'gb-win', 'BINGO! ' + winner.map(k => BINGO_SIDES[k]).join(' and ') + (winner.length > 1 ? ' both win!' : ' wins!')) : null;
    if (win) win.setAttribute('role', 'status');

    const grid = el('div', 'gb-bingo');
    grid.style.gridTemplateColumns = 'repeat(' + board.n + ', 1fr)';
    b.squares.forEach((it, i) => {
      const sq = el('button', 'gb-sq'); sq.type = 'button';
      if (it === null) {
        sq.classList.add('free'); sq.disabled = true;
        add(sq, el('span', 'e', '\u2B50'), el('span', 't', 'FREE'));
        sq.setAttribute('aria-label', 'Free space');
      } else {
        const e = el('span', 'e', it.emoji); e.setAttribute('aria-hidden', 'true');
        add(sq, e, el('span', 't', it.item));
        sq.setAttribute('aria-pressed', String(marks.has(i)));
        if (marks.has(i)) sq.classList.add('on');
        sq.addEventListener('click', () => toggleBingo(board, i));
      }
      if (onLine.has(i)) sq.classList.add('line');
      grid.appendChild(sq);
    });

    const btns = el('div', 'gb-btns');
    const fresh = button('gb-btn', state.bingoNewArmed ? 'Tap again for a new board' : 'New board', () => {
      if (!state.bingoNewArmed) {
        state.bingoNewArmed = true; renderBingo();
        setTimeout(() => { if (state.bingoNewArmed && state.screen === 'bingo') { state.bingoNewArmed = false; renderBingo(); } }, 4000);
        return;
      }
      save.round++; save.marks = { L: [], R: [] }; save.won = { L: false, R: false }; save.recorded = false;
      state.bingoNewArmed = false; saveBingo(); renderBingo();
    });
    btns.appendChild(fresh);
    const help = el('p', 'gb-note', 'A side marks a square only when someone on that side spots it out their own windows. The other counselor can tap New board too, to match Round ' + (save.round + 1) + '.');
    paint(header('Bus Bingo', renderHome), seat, win, sides, meta, grid, btns, help);
  }
  function toggleBingo(board, i) {
    const save = state.bingoSave, side = state.bingoSide;
    const list = save.marks[side];
    const at = list.indexOf(i);
    if (at >= 0) list.splice(at, 1); else list.push(i);
    const justWon = !save.won[side] && bingoLinesWon(board, side).length > 0;
    if (justWon) save.won[side] = true;
    saveBingo();
    renderBingo();
    if (justWon && !save.recorded) { save.recorded = true; saveBingo(); recordPlay('bus-bingo', 'round-' + save.round); }
  }

  // ── Read-aloud games (step 5) ──────────────────────────
  function readUsed() { try { return JSON.parse(localStorage.getItem(USED_KEY) || '{}') || {}; } catch { return {}; } }
  function pickItem(id) {
    const list = (state.data || {})[GAMES[id].data] || [];
    if (!list.length) return null;
    const used = readUsed();
    let seen = (used[id] || []).filter(x => list.some(it => it.id === x));
    let fresh = list.filter(it => !seen.includes(it.id) && it.id !== (state.ra && state.ra.item && state.ra.item.id));
    if (!fresh.length) { seen = []; fresh = list.filter(it => it.id !== (state.ra && state.ra.item && state.ra.item.id)); }
    if (!fresh.length) fresh = list;
    const item = fresh[Math.floor(Math.random() * fresh.length)];
    used[id] = seen.concat(item.id).slice(-200);
    try { localStorage.setItem(USED_KEY, JSON.stringify(used)); } catch { /* storage full */ }
    return item;
  }
  function startRead(id) {
    const item = pickItem(id);
    state.ra = { game: id, item, done: false, hidden: false, left: 0, hints: 0, clues: 1, pair: 0, guesses: [], open: [], strikes: 0, last: '' };
    if (id === 'twenty-q') state.ra.left = Math.max(5, parseInt(settings().twentyq_questions, 10) || 20);
    if (id === 'glass-door' && item) state.ra.pairs = shuffle(item.yes).map((y, i) => [y, shuffle(item.no)[i % item.no.length]]);
    renderRead();
  }
  function finishRead() {
    const ra = state.ra;
    if (ra.done) return;
    ra.done = true;
    renderRead();
    recordPlay(ra.game, ra.item.id);
  }
  function secretCard(label, text) {
    const b = el('button', 'gb-secret' + (state.ra.hidden ? ' hidden' : '')); b.type = 'button';
    add(b, el('small', null, (state.ra.hidden ? 'Tap to show · ' : 'Only you can see · tap to hide · ') + label), el('b', null, text));
    b.addEventListener('click', () => { state.ra.hidden = !state.ra.hidden; renderRead(); });
    return b;
  }
  function aAn(word) { return /^[aeiou]/i.test(word) ? 'an ' + word : 'a ' + word; }
  function readFooter() {
    const btns = el('div', 'gb-btns');
    btns.appendChild(button('gb-btn', state.ra.done ? 'Play another' : 'Skip this one', () => startRead(state.ra.game)));
    return btns;
  }
  function renderRead() {
    state.screen = 'read';
    const ra = state.ra, g = GAMES[ra.game], it = ra.item, s = settings();
    const head = header(g.title, renderHome);
    if (!it) { paint(head, el('div', 'gb-empty', 'Nothing is ready for this game yet.')); return; }
    const age = el('div', 'gb-meta'); add(age, el('b', null, 'Ages'), el('span', 'gb-age', it.ages));
    const card = el('div', 'gb-card');
    const btns = el('div', 'gb-btns');
    const kids = [];

    if (ra.game === 'twenty-q') {
      kids.push(secretCard('The answer', it.word));
      add(card, el('div', 'gb-kicker', 'Read out loud'),
        el('div', 'gb-say', (it.category ? 'I’m thinking of ' + aAn(it.category.toLowerCase()) + '. ' : 'I’m thinking of something. ') + 'Ask me yes-or-no questions!'));
      const total = Math.max(5, parseInt(s.twentyq_questions, 10) || 20);
      const count = el('div', 'gb-card');
      add(count, el('div', 'gb-big', String(ra.left)), el('div', 'gb-sub', ra.left === 1 ? 'question left' : 'questions left'));
      if (ra.hints) {
        const h = el('div', 'gb-card');
        it.hints.slice(0, ra.hints).forEach((t, i) => h.appendChild(el('div', 'gb-clue', 'Hint ' + (i + 1) + ': ' + t)));
        kids.push(card, count, h);
      } else kids.push(card, count);
      if (ra.done) {
        kids.push(el('div', 'gb-done', ra.last === 'got' ? 'They got it in ' + (total - ra.left) + (total - ra.left === 1 ? ' question' : ' questions') + '! The answer: ' + it.word + '.' : 'The answer: ' + it.word + '. Great try!'));
      } else if (ra.left <= 0) {
        kids.push(el('div', 'gb-note purple', 'Out of questions! One last guess, then reveal it.'));
        add(btns, button('gb-btn green', 'They got it!', () => { ra.last = 'got'; finishRead(); }), button('gb-btn primary', 'Reveal the answer', finishRead));
      } else {
        const answer = l => button('gb-btn', l, () => { ra.left--; renderRead(); });
        add(btns, answer('Yes'), answer('No'), answer('Sometimes'));
        const more = el('div', 'gb-btns');
        add(more,
          button('gb-btn', ra.hints < 3 ? 'Give a hint (' + (3 - ra.hints) + ' left)' : 'No hints left', () => { if (ra.hints < 3) { ra.hints++; renderRead(); } }),
          button('gb-btn green', 'They got it!', () => { ra.last = 'got'; finishRead(); }));
        if (ra.hints >= 3) more.firstChild.disabled = true;
        kids.push(btns); paint(head, age, ...kids, more, readFooter()); return;
      }
    }

    if (ra.game === 'five-clues') {
      kids.push(secretCard('The answer', it.answer));
      add(card, el('div', 'gb-kicker', it.category ? 'Category: ' + it.category : 'Read each clue out loud'));
      it.clues.slice(0, ra.clues).forEach((c, i) => {
        const row = el('div', 'gb-clue');
        add(row, el('span', 'gb-pts', (5 - i) + ' pts'), el('span', null, c));
        card.appendChild(row);
      });
      kids.push(card);
      if (ra.done) {
        kids.push(el('div', 'gb-done', ra.last === 'got' ? 'Got it on the ' + (6 - ra.clues) + '-point clue! The answer: ' + it.answer + '.' : 'The answer: ' + it.answer + '.'));
      } else {
        if (ra.clues < 5) btns.appendChild(button('gb-btn', 'Next clue (' + (5 - ra.clues) + ' pts)', () => { ra.clues++; renderRead(); }));
        else btns.appendChild(button('gb-btn primary', 'Reveal the answer', finishRead));
        btns.appendChild(button('gb-btn green', 'They got it!', () => { ra.last = 'got'; finishRead(); }));
        kids.push(btns);
      }
    }

    if (ra.game === 'two-truths') {
      add(card, el('div', 'gb-kicker', it.topic ? 'Topic: ' + it.topic : 'Read all three'),
        el('div', 'gb-note', 'Read all three. Then everyone votes: which one is the lie?'));
      kids.push(card);
      it.statements.forEach((t, i) => {
        const row = el('div', 'gb-tt' + (ra.done ? (i === it.lie ? ' lie' : ' true') : ''));
        add(row, el('span', 'k', 'ABC'[i]), el('span', null, t + (ra.done ? (i === it.lie ? '  (LIE)' : '  (TRUE)') : '')));
        kids.push(row);
      });
      if (ra.done) { if (it.reveal) kids.push(el('div', 'gb-done', it.reveal)); }
      else { btns.appendChild(button('gb-btn primary', 'Reveal the lie', finishRead)); kids.push(btns); }
    }

    if (ra.game === 'glass-door') {
      kids.push(secretCard('The rule', it.rule));
      const pair = ra.pairs[ra.pair % ra.pairs.length];
      add(card, el('div', 'gb-kicker', 'Read out loud'),
        el('div', 'gb-note', 'I’m going through the green glass door. I can bring…'));
      const pr = el('div', 'gb-pair');
      add(pr, el('span', 'y', '\u2705 ' + pair[0]), el('span', 'n', '\u274C but not ' + pair[1]));
      card.appendChild(pr);
      card.appendChild(el('div', 'gb-note', 'Campers guess what they’d bring. You say yes or no.'));
      kids.push(card);
      if (ra.done) {
        const d = el('div', 'gb-done', 'The rule: ' + it.rule + (it.explain ? '. ' + it.explain : ''));
        kids.push(d);
      } else {
        add(btns, button('gb-btn', 'Next example', () => { ra.pair++; renderRead(); }),
          button('gb-btn green', 'Someone cracked it!', () => { ra.last = 'got'; finishRead(); }));
        const rev = el('div', 'gb-btns'); rev.appendChild(button('gb-btn primary', 'Reveal the rule', finishRead));
        kids.push(btns, rev);
      }
    }

    if (ra.game === 'higher-lower') {
      add(card, el('div', 'gb-kicker', 'Read out loud'), el('div', 'gb-say', it.prompt));
      if (it.start != null && !ra.guesses.length) card.appendChild(el('div', 'gb-note', 'If nobody knows where to start, say: “Is it more or less than ' + it.start.toLocaleString() + '?”'));
      kids.push(secretCard('The answer', it.answer.toLocaleString() + (it.unit ? ' ' + it.unit : '')));
      kids.push(card);
      if (ra.last) kids.push(el('div', 'gb-hl ' + (ra.last === 'ok' ? 'ok' : ra.last), ra.last === 'ok' ? 'Got it!' : ra.last === 'up' ? 'Higher! \u2B06' : 'Lower! \u2B07'));
      if (ra.guesses.length) {
        const gl = el('div', 'gb-guesses');
        ra.guesses.forEach(x => gl.appendChild(el('span', null, x.toLocaleString())));
        kids.push(gl);
      }
      if (ra.done) {
        kids.push(el('div', 'gb-done', 'The answer is ' + it.answer.toLocaleString() + (it.unit ? ' ' + it.unit : '') + '.' +
          (ra.last === 'ok' ? ' Got it in ' + ra.guesses.length + (ra.guesses.length === 1 ? ' guess!' : ' guesses!') : '') + (it.fact ? ' ' + it.fact : '')));
      } else {
        const box = el('div', 'gb-card');
        const label = el('label', 'gb-label', 'Their guess'); label.htmlFor = 'gb-hl';
        const input = el('input', 'gb-input'); input.id = 'gb-hl'; input.type = 'number'; input.inputMode = 'decimal';
        input.placeholder = 'Type the number they say';
        const check = button('gb-btn primary', 'Check', () => {
          const v = Number(String(input.value).replace(/,/g, ''));
          if (!input.value || !Number.isFinite(v)) return;
          ra.guesses.push(v);
          if (Math.abs(v - it.answer) <= it.close) { ra.last = 'ok'; finishRead(); return; }
          ra.last = v < it.answer ? 'up' : 'down';
          renderRead();
          const again = sheet.querySelector('#gb-hl'); if (again) again.focus();
        });
        input.addEventListener('keydown', e => { if (e.key === 'Enter') check.click(); });
        add(box, label, input);
        add(btns, check);
        const rev = el('div', 'gb-btns'); rev.appendChild(button('gb-btn', 'Reveal the answer', finishRead));
        kids.push(box, btns, rev);
      }
    }

    if (ra.game === 'camp-feud') {
      add(card, el('div', 'gb-kicker', 'Read out loud'), el('div', 'gb-say', 'We asked campers: ' + it.prompt + '. Name the top 5 answers!'));
      kids.push(card);
      const max = Math.max(1, Math.min(5, parseInt(s.feud_strikes, 10) || 3));
      const board = el('div');
      it.answers.forEach((a, i) => {
        const open = ra.done || ra.open.includes(i);
        const bar = el('button', 'gb-bar' + (open ? ' open' : '')); bar.type = 'button';
        const txt = el('span', 'a');
        txt.appendChild(document.createTextNode(open ? a : (state.ra.hidden ? '• • •' : 'Only you: ' + a)));
        if ((it.alts[i] || []).length) txt.appendChild(el('small', null, 'Also counts: ' + it.alts[i].join(', ')));
        add(bar, el('span', 'n', String(i + 1)), txt);
        if (!open) bar.addEventListener('click', () => {
          ra.open.push(i);
          if (ra.open.length === it.answers.length) { ra.last = 'got'; finishRead(); } else renderRead();
        });
        else bar.disabled = true;
        board.appendChild(bar);
      });
      kids.push(el('div', 'gb-note', ra.done ? '' : 'When they say an answer on the board, tap it to reveal it.'), board);
      const st = el('div', 'gb-strikes');
      for (let k = 0; k < max; k++) st.appendChild(el('span', k < ra.strikes ? 'on' : null, '\u2715'));
      kids.push(st);
      if (ra.done) kids.push(el('div', 'gb-done', ra.last === 'got' ? 'Board cleared! Amazing.' : 'Out of strikes! Here’s the whole board.'));
      else {
        add(btns, button('gb-btn', 'Wrong answer \u2715', () => {
          ra.strikes++;
          if (ra.strikes >= max) { ra.last = 'out'; finishRead(); } else renderRead();
        }), button('gb-btn', state.ra.hidden ? 'Show answers to me' : 'Hide answers', () => { state.ra.hidden = !state.ra.hidden; renderRead(); }));
        kids.push(btns);
      }
    }
    paint(head, age, ...kids, readFooter());
  }

  // ── open / close ───────────────────────────────────────
  function build() {
    if (overlay) return;
    const style = el('style'); style.id = 'gamebox-css'; style.textContent = CSS;
    document.head.appendChild(style);
    overlay = el('div', 'gb-overlay');
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', 'Game Box');
    sheet = el('div', 'gb-sheet');
    overlay.appendChild(sheet);
    overlay.addEventListener('click', e => { if (e.target === overlay) close(); });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && overlay.classList.contains('open')) close();
    });
    window.addEventListener('online', () => { flushQueue(); });
    document.body.appendChild(overlay);
  }

  // open('bus-bingo') goes straight to that game when it's available this week;
  // otherwise (or with no id) it opens the Game Box home.
  function open(gameId) {
    build();
    const stored = readStore();
    state.data = stored && stored.data ? stored.data : null;
    const ready = id => { const a = available(); return a.featured.includes(id) || a.others.includes(id); };
    state.wanted = gameId && !ready(gameId) ? gameId : '';   // open it once fresh content arrives
    if (gameId && ready(gameId)) launch(gameId);
    else renderHome();
    overlay.classList.add('open');
    flushQueue();

    const stale = !stored || Date.now() - (stored.savedAt || 0) > STALE_MS || missingGames(stored.data);
    if (stale) {
      refresh(missingGames(stored && stored.data)).then(data => {
        state.data = data;
        if (!overlay.classList.contains('open') || state.screen !== 'home') return;
        if (state.wanted && ready(state.wanted)) { const id = state.wanted; state.wanted = ''; launch(id); }
        else renderHome();
      }).catch(() => { /* offline: keep whatever we have */ });
    }
  }

  function close() {
    if (overlay) overlay.classList.remove('open');
  }

  window.GameBox = { open, close, flushQueue };
})();
