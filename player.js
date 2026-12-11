// Module player: Watch (completion from real playback) → Check → rating, with returning-counselor test-out.
(function () {
  'use strict';
  const fmt = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  const UI = {}; // per-module, in-memory state that survives re-renders (e.g. a missed test-out)
  window.TrainPlayer = { render };

  async function loadMeta(id) {
    try { const r = await fetch(`videos/${id}.json`); return r.ok ? await r.json() : null; } catch (e) { return null; }
  }

  function render(host, env) {
    const { h, mod, st } = env;
    const content = (window.TRAIN_CONTENT || {})[mod.id];
    const ui = (UI[mod.id] = UI[mod.id] || {});
    const row = step => st.progress.find(r => r.moduleId === mod.id && r.step === step);
    const done = step => !!row(step) && row(step).status === 'done';
    const mediaStep = mod.steps.includes('watch') ? 'watch' : 'read';
    const items = st.whatsnew.filter(w => w.moduleId === mod.id);
    const wholeChanged = items.some(w => !w.section);
    const sections = items.filter(w => w.section).map(w => w.section);
    const returning = st.path === 'returning';
    const eligible = returning && mod.testOut && !wholeChanged;
    const mediaDone = done(mediaStep), checkDone = done('check');
    const chaptersOnly = returning && checkDone && !mediaDone && sections.length > 0 && Number((row('check') || {}).score) === 100;
    const testFirst = eligible && !mediaDone && !checkDone && !ui.failedTestOut;
    const complete = mod.steps.every(done);

    host.textContent = '';
    host.append(h('button', { class: 'link', onclick: () => env.go('/') }, '← Back to my training'));
    const card = h('div', { class: 'card' });
    host.append(card);
    card.append(h('h2', {}, mod.title), h('div', { class: 'note' }, `About ${mod.minutes} min`));

    if (!content) { card.append(h('p', { class: 'note' }, 'This module is still being built. It will appear here once its video, check questions and practice are ready.')); return; }

    if (items.length) {
      card.append(h('div', { class: 'newbox' }, h('span', { class: 'tag' }, 'New for 2027'),
        items.map(w => h('div', {}, h('b', {}, w.item + ': '), w.description))));
    }
    const stepsBar = h('div', { class: 'steps' }, mod.steps.map(s => h('span', { class: 'st' + (done(s) ? ' done' : '') },
      (done(s) ? '✓ ' : '') + (s === 'check' && testFirst ? 'Show what you know' : s[0].toUpperCase() + s.slice(1)) +
      (done(s) && row(s).testedOut === 'Yes' ? ' (tested out)' : ''))));
    card.append(stepsBar);
    const body = h('div', { class: 'panel' }); card.append(body);

    if (complete) return completePanel(body, env, mod);
    if (testFirst) return checkPanel(body, env, content, { mode: 'testout', sections, wholeChanged, eligible, mediaStep, sectionsList: sections, ui });
    if (!mediaDone) return mediaStep === 'read' ? readPanel(body, env, mod, content) : watchPanel(body, env, mod, { chaptersOnly, sections, mediaStep });
    if (!checkDone) return checkPanel(body, env, content, { mode: 'normal', sections, wholeChanged, mediaStep, ui });
    return doPanel(body, env, mod, content);
  }

  // ── Watch ─────────────────────────────────────────────
  function watchPanel(body, env, mod, o) {
    const { h } = env;
    const base = (window.TRAIN_CONTENT[mod.id] || {}).video;
    body.append(h('div', { class: 'note' }, 'Loading video…'));
    loadMeta(mod.id).then(async meta => {
      body.textContent = '';
      if (!meta) return scriptPlaceholder(body, env, mod);
      const ranges = o.chaptersOnly
        ? meta.scenes.filter(s => o.sections.includes(s.id)).map(s => [s.start, s.end])
        : [[0, meta.duration]];
      if (o.chaptersOnly) body.append(h('p', {}, 'Nice work! You passed the check. Please watch just the new part of this module:'));
      body.append(videoPlayer(env, base, ranges, async () => {
        const res = await env.api('step', { moduleId: mod.id, step: o.mediaStep, testedOut: o.chaptersOnly });
        if (res.ok) env.rerender(); else body.append(h('div', { class: 'err' }, 'Couldn’t save your progress — check your connection and play again.'));
      }, true));
    });
  }

  // Plays `ranges` in order. Completion needs >=95% of every range actually played; no skipping ahead on first viewing.
  function videoPlayer(env, base, ranges, onComplete, enforce) {
    const { h } = env;
    const video = h('video', { playsinline: true, 'webkit-playsinline': true, preload: 'metadata', poster: base + '.poster.jpg',
      disablepictureinpicture: true, controlslist: 'nodownload noremoteplayback nofullscreen', style: 'width:100%;border-radius:10px;background:#000;display:block' },
      h('source', { src: base + '.mp4', type: 'video/mp4' }),
      h('track', { kind: 'captions', src: base + '.vtt', srclang: 'en', label: 'English', default: true }));
    const played = ranges.map(() => new Set());
    let ri = 0, furthest = ranges[0][0], last = null, finished = false;
    const total = r => Math.max(1, r[1] - r[0]);
    const covered = i => [...played[i]].filter(s => s >= Math.floor(ranges[i][0]) && s < ranges[i][1]).length;
    const ok = i => covered(i) >= 0.95 * total(ranges[i]);

    const play = h('button', { class: 'primary', style: 'margin:8px 0 0', 'aria-label': 'Play' }, '▶ Play');
    const bar = h('div', { class: 'vbar', role: 'slider', 'aria-label': 'Video progress', 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': '0', tabindex: '0' }, h('i', {}));
    const time = h('span', { class: 'note' }, '');
    const cc = h('button', { class: 'link', 'aria-pressed': 'true' }, 'Captions: on');
    const wrap = h('div', {}, video, bar, h('div', { class: 'vrow' }, time, cc), play);

    const range = () => ranges[ri];
    const update = () => {
      const [a, b] = range(); const t = video.currentTime;
      bar.firstChild.style.width = Math.max(0, Math.min(100, 100 * (t - a) / total(range()))) + '%';
      bar.setAttribute('aria-valuenow', String(Math.round(100 * (t - a) / total(range()))));
      time.textContent = `${fmt(Math.max(0, t - a))} / ${fmt(b - a)}` + (ranges.length > 1 ? ` · part ${ri + 1} of ${ranges.length}` : '');
    };
    video.addEventListener('loadedmetadata', () => { video.currentTime = range()[0]; update(); });
    video.addEventListener('timeupdate', () => {
      const t = video.currentTime;
      if (!video.paused && !video.seeking && last !== null && t >= last && t - last <= 2.5 * Math.max(1, video.playbackRate)) {
        for (let s = Math.floor(last); s <= Math.floor(t); s++) played[ri].add(s);
        furthest = Math.max(furthest, t);
      }
      last = t;
      if (t >= range()[1] - 0.15 || video.ended) {
        video.pause();
        if (ok(ri)) {
          if (ri + 1 < ranges.length) { ri++; furthest = range()[0]; last = null; video.currentTime = range()[0]; }
          else if (!finished) { finished = true; onComplete(); }
        } else if (!finished) { video.currentTime = range()[0]; last = null; }
      }
      update();
    });
    video.addEventListener('seeking', () => {
      const [a, b] = range(), t = video.currentTime;
      if (t < a) video.currentTime = a;
      else if (t > b) video.currentTime = b - 0.2;
      else if (enforce && t > furthest + 0.6) video.currentTime = furthest; // no skipping ahead
      last = video.currentTime;
    });
    const sync = () => { play.textContent = video.paused ? '▶ Play' : '⏸ Pause'; play.setAttribute('aria-label', video.paused ? 'Play' : 'Pause'); };
    video.addEventListener('play', sync); video.addEventListener('pause', sync);
    const toggle = () => { video.paused ? video.play() : video.pause(); };
    play.addEventListener('click', toggle); video.addEventListener('click', toggle);
    const seekTo = clientX => { const r = bar.getBoundingClientRect(); const f = Math.max(0, Math.min(1, (clientX - r.left) / r.width)); video.currentTime = range()[0] + f * total(range()); };
    bar.addEventListener('click', e => seekTo(e.clientX));
    bar.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') video.currentTime = Math.max(range()[0], video.currentTime - 5); if (e.key === 'ArrowRight') video.currentTime += 5; });
    cc.addEventListener('click', () => {
      const tr = video.textTracks[0]; if (!tr) return;
      const on = tr.mode !== 'showing'; tr.mode = on ? 'showing' : 'hidden';
      cc.textContent = 'Captions: ' + (on ? 'on' : 'off'); cc.setAttribute('aria-pressed', String(on));
    });
    wrap.__test = { video, played };
    return wrap;
  }

  // ── Check ─────────────────────────────────────────────
  function checkPanel(body, env, content, o) {
    const { h, mod } = env;
    const qs = content.checks; let qi = 0, firstTry = 0, answers = 0, wrongThisQ = false, missed = 0;
    const testout = o.mode === 'testout';
    body.append(h('p', { class: 'note' }, testout
      ? 'You’ve done this before — get every question right on the first try and you can skip the video. Miss one and we’ll watch together first.'
      : 'A few quick questions. Wrong answers are okay — you can try again.'));
    const q = h('div', {}); body.append(q);

    function show() {
      q.textContent = ''; wrongThisQ = false;
      const item = qs[qi], tagged = item.section && (o.sections.includes(item.section));
      q.append(h('div', { class: 'note' }, `Question ${qi + 1} of ${qs.length}`),
        h('h3', { style: 'margin:4px 0 8px' }, item.text, tagged ? h('span', { class: 'tag', style: 'margin-left:8px' }, 'New for 2027') : null));
      const fb = h('div', { role: 'status', 'aria-live': 'polite', style: 'margin-top:8px' });
      const opts = item.options.map(op => {
        const b = h('button', { class: 'opt', onclick: () => pick(op, b, fb, opts, item) }, h('b', {}, op.k + '  '), op.t);
        return b;
      });
      q.append(h('div', {}, opts), fb);
    }

    async function pick(op, btn, fb, opts, item) {
      answers++;
      const right = op.k === item.correct;
      env.api('answer', { moduleId: mod.id, qid: item.id, choice: op.k, correct: right });
      fb.textContent = '';
      if (right) {
        if (!wrongThisQ) firstTry++;
        btn.classList.add('right'); opts.forEach(b => (b.disabled = true));
        fb.append(h('div', { class: 'good' }, '✓ ' + item.why),
          h('button', { class: 'primary', onclick: next }, qi + 1 < qs.length ? 'Next question' : 'Finish'));
      } else {
        wrongThisQ = true; btn.classList.add('wrong'); btn.disabled = true;
        if (testout) {
          missed++; opts.forEach(b => (b.disabled = true));
          opts.find(b => b.textContent.trim().startsWith(item.correct)).classList.add('right');
          fb.append(h('div', { class: 'bad' }, (op.note || 'Not quite.') + ' The right answer: ' + item.why),
            h('button', { class: 'primary', onclick: next }, qi + 1 < qs.length ? 'Next question' : 'Finish'));
        } else {
          fb.append(h('div', { class: 'bad' }, 'Not quite — ' + (op.note || 'try another answer.')));
        }
      }
    }

    async function next() {
      if (++qi < qs.length) return show();
      q.textContent = '';
      const score = Math.round(100 * firstTry / qs.length);
      if (testout && missed > 0) {
        o.ui.failedTestOut = true;
        q.append(h('p', {}, `You got ${firstTry} of ${qs.length} on the first try. Let’s watch the video first, then try the questions again.`),
          h('button', { class: 'primary', onclick: env.rerender }, 'Watch the video'));
        return;
      }
      const res = await env.api('step', { moduleId: mod.id, step: 'check', score, attempts: answers });
      if (!res.ok) { q.append(h('div', { class: 'err' }, 'Couldn’t save your progress — check your connection and tap Finish again.'), h('button', { class: 'primary', onclick: next }, 'Try saving again')); qi = qs.length - 1; return; }
      if (testout && !o.sections.length) await env.api('step', { moduleId: mod.id, step: o.mediaStep, testedOut: true });
      env.rerender();
    }
    show();
  }

  // ── Video not rendered yet: show the draft script ─────
  // Live: read-only (the Watch step can't be completed without the real video).
  // Preview (?preview=): a clearly labeled button marks it watched so the rest of the module can be tried.
  async function scriptPlaceholder(body, env, mod) {
    const { h } = env;
    let script = null;
    try { const r = await fetch(`videos/${mod.id}.script.json`); if (r.ok) script = await r.json(); } catch (e) {}
    body.append(h('div', { class: 'soon' }, h('div', { class: 'soonicon', 'aria-hidden': 'true' }, '🎬'),
      h('b', {}, 'Video coming soon'), h('div', { class: 'note' }, 'This video is still being made. Here’s what it will cover.')));
    if (script && script.scenes) {
      body.append(h('ol', { class: 'scenes' }, script.scenes.map(s => h('li', {}, h('b', {}, s.title), h('span', {}, s.text)))));
    }
    if (env.preview) {
      body.append(h('button', { class: 'primary', onclick: async () => {
        const res = await env.api('step', { moduleId: mod.id, step: 'watch' }); if (res.ok) env.rerender();
      } }, 'Preview only: mark as watched'));
    }
  }

  // ── Read: phone-sized cards from the Part 1 slides ────
  function cardsViewer(env, cards, onLastReached) {
    const { h } = env;
    let i = 0, reachedEnd = false;
    const wrap = h('div', { class: 'cards' });
    const face = h('div', { class: 'cardface', 'aria-live': 'polite' });
    const count = h('span', { class: 'note' });
    const dots = h('div', { class: 'dots', 'aria-hidden': 'true' }, cards.map(() => h('i', {})));
    const prev = h('button', { class: 'nav', 'aria-label': 'Previous card' }, '‹ Back');
    const next = h('button', { class: 'nav fwd', 'aria-label': 'Next card' }, 'Next ›');
    const show = () => {
      const c = cards[i];
      face.textContent = '';
      face.append(h('h3', {}, c.title));
      // Optional picture(s): one image, or a list of { src, alt } shown stacked. `shot` frames a real screenshot.
      if (c.img) {
        const imgs = (Array.isArray(c.img) ? c.img : [{ src: c.img, alt: c.alt }])
          .map(m => h('img', { class: 'cardimg', src: m.src, alt: m.alt || '', loading: i === 0 ? 'eager' : 'lazy', decoding: 'async' }));
        face.append(c.shot ? h('figure', { class: 'cardshot' }, imgs, h('figcaption', {}, 'Screenshot · made-up names')) : h('div', { class: 'cardimgs' }, imgs));
      }
      // A point is plain text, or [bold lead, rest]. Always rendered as text, never HTML.
      const pt = p => Array.isArray(p) ? h('li', {}, h('b', {}, p[0]), p[1]) : h('li', {}, p);
      if (c.points && c.points.length) face.append(h(c.ordered ? 'ol' : 'ul', {}, c.points.map(pt)));
      if (c.key) face.append(h('div', { class: 'cardkey' }, c.key.map(k => h('div', {}, h('img', { src: k.icon, alt: '' }), h('span', {}, h('b', {}, k.b), k.t)))));
      if (c.caption) face.append(h('p', { class: 'cardcap' }, c.caption));
      if (c.note) face.append(h('div', { class: 'newbox' }, h('span', { class: 'tag' }, 'Note for 2027'), ' ', c.note));
      count.textContent = `Card ${i + 1} of ${cards.length}`;
      [...dots.children].forEach((d, k) => d.className = k === i ? 'on' : k < i ? 'seen' : '');
      prev.disabled = i === 0; next.disabled = i === cards.length - 1;
      if (i === cards.length - 1 && !reachedEnd) { reachedEnd = true; onLastReached(); }
      const nx = cards[i + 1];
      if (nx && nx.img) (Array.isArray(nx.img) ? nx.img : [{ src: nx.img }]).forEach(m => { new Image().src = m.src; });
    };
    prev.addEventListener('click', () => { if (i > 0) { i--; show(); } });
    next.addEventListener('click', () => { if (i < cards.length - 1) { i++; show(); } });
    let x0 = null;
    face.addEventListener('pointerdown', e => { x0 = e.clientX; });
    face.addEventListener('pointerup', e => {
      if (x0 === null) return; const dx = e.clientX - x0; x0 = null;
      if (dx < -40 && i < cards.length - 1) { i++; show(); } else if (dx > 40 && i > 0) { i--; show(); }
    });
    wrap.append(face, dots, h('div', { class: 'vrow' }, prev, count, next));
    show();
    return wrap;
  }

  function readPanel(body, env, mod, content) {
    const { h } = env;
    if (!content.cards || !content.cards.length) { body.append(h('p', { class: 'note' }, 'The reading cards for this module are still being built.')); return; }
    const finish = h('button', { class: 'primary', disabled: true }, 'Read to the last card to continue');
    finish.addEventListener('click', async () => {
      finish.disabled = true;
      const res = await env.api('step', { moduleId: mod.id, step: 'read' });
      if (res.ok) env.rerender(); else { finish.disabled = false; body.append(h('div', { class: 'err' }, 'Couldn’t save your progress — check your connection and try again.')); }
    });
    body.append(h('p', { class: 'note' }, 'Swipe or tap Next to read each card.'),
      cardsViewer(env, content.cards, () => { finish.disabled = false; finish.textContent = 'I’ve read these cards'; }), finish);
  }

  // ── Do: practice drills ───────────────────────────────
  function doPanel(body, env, mod, content) {
    const { h } = env;
    const drills = content.practice || [];
    const save = async () => {
      const res = await env.api('step', { moduleId: mod.id, step: 'do' });
      if (res.ok) env.rerender(); else body.append(h('div', { class: 'err' }, 'Couldn’t save your progress — check your connection and try again.'));
    };
    if (!drills.length) {
      body.append(h('div', { class: 'soon' }, h('div', { class: 'soonicon', 'aria-hidden': 'true' }, '🛠️'),
        h('b', {}, 'Practice coming soon'), h('div', { class: 'note' }, 'The hands-on practice for this module is still being built.')));
      if (env.preview) body.append(h('button', { class: 'primary', onclick: save }, 'Preview only: mark practice done'));
      return;
    }
    let di = 0;
    const host = h('div', {});
    body.append(h('p', { class: 'note' }, 'Practice time! Wrong answers are okay — keep trying until each one is right.'), host);
    const nextDrill = () => { di++; run(); };
    const run = () => {
      host.textContent = '';
      if (di >= drills.length) {
        host.append(h('div', { class: 'good' }, '✓ Practice complete!'), h('button', { class: 'primary', onclick: save }, 'Finish'));
        return;
      }
      const d = drills[di];
      host.append(h('div', { class: 'note' }, `Practice ${di + 1} of ${drills.length}`), h('h3', { style: 'margin:4px 0 8px' }, d.title));
      const box = h('div', {}); host.append(box);
      ({ match: matchDrill, order: orderDrill, scenario: scenarioDrill, tap: tapDrill, app: appDrill })[d.type](box, env, d, nextDrill, di + 1 < drills.length);
    };
    run();
  }
  const doneBtn = (h, more, onNext) => h('button', { class: 'primary', onclick: onNext }, more ? 'Next practice' : 'Done');

  function matchDrill(box, env, d, onNext, more) {
    const { h } = env;
    const picks = {}, stats = tracker(env, d);
    box.append(h('p', { style: 'margin:0 0 6px' }, d.prompt));
    const fb = h('div', { role: 'status', 'aria-live': 'polite' });
    const rows = d.items.map((it, k) => {
      const btns = d.choices.map(c => h('button', { class: 'chipbtn', 'aria-pressed': 'false', onclick: () => {
        picks[k] = c; btns.forEach(b => b.setAttribute('aria-pressed', String(b.textContent === c))); row.classList.remove('wrong'); } }, c));
      const row = h('div', { class: 'matchrow' }, h('div', { class: 'ml' }, it.label), h('div', { class: 'mc' }, btns));
      return row;
    });
    const check = h('button', { class: 'primary' }, 'Check my answers');
    check.addEventListener('click', () => {
      let wrong = 0;
      d.items.forEach((it, k) => { const ok = picks[k] === it.answer; rows[k].classList.toggle('wrong', !ok); rows[k].classList.toggle('right', ok); if (!ok) wrong++; });
      fb.textContent = '';
      if (wrong) { stats.miss(); fb.append(h('div', { class: 'bad' }, `${wrong} to fix — the ones outlined in red. Try again.`)); return; }
      stats.finish();
      rows.forEach(r => r.querySelectorAll('button').forEach(b => b.disabled = true));
      check.remove(); fb.append(h('div', { class: 'good' }, '✓ All correct!'), doneBtn(h, more, onNext));
    });
    box.append(...rows, check, fb);
  }

  function orderDrill(box, env, d, onNext, more) {
    const { h } = env;
    const stats = tracker(env, d);
    const shuffled = d.steps.map((s, k) => ({ s, k }));
    for (let i = shuffled.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]; }
    if (shuffled.every((x, i) => x.k === i)) shuffled.push(shuffled.shift()); // never start already in order
    let nextK = 0;
    const done = h('ol', { class: 'ordered' });
    const fb = h('div', { role: 'status', 'aria-live': 'polite' });
    box.append(h('p', { style: 'margin:0 0 6px' }, d.prompt), done);
    const pool = h('div', {});
    shuffled.forEach(x => {
      const b = h('button', { class: 'opt' }, x.s);
      b.addEventListener('click', () => {
        fb.textContent = '';
        if (x.k === nextK) {
          nextK++; b.remove(); done.append(h('li', {}, x.s));
          if (nextK === d.steps.length) { stats.finish(); fb.append(h('div', { class: 'good' }, '✓ That’s the right order!'), doneBtn(h, more, onNext)); }
        } else {
          stats.miss();
          b.classList.add('wrong'); setTimeout(() => b.classList.remove('wrong'), 600);
          fb.append(h('div', { class: 'bad' }, `Not yet — what comes ${nextK === 0 ? 'first' : 'next'}?`));
        }
      });
      pool.append(b);
    });
    box.append(pool, fb);
  }

  // A practice screenshot (names and addresses made up) shown at phone size.
  const shot = (h, d) => h('figure', { class: 'shot' }, h('img', { src: d.img, alt: d.alt || '' }),
    h('figcaption', {}, 'Practice screen · made-up names'));

  // Tap-the-screen: the right spot is an invisible button over the screenshot (so it also works by keyboard and
  // screen reader); a tap anywhere else marks the miss and lights up the right spot with the reason.
  function tapDrill(box, env, d, onNext, more) {
    const { h } = env;
    const stats = tracker(env, d);
    const fb = h('div', { role: 'status', 'aria-live': 'polite' });
    const [x, y, w, ht] = d.target;
    const tgt = h('button', { class: 'tgt', 'aria-label': d.label || 'Tap here', style: `left:${x}%;top:${y}%;width:${w}%;height:${ht}%` });
    const fig = shot(h, d), frame = h('div', { class: 'tapframe' }, fig.firstChild, tgt);
    fig.prepend(frame);
    let done = false;
    tgt.addEventListener('click', e => {
      e.stopPropagation(); if (done) return; done = true;
      frame.querySelectorAll('.dot').forEach(n => n.remove());
      tgt.classList.remove('show'); tgt.classList.add('ok'); fb.textContent = ''; stats.finish();
      fb.append(h('div', { class: 'good' }, '✓ ' + d.why), doneBtn(h, more, onNext));
    });
    frame.addEventListener('click', e => {
      if (done) return;
      stats.miss();
      const r = frame.getBoundingClientRect();
      frame.querySelectorAll('.dot').forEach(n => n.remove());
      frame.append(h('span', { class: 'dot', style: `left:${100 * (e.clientX - r.left) / r.width}%;top:${100 * (e.clientY - r.top) / r.height}%` }));
      tgt.classList.add('show'); fb.textContent = '';
      fb.append(h('div', { class: 'bad' }, (d.miss || 'Not there.') + ' Tap the highlighted spot.'));
    });
    box.append(h('p', { style: 'margin:0 0 6px' }, d.prompt), fig, fb);
  }

  // Practice bus app: the real Bus Comms app with made-up families (practice/app/runner.js). A task is done
  // when the practice server sees the right action, e.g. { goal: [{ event: 'broadcast' }] }. Goal steps must
  // happen in order; each step matches when every key it lists equals the event's value (`href` matches by prefix,
  // `say` is the nudge shown once that step is done, `miss` the note when the right kind of action goes wrong).
  function appDrill(box, env, d, onNext, more) {
    const { h } = env;
    const fb = h('div', { role: 'status', 'aria-live': 'polite' });
    const note = h('div', { class: 'pbnote', role: 'status', 'aria-live': 'polite' });
    const stage = h('div', { class: 'pbstage' }, h('div', { class: 'pbbanner' }, 'Practice mode · nothing is sent'));
    const hint = h('details', { class: 'pbhint' }, h('summary', {}, 'Need a hint?'), h('div', {}, d.hint || ''));
    const restart = h('button', { class: 'pbrestart' }, '↺ Start this practice over');
    box.append(h('p', { style: 'margin:0 0 6px' }, d.prompt), hint, note, stage, restart, fb);
    if (!window.PracticeBus) { fb.append(h('div', { class: 'bad' }, 'The practice app didn’t load. Refresh and try again.')); return; }
    const stats = tracker(env, d);
    hint.addEventListener('toggle', () => { if (hint.open) stats.hint(); });
    const goal = d.goal || [];
    let step = 0, done = false, session = null, timer = null;
    const matches = (g, type, data) => g.event === type && Object.keys(g).every(k => k === 'event' || k === 'say' || k === 'miss' ||
      (k === 'href' ? String(data.href || '').startsWith(g.href) : data[k] === g[k]));
    const finish = () => {
      done = true; clearInterval(timer); restart.remove();
      stats.finish();
      fb.textContent = '';
      fb.append(h('div', { class: 'good' }, '✓ ' + d.why), doneBtn(h, more, () => { if (session) session.stop(); onNext(); }));
    };
    const say = (cls, text) => { note.textContent = ''; note.append(h('div', { class: cls }, text)); };
    const miss = text => { stats.miss(); say('bad', text); };
    // Real actions in the app (something "sent"). One that isn't this task's next step gets a note and counts as a miss.
    const ACTIONS = ['reply', 'quick', 'broadcast', 'location', 'alldone', 'gps', 'gps:end', 'games:submit', 'login'];
    const onEvent = (type, data) => {
      if (done) return;
      if (type === 'link') {
        const what = /^tel:911/.test(data.href) ? 'call 911' : /^tel:/.test(data.href) ? 'call that number' : /^sms:/.test(data.href) ? 'start a text' : 'open that page';
        say('soon', `In the real app this would ${what}. In practice, nothing happens.`);
      }
      if (type === 'offline') say('bad', 'No signal! Your message didn’t send. Check that it’s still in the box, then send it again.');
      if (type === 'refused') miss('That part of the app isn’t in practice mode. Tap “Start this practice over” if you’re stuck.');
      const want = goal[step];
      if (want && matches(want, type, data)) {
        step++;
        if (step === goal.length) finish();
        else if (want.say) say('good', want.say);
        return;
      }
      if (type === 'alldone' && data.early) return miss('Not yet — All Done is only for the afternoon, after your last drop-off.');
      if (type === 'login' && !data.ok) return miss('That PIN didn’t work. It’s the last 4 digits of your cell + your 2-digit bus number.');
      if (type === 'games:answers' && !data.available) return miss('Today’s Answers unlock after your bus submits. Play the round first.');
      if (want && want.event === type && want.miss) return miss(want.miss);
      if (ACTIONS.indexOf(type) >= 0 && !(type === 'login' && data.ok)) {
        miss('That worked in the app, but it isn’t what this task asks. Read the task again, or open the hint.');
      }
    };
    const startApp = () => {
      step = 0; note.textContent = '';
      return window.PracticeBus.start(stage, d, onEvent).then(s => {
        session = s;
        if (d.locationRequest) {
          const ping = h('button', { class: 'pbpush' }, h('b', {}, '📍 Location Requested'), h('span', {}, `Dispatch needs Bus ${(d.setup && d.setup.bus) || 21}'s location. Tap to share.`));
          ping.addEventListener('click', () => { ping.remove(); s.locationRequest(); });
          stage.insertBefore(ping, s.frame);
        }
      });
    };
    // Starting over swaps in a fresh copy of the app (made-up data and clock reset). For when a counselor logs out,
    // wanders off, or wants a clean try.
    restart.addEventListener('click', () => {
      if (done) return;
      stats.restart();
      if (session) session.stop();
      stage.querySelectorAll('.pbpush').forEach(n => n.remove());
      startApp().then(() => say('soon', 'Fresh start! Same task as above.'));
    });
    if (d.timer) {
      const end = Date.now() + d.timer * 1000;
      const clock = h('div', { class: 'pbtimer', 'aria-live': 'off' });
      stage.prepend(clock);
      const tick = () => {
        const left = Math.max(0, Math.round((end - Date.now()) / 1000));
        clock.textContent = left ? `⏱ ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')} left` : '⏱ Time’s up — in real life the bus staff would now get a text. Keep going.';
      };
      tick(); timer = setInterval(() => { if (!stage.isConnected) { clearInterval(timer); if (session) session.stop(); return; } tick(); }, 1000);
    }
    startApp().then(() => box.scrollIntoView({ block: 'start', behavior: 'smooth' }))
      .catch(() => fb.append(h('div', { class: 'bad' }, 'The practice app didn’t load. Check your connection and try again.')));
  }

  // Practice stats for the dashboard: wrong tries, hint opened, restarts and time, saved once when a drill is done.
  function tracker(env, d) {
    const t0 = Date.now(); let misses = 0, hint = false, restarts = 0, sent = false;
    return {
      miss: () => { misses++; },
      hint: () => { hint = true; },
      restart: () => { restarts++; },
      finish: () => {
        if (sent || !d.id) return; sent = true;
        env.api('practice', { moduleId: env.mod.id, drillId: d.id, misses: Math.min(misses, 99), hint,
          restarts: Math.min(restarts, 20), secs: Math.min(Math.round((Date.now() - t0) / 1000), 3600) });
      },
    };
  }

  function scenarioDrill(box, env, d, onNext, more) {
    const { h } = env;
    const stats = tracker(env, d);
    const fb = h('div', { role: 'status', 'aria-live': 'polite' });
    box.append(h('p', { style: 'margin:0 0 6px' }, d.text));
    if (d.img) box.append(shot(h, d));
    const opts = d.options.map(op => {
      const b = h('button', { class: 'opt' }, h('b', {}, op.k + '  '), op.t);
      b.addEventListener('click', () => {
        fb.textContent = '';
        if (op.k === d.correct) {
          b.classList.add('right'); opts.forEach(x => x.disabled = true); stats.finish();
          fb.append(h('div', { class: 'good' }, '✓ ' + d.why), doneBtn(h, more, onNext));
        } else { stats.miss(); b.classList.add('wrong'); b.disabled = true; fb.append(h('div', { class: 'bad' }, 'Not quite — ' + (op.note || 'try another answer.'))); }
      });
      return b;
    });
    box.append(...opts, fb);
  }

  // ── Done + rating ─────────────────────────────────────
  function completePanel(body, env, mod) {
    const { h } = env;
    body.append(h('div', { class: 'good' }, '🎉 Module complete!'));
    const key = 'dkTrain_rated_' + mod.id;
    if (!localStorage.getItem(key)) {
      const box = h('div', { class: 'wn' }, h('b', {}, 'Was this module clear?'));
      const thanks = () => { localStorage.setItem(key, '1'); box.textContent = 'Thanks for the feedback!'; };
      const send = (clear, comment) => { env.api('rate', { moduleId: mod.id, clear, comment: comment || '' }); thanks(); };
      box.append(h('div', { class: 'seg' },
        h('button', { onclick: () => send('Yes') }, 'Yes'),
        h('button', { onclick: () => {
          box.textContent = '';
          const ta = h('textarea', { maxlength: '500', rows: '3', style: 'width:100%;font:inherit;padding:8px;border:2px solid var(--border);border-radius:8px', 'aria-label': 'What was confusing?', placeholder: 'What was confusing? (optional)' });
          box.append(h('b', {}, 'What was confusing?'), ta, h('button', { class: 'primary', onclick: () => send('No', ta.value) }, 'Send'));
        } }, 'Not really')));
      body.append(box);
    }
    const hasVideo = mod.steps.includes('watch') && (window.TRAIN_CONTENT[mod.id] || {}).video;
    if (hasVideo) {
      const again = h('div', {});
      body.append(h('button', { class: 'link', onclick: async () => {
        const meta = await loadMeta(mod.id);
        if (meta) { again.textContent = ''; again.append(videoPlayer(env, window.TRAIN_CONTENT[mod.id].video, [[0, meta.duration]], () => {}, false)); }
      } }, done_(env, mod) ? 'Watch anyway' : 'Watch the video again'), again);
    }
    const cards = mod.steps.includes('read') && ((window.TRAIN_CONTENT[mod.id] || {}).cards || []);
    if (cards && cards.length) {
      const again = h('div', {});
      body.append(h('button', { class: 'link', onclick: () => { again.textContent = ''; again.append(cardsViewer(env, cards, () => {})); } }, 'Review the cards'), again);
    }
    body.append(h('button', { class: 'primary', onclick: () => env.go('/') }, 'Back to my training'));
  }
  const done_ = (env, mod) => { const r = env.st.progress.find(x => x.moduleId === mod.id && x.step === 'watch'); return !!r && r.testedOut === 'Yes'; };
})();
