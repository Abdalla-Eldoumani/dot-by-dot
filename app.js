// Dot by Dot Arabic, audio page.
// The words live in the HTML. This file puts them on the cover, where a pen writes
// them while the voice reads, and adds the three games: trace, find and dictation.

const html = document.documentElement;
const book = html.dataset.book;
const base = html.dataset.base;
const kids = book === 'kids';
const $ = (q, el = document) => el.querySelector(q);
const $$ = (q, el = document) => [...el.querySelectorAll(q)];
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const wait = ms => new Promise(done => setTimeout(done, ms));
const shuffle = list => {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const HAND = matchMedia('(pointer: coarse)').matches ? 'a finger' : 'the mouse';
const ICON = {
  play: '<path d="M8 5.2v13.6L19 12z" fill="currentColor" stroke-linejoin="round"/>',
  pause: '<path d="M8.5 5.5v13M15.5 5.5v13"/>',
  back: '<path d="M15 5l-7 7 7 7"/>',
  ear: '<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor"/><path d="M15.5 9a4.5 4.5 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/>',
  yes: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  no: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>',
  star: '<path d="M12 3.2l2.7 5.7 6.2.8-4.6 4.3 1.2 6.2L12 17.1l-5.5 3.1 1.2-6.2L3.1 9.7l6.2-.8z"/>',
};
const icon = (name, cls = '') => `<svg class="i ${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICON[name]}</svg>`;

/* ---------- what is kept on this phone ---------- */

const KEY = 'dot-by-dot/' + book;
let kept = {};
try { kept = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { /* private window: nothing is kept */ }
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(kept)); } catch { /* same */ } };
const record = id => kept[id] ??= { heard: [], traced: [], done: [] };

/* ---------- the voice ---------- */

const audio = new Audio();
// iPhones let the page speak by itself only after a tap has started this player once.
const SILENCE = 'data:audio/wav;base64,UklGRmQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YUAAAACAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICA';
addEventListener('click', () => { audio.src = SILENCE; audio.play().catch(() => {}); }, { once: true, capture: true });
const copies = new Map(); // clips already fetched, so that a tap answers at once
let slow = false;
let hush = () => {};

function voice(src) {
  hush();
  return new Promise(done => {
    const end = ok => { audio.onended = audio.onerror = null; hush = () => {}; done(ok); };
    const start = from => {
      audio.src = from;
      audio.preservesPitch = true;
      audio.defaultPlaybackRate = audio.playbackRate = slow ? 0.7 : 1;
      audio.play().catch(e => { if (e.name === 'NotAllowedError') end(false); }); // no tap yet: the game has a button for that
    };
    hush = () => { audio.pause(); end(false); };
    audio.onended = () => end(true);
    audio.onerror = () => {
      if (copies.delete(src)) return start(src); // the copy did not play, so take the file itself
      $('.who').textContent = 'The sound did not load. Check the connection and tap again.';
      end(false);
    };
    start(copies.get(src) || src);
  });
}
async function fetchAhead(list) {
  if (navigator.connection?.saveData) return;
  const left = list.filter(src => src && !copies.has(src));
  await Promise.all([0, 1, 2].map(async () => {
    while (left.length) {
      const src = left.shift();
      try {
        const r = await fetch(src);
        if (r.ok) copies.set(src, URL.createObjectURL(new Blob([await r.arrayBuffer()], { type: 'audio/mpeg' })));
      } catch { return; }
    }
  }));
}
let lock;
const stayAwake = async on => {
  try {
    if (on && !lock) { lock = await navigator.wakeLock.request('screen'); lock.onrelease = () => { lock = null; }; }
    if (!on) await lock?.release();
  } catch { /* not every browser can */ }
};

/* ---------- the pen ---------- */

const NS = 'http://www.w3.org/2000/svg';
const add = (parent, tag, attrs) => {
  const el = document.createElementNS(NS, tag);
  for (const k in attrs) el.setAttribute(k, attrs[k]);
  return parent.appendChild(el);
};
const WIDE = 96;  // thickness of the pen, in font units
const DOT = 78;   // radius of a letter's dot
const SETTLE = 'cubic-bezier(.16,1,.3,1)';
let pens;         // from pen.json

function unpack(text) {
  const w = pens?.words[text];
  if (!w) return null;
  const strokes = w[0].map(parts => {
    const pts = [];
    for (let i = 0; i < parts.length; i += 3) {
      const l = pens.lines[parts[i]];
      let x = parts[i + 1], y = parts[i + 2];
      for (let j = 0; j < l.length; j += 2) pts.push([x += l[j], y += l[j + 1]]);
    }
    const at = [0];
    for (let i = 1; i < pts.length; i++) at.push(at[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    return { pts, at, long: at.at(-1), d: 'M' + pts.join('L') };
  });
  const pairs = [];
  for (let i = 0; i < w[1].length; i += 2) pairs.push([w[1][i], w[1][i + 1]]);
  const marks = [];
  for (let i = 0; i < w[2].length; i += 3) marks.push({ d: pens.marks[w[2][i]], x: w[2][i + 1], y: w[2][i + 2] });
  return { strokes, dots: pairs, marks, box: w[3] };
}
function along(s, t) {
  let i = 1;
  while (i < s.at.length - 1 && s.at[i] < t) i++;
  const span = s.at[i] - s.at[i - 1] || 1, f = Math.min(Math.max((t - s.at[i - 1]) / span, 0), 1);
  const [a, b] = [s.pts[i - 1], s.pts[i]];
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
}

// The board is the drawing on the cover. Everything on it is placed in font units and
// scaled as one group, so a word keeps its proportions on any screen.
const board = (() => {
  let svg, top, low, group, mine, word;
  let scale = 1, left = 0, down = 0;
  let part = [0, 1];     // the share of the height a word may use
  let redo = () => {};   // draws the same thing again once the pen data has arrived

  function mount(el) {
    svg = el;
    top = add(svg, 'line', { class: 'top' }); low = add(svg, 'line', { class: 'low' });
    group = add(svg, 'g', {}); mine = add(svg, 'g', { class: 'mine' });
    new ResizeObserver(place).observe(svg);
    // Older iPhones scroll the page under the finger unless they are told not to here as well.
    svg.addEventListener('touchmove', e => { if (svg.matches('.touch')) e.preventDefault(); }, { passive: false });
  }
  function place() {
    const W = svg.clientWidth, H = svg.clientHeight, y = H * part[0], h = H * (part[1] - part[0]);
    if (!W) return;
    if (word) {
      const [a, b, c, d] = word.box;
      scale = Math.min((W - 32) / (c - a + WIDE), (h - 20) / (d - b + WIDE), 0.28);
      left = W / 2 - (a + c) / 2 * scale;
      down = y + h / 2 - (b + d) / 2 * scale;
      group.setAttribute('transform', `translate(${left} ${down}) scale(${scale})`);
      group.style.setProperty('--wide', Math.min(Math.max(WIDE, 7 / scale), 190));
    } else {
      scale = Math.min(W, h * 1.6) / 4200;
      down = y + h * 0.62;
    }
    for (const [el, at] of [[top, -1480], [low, -24]]) {
      for (const [k, v] of [['x2', W], ['y1', down + at * scale], ['y2', down + at * scale]]) el.setAttribute(k, v);
    }
  }
  function letGo() {
    svg.onpointerdown = svg.onpointermove = svg.onpointerup = svg.onpointercancel = null;
    svg.classList.remove('touch');
  }
  function clear() {
    letGo();
    group.replaceChildren(); mine.replaceChildren(); mine.removeAttribute('style');
    word = null; part = [0, 1]; redo = () => {};
  }
  /** false while the pen data is still on its way: the printed word stands in for it */
  function set(text) {
    group.replaceChildren();
    word = unpack(text);
    if (!word) {
      group.removeAttribute('transform');
      add(group, 'text', { x: '50%', y: '65%', class: 'ar' }).textContent = text;
    }
    place();
    return !!word;
  }
  const line = (s, cls) => add(group, 'path', { d: s.d, class: cls });
  const dots = cls => word.dots.map(([cx, cy]) => add(group, 'circle', { cx, cy, r: DOT, class: cls }));
  const marks = () => word.marks.map(m => add(add(group, 'g', { transform: `translate(${m.x} ${m.y})` }), 'path', { d: m.d, class: 'mark' }));
  const land = (el, delay = 0) => el.animate(
    [{ transform: 'scale(0)' }, { transform: 'scale(1.3)', offset: 0.6 }, { transform: 'none' }], { duration: 260, delay, easing: SETTLE, fill: 'backwards' });
  const fadeIn = (el, delay) => el.animate(
    [{ opacity: 0, transform: 'translateY(-60px)' }, { opacity: 1, transform: 'none' }], { duration: 220, delay, easing: SETTLE, fill: 'backwards' });

  /** the pen writes the word: the lines first, then the dots, the vowel marks last. Returns how long it takes */
  function write(text, { pace = 1, keepMine = false } = {}) {
    keepMine ? letGo() : clear();
    redo = () => write(text, { pace, keepMine });
    if (!set(text)) return 0;
    const ink = word.strokes.map(s => line(s, 'ink')), spots = dots('dot'), vowels = marks();
    if (calm.matches) return 0;
    const long = word.strokes.reduce((sum, s) => sum + s.long, 0);
    const time = Math.min(Math.max(600, 350 + long * 0.13), 2300) * pace;
    let at = 60;
    word.strokes.forEach((s, i) => {
      const ms = Math.max(90, time * s.long / long);
      ink[i].style.strokeDasharray = `${s.long} ${s.long + 600}`;
      // starts a little further back than the line is long, or its round end would show too early
      ink[i].animate([{ strokeDashoffset: s.long + 300 }, { strokeDashoffset: s.long, offset: 0.001 }, { strokeDashoffset: 0 }],
        { duration: ms, delay: at, easing: 'cubic-bezier(.4,.1,.5,.95)', fill: 'backwards' });
      at += ms + 45;
    });
    spots.forEach(el => { land(el, at); at += 70; });
    vowels.forEach((el, i) => fadeIn(el, at + 60 + i * 35));
    return at + 60 + vowels.length * 35 + 220;
  }

  /** the word as dotted lines to go over with a finger, then its dots to tap */
  function trace(text, done) {
    clear();
    redo = () => trace(text, done);
    if (!set(text)) return;
    svg.classList.add('touch');
    word.strokes.forEach(s => line(s, 'ghost'));
    const rings = dots('ring'), ink = word.strokes.map(s => line(s, 'ink'));
    const nib = add(group, 'g', { class: 'nib' });
    add(nib, 'circle', { r: 1 }); add(nib, 'path', { d: 'M-.44 0H.44M.1-.36L.46 0L.1.36' });
    let n = 0, pos = 0, last = null; // which line, how far along it, and where the finger was
    const reach = Math.max(130, 26 / scale);

    const paint = () => word.strokes.forEach((s, i) => {
      const so = i < n ? s.long : i === n ? pos : 0;
      ink[i].style.strokeDasharray = `${s.long} ${s.long + 600}`;
      ink[i].style.strokeDashoffset = so ? s.long - so : s.long + 300;
    });
    const aim = () => {
      const s = word.strokes[n], from = along(s, Math.min(pos, s.long - 160)), to = along(s, Math.min(pos + 160, s.long)), [x, y] = along(s, pos);
      const turned = Math.atan2(to[1] - from[1], to[0] - from[0]) * 180 / Math.PI;
      nib.setAttribute('transform', `translate(${x} ${y}) rotate(${turned}) scale(${Math.max(95, 13 / scale)})`);
    };
    const finish = () => { letGo(); marks().forEach((el, i) => fadeIn(el, i * 40)); done(); };
    // The ink goes to the nearest point a little way ahead on the line. So it takes loops and teeth
    // in the right order, and a finger that slips off can come back to where it was.
    const follow = (x, y) => {
      const s = word.strokes[n], end = s.pts.at(-1);
      let near = reach;
      for (let t = pos, stop = Math.min(s.long, pos + reach * 2.2); t <= stop; t += 18) {
        const [a, b] = along(s, t), far = Math.hypot(a - x, b - y);
        if (far < near - 1) { near = far; pos = t; }
      }
      if (s.long - pos < reach * 0.45 && Math.hypot(end[0] - x, end[1] - y) < reach) {
        n++; pos = 0; last = null; navigator.vibrate?.(12);
      }
      paint();
      if (n < word.strokes.length) return aim();
      nib.remove();
      rings.length ? rings.forEach(r => r.classList.add('next')) : finish();
    };
    const fill = (x, y) => {
      const open = rings.filter(r => !r.matches('.full')).map(r => [Math.hypot(r.getAttribute('cx') - x, r.getAttribute('cy') - y), r]).sort((a, b) => a[0] - b[0])[0];
      if (!open || open[0] > reach * 2.4) return;
      open[1].classList.add('full'); land(open[1]); navigator.vibrate?.(12);
      if (rings.every(r => r.matches('.full'))) finish();
    };
    const units = e => { const r = svg.getBoundingClientRect(); return [(e.clientX - r.left - left) / scale, (e.clientY - r.top - down) / scale]; };
    svg.onpointerdown = e => {
      e.preventDefault(); svg.setPointerCapture(e.pointerId);
      if (n === word.strokes.length) return fill(...units(e));
      last = units(e); nib.classList.add('held'); follow(...last);
    };
    svg.onpointermove = e => { // a fast finger leaves gaps: walk across them in small steps
      if (!last) return;
      const [a, b] = last, [x, y] = units(e), steps = Math.ceil(Math.hypot(x - a, y - b) * scale / 6);
      for (let i = 1; i <= steps && last; i++) follow(a + (x - a) * i / steps, b + (y - b) * i / steps);
      if (last) last = [x, y];
    };
    svg.onpointerup = svg.onpointercancel = () => { last = null; nib.classList.remove('held'); };
    paint(); aim();
  }

  /** empty lines, on which a finger can write when `onfirst` is given */
  function blank(onfirst) {
    clear(); place();
    if (!onfirst) return;
    svg.classList.add('touch');
    let pts, path;
    const here = e => { const r = svg.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    svg.onpointerdown = e => {
      e.preventDefault(); svg.setPointerCapture(e.pointerId);
      if (!mine.childElementCount) onfirst();
      pts = [here(e)];
      path = add(mine, 'path', { d: `M${pts[0]}l0 .1` });
    };
    svg.onpointermove = e => {
      const p = here(e), q = pts?.at(-1);
      if (!q || Math.hypot(p[0] - q[0], p[1] - q[1]) < 2.5) return;
      pts.push(p);
      let d = `M${pts[0]}`; // curves through the middle of every two points take the corners out
      for (let i = 1; i < pts.length - 1; i++) d += `Q${pts[i]} ${(pts[i][0] + pts[i + 1][0]) / 2} ${(pts[i][1] + pts[i + 1][1]) / 2}`;
      path.setAttribute('d', `${d}L${p}`);
    };
    svg.onpointerup = svg.onpointercancel = () => { pts = null; };
  }
  /** the pen writes the word. What the finger wrote moves up, so that the two can be compared */
  function compare(text, pace) {
    if (mine.childElementCount) {
      const b = mine.getBBox(), W = svg.clientWidth, H = svg.clientHeight, k = Math.min(1, W * 0.7 / b.width, H * 0.3 / b.height);
      mine.style.transform = `translate(${W / 2 - (b.x + b.width / 2) * k}px, ${H * 0.2 - (b.y + b.height / 2) * k}px) scale(${k})`;
      part = [0.4, 1];
    }
    write(text, { pace, keepMine: true });
  }
  return { mount, clear, write, trace, blank, compare, rub: () => mine.replaceChildren(), again: () => redo() };
})();

/* ---------- the screen of a lesson ---------- */

const MODES = kids
  ? { listen: 'Say it', trace: 'Write it', find: 'Find it' }
  : { listen: 'Listen', trace: 'Trace', find: 'Find', dictation: 'Dictation' };
const lessons = $$('.lesson');
// The ids are there for browsers without script. Here they would make the page jump past the cover.
lessons.forEach(l => { l.dataset.id = l.id; l.removeAttribute('id'); });

const build = (tag, cls, inner = '') => Object.assign(document.createElement(tag), { className: cls, innerHTML: inner });
const stage = build('header', 'stage', `
  <h1 class="vh"></h1>
  <div class="bar"><a class="back" href="#">${icon('back')}<span></span></a><button class="slow" type="button" aria-pressed="false">Slower</button></div>
  <svg id="board" aria-hidden="true"></svg>
  <button class="ear" type="button" hidden>${icon('ear')}<span class="vh">Hear it again</span></button>
  <button class="rub" type="button" hidden>Rub it out</button>
  <div class="caption"><p class="what"></p><p class="who"></p></div>
  <div class="meter" aria-hidden="true"></div>
  <button class="all" type="button" hidden></button>`);
const panel = build('section', 'panel');
const nav = build('nav', 'modes', Object.entries(MODES).map(([k, name]) => `<a data-mode="${k}">${kids ? icon('star') : '<b></b>'}${name}</a>`).join(''));
nav.setAttribute('aria-label', 'What to do');

let lesson, mode;
let turn = 0; // goes up with everything that starts, so that older work knows it has been overtaken

const read = el => ({
  el, src: el.getAttribute('href'), by: el.dataset.by, pic: el.dataset.pic, about: el.dataset.about,
  text: el.dataset.w || $(':scope > .ar', el).textContent,
  say: el.dataset.say || $('i', el).textContent, means: $('.m', el)?.textContent || '',
});
const wordsOf = sec => $$('.w', sec).map(read);
const lettersOf = sec => $$('.letter > .say', sec).map(read);
/** every shape of the letters, or the digits of a number lesson */
const shapesOf = sec => [
  ...$$('.shapes button', sec).map(el => ({ ...read($('.say', el.closest('.letter'))), el, text: el.dataset.w, where: el.dataset.where, tip: el.dataset.tip })),
  ...$$('[data-digit]', sec).map(el => ({ ...read(el), text: el.dataset.digit })),
];
const label = it => `<i lang="ar-Latn">${it.say}</i>${it.where ? ', ' + it.where : ' ' + it.means}`;
const picture = name => `<svg viewBox="0 0 100 100" aria-hidden="true"><use href="${base}pictures.svg#${name}"/></svg>`;
const arabic = text => `<span class="ar" lang="ar" dir="rtl">${text}</span>`;

function caption(what, who = '') { $('.what').innerHTML = what; $('.who').textContent = who; }
function captionOf(it) {
  const who = !it.src ? 'No recording of this one yet' : it.by ? `Read by ${it.by}` : 'Read by a computer voice';
  caption(label(it), it.about && !it.where ? it.about : who);
}
function meter(done, total, cheer) {
  const m = $('.meter');
  m.className = `meter${total > 20 ? ' many' : ''}${cheer ? ' cheer' : ''}`;
  m.innerHTML = total > 1 ? Array.from({ length: total }, (_, i) => `<b style="--n:${i}" class="${i < done ? 'on' : ''}"></b>`).join('') : '';
}
function finished(name) {
  const r = record(lesson.dataset.id);
  if (r.done.includes(name)) return;
  r.done.push(name); keep();
  $(`[data-mode=${name}]`, nav).classList.add('done', 'new');
}

/** the voice says it while the pen writes it. True when it was heard to the end */
async function hear(it, draw = true) {
  const mine = ++turn;
  if (draw) { board.write(it.text, { pace: slow ? 1.7 : 1 }); captionOf(it); }
  return !!it.src && await voice(it.src) && mine === turn;
}

/* listen */

function listen() {
  const r = record(lesson.dataset.id), words = wordsOf(lesson), letters = lettersOf(lesson);
  const all = $('.all');
  let current = letters[0] || words[0], playing = false;

  const count = () => {
    meter(r.heard.length, words.length);
    if (words.every((w, i) => !w.src || r.heard.includes(i))) finished('listen');
  };
  const unfold = letter => { if (!kids) $$('.letter', lesson).forEach(l => l.classList.toggle('on', l === letter)); };
  const show = it => {
    current = it;
    $$('.now', lesson).forEach(el => el.classList.remove('now'));
    it.el.classList.add('now', 'open');
    if (it.el.matches('.say')) unfold(it.el.parentElement);
    const i = words.findIndex(w => w.el === it.el);
    if (i < 0) return;
    it.el.classList.add('heard');
    if (!r.heard.includes(i)) { r.heard.push(i); keep(); }
    count();
  };
  const playButton = on => {
    playing = on;
    all.innerHTML = icon(on ? 'pause' : 'play') + `<span class="vh">${on ? 'Pause' : `Play all ${words.length} words`}</span>`;
    stayAwake(on);
  };
  const tap = it => { playButton(false); show(it); hear(it); };
  const cover = button => {
    const on = lesson.classList.toggle('covered');
    $$('.open', lesson).forEach(w => w.classList.remove('open'));
    button.textContent = on ? 'Uncover the gray strip' : 'Cover the gray strip';
    if (on) caption('Read it, then tap it to check.');
  };

  lesson.onclick = e => {
    const el = e.target.closest('.w, .say, .shapes button, .cover-strip');
    if (!el) return;
    e.preventDefault();
    if (el.matches('.cover-strip')) return cover(el);
    tap(el.matches('.shapes button') ? shapesOf(lesson).find(s => s.el === el) : read(el));
  };
  $('#board').onclick = () => tap(current);
  // Each word once, then a pause as long as it takes to say it back.
  all.onclick = async () => {
    if (playing) { turn++; hush(); playButton(false); return; }
    playButton(true);
    const at = words.findIndex(w => w.el === current.el);
    for (const it of words.slice(at < words.length - 1 ? Math.max(at, 0) : 0)) {
      if (!it.src) continue;
      show(it);
      it.el.scrollIntoView({ block: 'nearest', behavior: calm.matches ? 'auto' : 'smooth' });
      const said = hear(it), mine = turn;
      if (!await said) { if (mine === turn) playButton(false); return; }
      $('.who').textContent = 'Now you say it';
      await wait(audio.duration * (slow ? 1500 : 1100) + 500);
      if (mine !== turn) return;
    }
    playButton(false);
    caption('That was all of it.', 'Tap a word to hear it again');
  };

  all.hidden = false;
  unfold($('.letter', lesson));
  words.forEach((w, i) => w.el.classList.toggle('heard', r.heard.includes(i)));
  playButton(false); count();
  board.write(current.text);
  caption(current.about ? 'Tap the letter.' : letters.length ? 'Tap a letter or a word.' : kids ? 'Tap a number.' : 'Tap a word to hear it.', current.about);
}

/* trace */

function trace() {
  const r = record(lesson.dataset.id), shapes = shapesOf(lesson), list = [...shapes, ...(kids && !lettersOf(lesson).length ? [] : wordsOf(lesson))];
  const goal = shapes.length || Math.min(5, list.length);
  panel.innerHTML = `<ul class="chips" dir="rtl">${list.map((it, i) => `<li><button type="button" data-i="${i}"><span class="ar" lang="ar">${it.text}</span><span class="vh">${it.say} ${it.where || it.means}</span></button></li>`).join('')}</ul>
    <div class="row"><button class="quiet" type="button" data-do="show">Show me</button><button class="loud" type="button" data-do="next">Next</button></div>`;
  const chips = $$('.chips button', panel), strip = $('.chips', panel);
  let i = 0;
  const count = () => meter(Math.min(r.traced.length, goal), goal);
  const open = n => {
    i = n; turn++; hush();
    const it = list[i], chip = chips[i];
    chips.forEach((c, k) => { c.classList.toggle('now', k === i); c.classList.toggle('done', r.traced.includes(k)); });
    const box = strip.getBoundingClientRect(), me = chip.getBoundingClientRect();
    strip.scrollBy({ left: me.left + me.width / 2 - box.left - box.width / 2, behavior: calm.matches ? 'auto' : 'smooth' });
    caption(label(it), it.tip || `Follow the dots with ${HAND}`);
    count();
    board.trace(it.text, () => {
      if (!r.traced.includes(i)) { r.traced.push(i); keep(); }
      chip.classList.add('done');
      count(); captionOf(it); hear(it, false);
      if (r.traced.length >= goal) finished('trace');
    });
  };
  panel.onclick = async e => {
    const b = e.target.closest('button');
    if (b?.dataset.i) open(+b.dataset.i);
    if (b?.dataset.do === 'next') open((i + 1) % list.length);
    if (b?.dataset.do === 'show') {
      const time = board.write(list[i].text, { pace: 1.7 });
      hear(list[i], false);
      const mine = turn;
      await wait(time + 1000);
      if (mine === turn) open(i); // your turn again
    }
  };
  open(Math.max(0, list.findIndex((_, k) => !r.traced.includes(k))));
}

/* find */

const bare = t => t.replace(/[\u064b-\u0652\u0670\u200d]/g, '');
const SAME = ['بتثنيئى', 'جحخ', 'دذ', 'رز', 'سش', 'صض', 'طظ', 'عغ', 'فق', 'هة', 'اأإآ', 'وؤ', 'كل', 'م', 'ء']; // letters that share a shape
const bones = t => [...bare(t)].map(c => SAME.findIndex(s => s.includes(c)));
function apart(a, b) { // how many letters to change to get from one to the other
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    row = next;
  }
  return row[b.length];
}
/** the ones that look most like it, never two that sound or mean the same */
function lookalikes(it, pool, n) {
  const taken = new Set([it.text, it.say, it.means]), near = [];
  const far = o => 2 * apart(bones(it.text), bones(o.text)) + apart(bare(it.text), bare(o.text)) + apart(it.text, o.text) / 2;
  for (const [, o] of pool.map(o => [far(o) + Math.random() * 1.5, o]).sort((a, b) => a[0] - b[0])) {
    const same = [o.text, o.say, o.means].filter(Boolean);
    if (!o.src || same.some(x => taken.has(x))) continue;
    same.forEach(x => taken.add(x));
    if (near.push(o) === n) break;
  }
  return near;
}
function questions() {
  const at = lessons.indexOf(lesson), sofar = lessons.slice(0, at + 1), before = sofar.slice(-4, -1);
  const words = shuffle(wordsOf(lesson).filter(w => w.src)), letters = lettersOf(lesson).filter(l => l.src);
  const ask = (it, pool, n, kind) => ({ it, kind, options: shuffle([it, ...lookalikes(it, pool, n)]) });
  if (kids && !letters.length) return words.slice(0, 6).map(it => ask(it, words, 2, 'number'));
  if (kids) { // a letter, a picture, and again, with one letter from a page before
    const every = lessons.flatMap(lettersOf), others = shuffle(lessons.filter(l => l !== lesson).flatMap(wordsOf).filter(w => w.pic));
    const older = shuffle(before.flatMap(lettersOf))[0] || letters[0], extra = words[2] || shuffle(before.flatMap(wordsOf))[0] || words[0];
    const show = (it, k) => ({ it, kind: 'picture', options: shuffle([it, ...others.filter(o => o.pic !== it.pic).slice(2 * k, 2 * k + 2)]) });
    return [ask(letters[0], every, 2, 'letter'), show(words[0], 0), ask(older, every, 2, 'letter'), show(words[1], 1), ask(letters[0], every, 2, 'letter'), show(extra, 2)];
  }
  const some = shuffle(letters).slice(0, 3).map(it => ask(it, sofar.flatMap(lettersOf), 3, 'letter')).filter(q => q.options.length > 2);
  const pool = words.length > 6 ? words : sofar.flatMap(wordsOf);
  return [...some, ...words.slice(0, 8 - some.length).map(it => ask(it, pool, 3, book === 'puzzles' ? 'meaning' : 'word'))];
}
const ASK = { word: 'Which word do you hear?', letter: 'Which letter do you hear?', number: 'Which number do you hear?', picture: 'Which picture do you hear?', meaning: 'What does it mean?' };

function find() {
  const list = questions(), missed = [], ear = $('.ear');
  let n = 0;
  const next = () => {
    const q = list[n];
    if (!q) {
      const right = list.length - missed.length;
      ear.hidden = true; finished('find');
      return ending(missed, list.length, missed.length ? `${right} of ${list.length} at the first try` : `All ${list.length} at the first try`);
    }
    board.blank(); ear.hidden = false; ear.classList.remove('gone');
    caption(ASK[q.kind], 'Tap the dot to hear it again');
    meter(n, list.length);
    panel.innerHTML = `<div class="options ${q.kind}">${q.options.map((o, i) => `<button type="button" data-i="${i}">${
      q.kind === 'meaning' ? o.means : q.kind === 'picture' ? `${picture(o.pic)}<span class="vh">${o.means}</span>` : arabic(o.text)}<small></small></button>`).join('')}</div>
      <div class="row"><button class="loud" type="button" data-do="next" disabled>${n + 1 < list.length ? 'Next' : 'See how it went'}</button></div>`;
    ear.onclick = () => hear(q.it, false);
    panel.onclick = e => {
      const b = e.target.closest('button'), o = q.options[b?.dataset.i];
      if (!b) return;
      if (b.dataset.do) { n++; next(); return; }
      if (b.matches('.right, .wrong, .solved *')) { hear(o, false); return; }
      if (o === q.it) {
        b.classList.add('right'); b.insertAdjacentHTML('beforeend', icon('yes'));
        b.parentElement.classList.add('solved'); ear.classList.add('gone');
        navigator.vibrate?.(15); meter(n + 1, list.length); hear(o);
        const go = $('[data-do]', panel); go.disabled = false; go.focus({ preventScroll: true });
        return;
      }
      if (!missed.includes(q.it)) missed.push(q.it);
      b.classList.add('wrong'); b.insertAdjacentHTML('beforeend', icon('no'));
      $('small', b).innerHTML = q.kind === 'meaning' ? arabic(o.text) : label(o); // say what it is, so that the ear can compare the two
      $('.who').textContent = 'Not that one. Listen again.';
      hear(o, false).then(ok => ok && hear(q.it, false));
    };
    hear(q.it, false);
  };
  next();
}

/* dictation */

function dictation() {
  const queue = shuffle(wordsOf(lesson).filter(w => w.src)).slice(0, 5), total = queue.length, missed = [], rub = $('.rub');
  let n = 0;
  stayAwake(true);
  rub.onclick = () => { board.rub(); rub.hidden = true; };
  const next = () => {
    const it = queue[n];
    if (!it) {
      stayAwake(false); finished('dictation');
      return ending(missed, total, missed.length ? `${total - missed.length} of ${total} matched right away` : `All ${total} matched right away`);
    }
    rub.hidden = true;
    board.blank(() => { rub.hidden = false; });
    caption(n < total ? `Word ${n + 1} of ${total}` : 'Once more', `Write what you hear, in your book or on these lines with ${HAND}`);
    meter(Math.min(n, total), total);
    panel.innerHTML = `<div class="row"><button class="quiet" type="button" data-do="again">${icon('ear')}Hear it again</button><button class="loud" type="button" data-do="show">Show me</button></div>`;
    panel.onclick = e => {
      const what = e.target.closest('button')?.dataset.do;
      if (what === 'again') hear(it, false);
      if (what === 'show') {
        rub.hidden = true; captionOf(it); board.compare(it.text, 1.7); hear(it, false);
        panel.innerHTML = '<div class="row"><p>Does yours match?</p><button class="quiet" type="button" data-do="no">Not yet</button><button class="loud" type="button" data-do="yes">Yes</button></div>';
      }
      if (what === 'no' && n < total) { missed.push(it); queue.push(it); } // it comes back once, at the end
      if (what === 'yes' || what === 'no') { n++; next(); }
    };
    hear(it, false);
  };
  next();
}

/** how it went: the words to hear again, or a word of praise from the pen */
const WELL_DONE = { text: 'مُمْتَاز', say: kids ? 'mum-TAAZ' : 'mumtāz', means: 'excellent', src: base + 'clips/mumtaz.mp3', by: '' };
function ending(missed, total, line) {
  const names = Object.keys(MODES), after = names[names.indexOf(mode) + 1], next = lessons[lessons.indexOf(lesson) + 1];
  meter(total, total, true);
  panel.innerHTML = `<h3>${line}</h3>${missed.length ? `<p>Tap ${missed.length > 1 ? 'these' : 'this one'} and listen once more.</p><ul class="again">${missed.map((m, i) => `<li><button type="button" data-i="${i}">${m.pic ? picture(m.pic) : ''}<span>${label(m)}</span>${arabic(m.text)}</button></li>`).join('')}</ul>` : ''}
    <div class="row"><button class="quiet" type="button" data-do="again">Play again</button>${after ? `<a class="loud" href="#${lesson.dataset.id}-${after}">${MODES[after]}</a>` : next ? `<a class="loud" href="#${next.dataset.id}">${next.dataset.short}</a>` : ''}</div>`;
  panel.onclick = e => {
    const b = e.target.closest('button');
    if (b?.dataset.i) hear(missed[b.dataset.i]);
    if (b?.dataset.do) PLAY[mode]();
  };
  hear(missed[0] || WELL_DONE);
}

/* ---------- moving around ---------- */

const PLAY = { listen, trace, find, dictation };
function reset() {
  turn++; hush(); stayAwake(false); board.clear();
  $('#board').onclick = panel.onclick = null; panel.innerHTML = '';
  for (const q of ['.ear', '.rub', '.all']) $(q).hidden = true;
}
function openLesson(sec, m) {
  const id = sec.dataset.id, r = record(id), fresh = lesson !== sec;
  reset();
  lesson = sec; mode = m;
  html.classList.replace('in-book', 'in-lesson');
  html.dataset.mode = m;
  lessons.forEach(l => { l.hidden = l !== sec || m !== 'listen'; });
  panel.hidden = m === 'listen';
  $('.caption').setAttribute('aria-live', m === 'listen' ? 'off' : 'polite');
  $('.back span').textContent = sec.dataset.short;
  $('h1', stage).textContent = `${sec.dataset.short}, ${MODES[m]}`;
  $$('a', nav).forEach(a => {
    const k = a.dataset.mode;
    a.href = `#${id}${k === 'listen' ? '' : '-' + k}`;
    a.classList.toggle('done', r.done.includes(k)); a.classList.remove('new');
    k === m ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current');
  });
  document.title = `${$('h1', stage).textContent} | Dot by Dot Arabic`;
  kept.last = id; keep();
  scrollTo(0, 0);
  PLAY[m]();
  if (fresh) fetchAhead([...lettersOf(sec), ...wordsOf(sec)].map(w => w.src));
}
const bookTitle = document.title;
function openBook(stay) {
  const from = lesson?.dataset.id;
  reset();
  lesson = null; document.title = bookTitle;
  html.classList.replace('in-lesson', 'in-book');
  lessons.forEach(l => { l.hidden = true; });
  $$('.toc a').forEach(a => {
    const id = a.hash.slice(1), done = kept[id]?.done || [];
    $('.done', a).innerHTML = kids || done.length ? Object.keys(MODES).map(m => kids ? icon('star', done.includes(m) ? 'on' : '') : `<b class="${done.includes(m) ? 'on' : ''}"></b>`).join('') : '';
    a.classList.toggle('last', id === kept.last);
    if (id === from) { a.scrollIntoView({ block: 'center' }); a.focus({ preventScroll: true }); } // back to where you left the list
  });
  if (!from && !stay) scrollTo(0, 0);
}
function route() {
  const [id, m] = location.hash.slice(1).split('-'), sec = lessons.find(l => l.dataset.id === id);
  sec ? openLesson(sec, MODES[m] ? m : 'listen') : openBook();
}

if (lessons.length) {
  document.body.prepend(stage); $('main').prepend(panel); document.body.append(nav);
  board.mount($('#board'));
  $('.slow').onclick = e => {
    slow = !slow;
    e.currentTarget.setAttribute('aria-pressed', slow);
    audio.playbackRate = slow ? 0.7 : 1;
  };
  // The letter on the cover speaks too.
  const art = $('.cover .art'), sample = art.dataset.clip;
  art.onclick = () => {
    voice(base + 'clips/' + sample);
    const again = art.cloneNode(true); again.onclick = art.onclick; $('.cover .art').replaceWith(again);
  };
  // The page asked for the pen's lines before this script came. Ask again only if that failed.
  const fetchPen = () => (window.penData || fetch(base + 'pen.json')).then(r => r.json()).then(d => { pens = d; board.again(); })
    .catch(() => { window.penData = null; setTimeout(fetchPen, 4000); });
  fetchPen();
  addEventListener('hashchange', () => {
    if (!document.startViewTransition || calm.matches) return route();
    document.startViewTransition(route).ready.catch(() => {}); // skipped when the next tap comes first
  });
  $('.forget').onclick = e => { // the second tap does it
    if (e.currentTarget.classList.toggle('sure')) { e.currentTarget.textContent = 'Tap again to forget it all'; return; }
    kept = {}; keep(); openBook(true);
    e.currentTarget.textContent = 'Forgotten. You can start over.';
  };
  route();
  html.dataset.ready = '';
}
