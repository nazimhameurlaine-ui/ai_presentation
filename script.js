    'use strict';
    const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
    const COL = ['#22e6ff', '#9b6bff', '#ff4fb8', '#4dffb0', '#ffd166'];
    const NS = 'http://www.w3.org/2000/svg';
    function el(tag, attrs = {}, parent) {const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e}
    function div(cls, parent, text) {const d = document.createElement('div'); if (cls) d.className = cls; if (text !== undefined) d.textContent = text; if (parent) parent.appendChild(d); return d}
    let scale = 1;

    /* A Scope owns every timer and animation frame of the visible slide, so leaving a slide stops all work. */
    class Scope {
      constructor() {this.dead = false; this.timers = new Set(); this.frames = new Set()}
      later(ms, fn) {if (this.dead) return; const id = setTimeout(() => {this.timers.delete(id); if (!this.dead) fn()}, ms); this.timers.add(id)}
      loop(fn) { /* fn(elapsedSeconds, deltaSeconds); return false to stop */
        if (this.dead) return; let start, last, id;
        const step = now => {
          this.frames.delete(id); if (this.dead) return; if (start === undefined) {start = now; last = now}
          const dt = Math.min((now - last) / 1000, .05); last = now;
          if (fn((now - start) / 1000, dt) !== false && !this.dead) {id = requestAnimationFrame(step); this.frames.add(id)}
        };
        id = requestAnimationFrame(step); this.frames.add(id)
      }
      kill() {this.dead = true; this.timers.forEach(clearTimeout); this.frames.forEach(cancelAnimationFrame); this.timers.clear(); this.frames.clear()}
    }
    /* Canvas with a sharp backing store; resolution is capped to save memory. */
    function canvas(id, w, h) {
      const c = $(id), r = Math.min(1.6, Math.max(1, scale * (window.devicePixelRatio || 1)));
      c.width = Math.round(w * r); c.height = Math.round(h * r); c.style.width = w + 'px'; c.style.height = h + 'px';
      const x = c.getContext('2d'); x.setTransform(r, 0, 0, r, 0, 0); return x
    }

    const SLIDES = [];

    /* ---------- 1. Title ---------- */
    SLIDES.push({
      title: 'Title',
      notes: 'Welcome. Today we open the box. Each dot is like a tiny number. Together they can form something meaningful. Press the right arrow to start.',
      run(S) {
        const g = canvas('#titleCv', 1280, 720), text = $('#titleText'); text.style.opacity = 0;
        const off = document.createElement('canvas'); off.width = 1280; off.height = 720; const o = off.getContext('2d', {willReadFrequently: true});
        o.font = '800 92px system-ui,"Segoe UI",Ubuntu,Arial,sans-serif'; o.textAlign = 'center'; o.fillStyle = '#fff'; o.fillText('Inside the Mind of AI', 640, 335);
        const data = o.getImageData(0, 220, 1280, 160).data; let pts = [];
        for (let y = 0; y < 160; y += 5)for (let x = 0; x < 1280; x += 5)if (data[(y * 1280 + x) * 4 + 3] > 128) pts.push([x, y + 220]);
        const keep = Math.max(1, Math.ceil(pts.length / 800)); pts = pts.filter((_, i) => i % keep === 0);
        const P = pts.map((p, i) => ({sx: Math.random() * 1280, sy: Math.random() * 720, tx: p[0], ty: p[1], x: 0, y: 0, c: COL[i % 3]}));
        const N = Array.from({length: 80}, () => ({x: Math.random() * 1280, y: Math.random() * 720, vx: (Math.random() - .5) * 34, vy: (Math.random() - .5) * 34}));
        let shown = false;
        S.loop((t, dt) => {
          g.clearRect(0, 0, 1280, 720);
          const k = Math.min(t / 2.4, 1), e = 1 - Math.pow(1 - k, 3);
          if (t > 2.2 && !shown) {shown = true; text.style.opacity = 1}
          const fade = Math.max(0, 1 - Math.max(0, t - 3) / 1.5);
          if (fade > 0) {
            g.globalAlpha = fade; for (const p of P) {
              const burst = Math.max(0, t - 3) * .35;
              p.x = p.sx + (p.tx - p.sx) * e + (p.sx - 640) * burst * .4; p.y = p.sy + (p.ty - p.sy) * e + (p.sy - 360) * burst * .4; g.fillStyle = p.c; g.fillRect(p.x - 1.6, p.y - 1.6, 3.2, 3.2)
            }
          }
          const a = Math.min(1, Math.max(0, t - 2.8) / 1.5);
          if (a > 0) {
            for (const n of N) {n.x += n.vx * dt; n.y += n.vy * dt; if (n.x < 0 || n.x > 1280) n.vx *= -1; if (n.y < 0 || n.y > 720) n.vy *= -1}
            g.lineWidth = 1; g.strokeStyle = '#7d6bff';
            for (let i = 0; i < N.length; i++)for (let j = i + 1; j < N.length; j++) {
              const dx = N[i].x - N[j].x, dy = N[i].y - N[j].y, d = dx * dx + dy * dy;
              if (d < 22500) {g.globalAlpha = a * (1 - d / 22500) * .55; g.beginPath(); g.moveTo(N[i].x, N[i].y); g.lineTo(N[j].x, N[j].y); g.stroke()}
            }
            g.globalAlpha = a * .85; g.fillStyle = '#22e6ff'; for (const n of N) {g.beginPath(); g.arc(n.x, n.y, 3, 0, 7); g.fill()}
          }
          g.globalAlpha = 1;
        });
      }
    });

    /* ---------- 2. Roadmap ---------- */
    SLIDES.push({
      title: 'Roadmap',
      notes: 'This is our map. Text is cut into tokens. Tokens become vectors. Attention shares context between them. A network processes them. At the end we get an output: a guess for the next token.',
      init() {
        const s = $('#roadSvg'), pts = [[110, 380], [320, 160], [530, 370], [750, 150], [960, 360], [1170, 170]];
        const names = ['Text', 'Tokens', 'Embeddings', 'Attention', 'Network', 'Output'], sub = ['your words', 'small pieces', 'vectors', 'context', 'layers', 'next token'], target = [2, 2, 4, 5, 6, 11];
        let d = 'M' + pts[0]; for (let i = 1; i < 6; i++) {const a = pts[i - 1], b = pts[i], m = (a[0] + b[0]) / 2; d += ` C${m},${a[1]} ${m},${b[1]} ${b}`}
        el('path', {d, fill: 'none', stroke: '#2a2f66', 'stroke-width': 14, 'stroke-linecap': 'round'}, s);
        this.path = el('path', {d, fill: 'none', stroke: '#22e6ff', 'stroke-width': 6, 'stroke-linecap': 'round', style: 'filter:drop-shadow(0 0 8px #9b6bff)'}, s);
        this.nodes = pts.map((p, i) => {
          const g = el('g', {class: 'node'}, s); el('circle', {cx: p[0], cy: p[1], r: 48, stroke: COL[i % 5]}, g);
          el('text', {x: p[0], y: p[1] + 10, 'text-anchor': 'middle', 'font-size': 30}, g).textContent = i + 1;
          el('text', {x: p[0], y: p[1] + 86, 'text-anchor': 'middle', 'font-size': 28, 'font-weight': 700}, g).textContent = names[i];
          el('text', {x: p[0], y: p[1] + 112, 'text-anchor': 'middle', 'font-size': 18, opacity: .7}, g).textContent = sub[i];
          g.addEventListener('click', () => go(target[i])); return g
        });
        this.dot = el('circle', {r: 12, fill: '#fff', style: 'filter:drop-shadow(0 0 12px #ff4fb8)'}, s);
      },
      run(S) {
        const L = this.path.getTotalLength(); this.path.style.strokeDasharray = L; this.path.style.strokeDashoffset = L;
        this.nodes.forEach(n => n.classList.remove('lit'));
        S.loop(t => {
          const k = Math.min(t / 5, 1); this.path.style.strokeDashoffset = L * (1 - k);
          const q = this.path.getPointAtLength(L * (t < 5 ? k : ((t - 5) / 5) % 1)); this.dot.setAttribute('cx', q.x); this.dot.setAttribute('cy', q.y);
          const head = this.path.getPointAtLength(L * k).x; this.nodes.forEach((n, i) => {if (head >= 110 + i * 212 - 8 || k === 1) n.classList.add('lit')})
        });
      }
    });

    /* ---------- 3. Tokenization ---------- */
    /* Teaching tokenizer: words, numbers, symbols and spaces; long words are cut into subwords.
       A single space is glued to the following token. Joining all tokens gives back the input exactly. */
    const PREFIX = ['inter', 'extra', 'trans', 'under', 'over', 'anti', 'un', 're', 'dis', 'pre', 'ال'];
    const SUFFIX = ['ization', 'ational', 'ation', 'ically', 'ingly', 'ably', 'ibly', 'ness', 'ment', 'able', 'tion', 'ally', 'ing', 'ful', 'ous', 'ive', 'ily', 'ly', 'ed', 'er', 'ات', 'ون', 'ين', 'ية'];
    const clusters = w => w.match(/\P{M}\p{M}*|\p{M}+/gu) || [];
    function splitWord(w) {
      if (clusters(w).length <= 6) return [w];
      const head = [], tail = []; let core = w;
      const p = PREFIX.find(x => core.toLowerCase().startsWith(x) && clusters(core).length - x.length >= 3);
      if (p) {head.push(core.slice(0, p.length)); core = core.slice(p.length)}
      for (let n = 0; n < 2; n++) {
        const s = SUFFIX.find(x => core.toLowerCase().endsWith(x) && clusters(core).length - x.length >= 3);
        if (!s || clusters(core).length <= 6) break; tail.unshift(core.slice(-s.length)); core = core.slice(0, -s.length)
      }
      const c = clusters(core), mid = [], parts = Math.ceil(c.length / 6);
      for (let i = 0; i < parts; i++)mid.push(c.slice(Math.round(i * c.length / parts), Math.round((i + 1) * c.length / parts)).join(''));
      return [...head, ...mid, ...tail];
    }
    function tokenize(text) {
      const raw = text.match(/\s+|[\p{L}\p{M}]+|\p{N}+|[^\s\p{L}\p{M}\p{N}]/gu) || [], out = []; let space = '';
      for (const r of raw) {
        if (/^\s+$/.test(r)) {if (r.endsWith(' ')) {if (r.length > 1) out.push(r.slice(0, -1)); space = ' '} else out.push(r); continue}
        const parts = /^[\p{L}\p{M}]+$/u.test(r) ? splitWord(r) : (/^\p{N}+$/u.test(r) ? r.match(/.{1,3}/gu) : [r]);
        parts.forEach((p, i) => out.push((i === 0 ? space : '') + p)); space = '';
      }
      if (space) out.push(space);
      return out;
    }
    const tokenId = s => {let h = 2166136261; for (const ch of s) {h ^= ch.codePointAt(0); h = Math.imul(h, 16777619)} return (h >>> 0) % 50000};
    const visible = s => s.replace(/ /g, '·').replace(/\n/g, '↵').replace(/\t/g, '⇥').replace(/\r/g, '');
    const isRTL = s => /^[^\p{L}]*[֐-ࣿיִ-﷿ﹰ-﻿]/u.test(s);

    SLIDES.push({
      title: 'Tokenization',
      notes: 'Type any sentence and click Tokenize. A model does not see letters like we do. It sees pieces, and every piece has an ID number. Long or rare words become several pieces. Try Arabic and punctuation. Real tokenizers learn their pieces from huge amounts of text.',
      how: ['Read the text as a string of characters.', 'Split it into words, numbers, punctuation and spaces.', 'A space usually sticks to the next word (shown as “·”).', 'Long words are cut into smaller subword pieces.', 'Each piece is looked up in a vocabulary to get an ID. Here the ID is a made-up hash; real models use a learned table (often built with BPE).', 'Real splits differ between models. Arabic often needs more tokens than English in some tokenizers.'],
      init() {
        $('#tkGo').onclick = () => this.start();
        $('#tkReset').onclick = () => {this.clear(); $('#tkText').value = ''; this.idle(); $('#tkText').focus()};
        $('#tkSpeed').oninput = e => $('#tkSpeedV').textContent = e.target.value + '×';
        $('#tkText').onkeydown = e => {if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {e.preventDefault(); this.start()} };
        $$('[data-ex]').forEach(b => b.onclick = () => {$('#tkText').value = b.dataset.ex; this.start()});
      },
      clear() {if (this.sub) this.sub.kill(); this.sub = null; $('#tkArea').textContent = ''; $('#tkMsg').textContent = ''; $('#tkText').classList.remove('bad')},
      idle() {
        ['token', '·the', 'ization', '?', 'رمز', '·AI', '!', 'ing'].forEach((w, i) => {
          const d = div('float', $('#tkArea'), w);
          d.style.left = (100 + (i % 4) * 300 + (i > 3 ? 90 : 0)) + 'px'; d.style.top = (330 + (i > 3 ? 200 : 0) + (i % 2) * 50) + 'px'; d.style.animationDelay = -i * .7 + 's'
        })
      },
      run(S, replay) {this.clear(); if (replay && $('#tkText').value.trim()) this.start(); else this.idle()},
      stop() {this.clear()},
      start() {
        this.clear();
        const box = $('#tkText'), text = box.value, msg = $('#tkMsg'), area = $('#tkArea');
        if (!text.trim()) {void box.offsetWidth; box.classList.add('bad'); msg.textContent = text ? 'Only spaces here. Type some words first.' : 'The box is empty. Type a sentence first.'; this.idle(); return }
        const S = this.sub = new Scope();
        let toks = tokenize(text); const total = toks.length; if (total > 36) toks = toks.slice(0, 36);
        msg.textContent = total > 36 ? `Showing the first 36 of ${total} tokens.` : '';
        const rtl = isRTL(text), dur = ms => ms / +$('#tkSpeed').value;
        const sent = div('', area); sent.id = 'tkSentence'; sent.dir = rtl ? 'rtl' : 'ltr';
        const spans = toks.map(t => {const s = document.createElement('span'); s.textContent = t; sent.appendChild(s); return s});
        S.later(dur(300), () => sent.classList.add('shake'));
        S.later(dur(1300), () => {
          sent.classList.remove('shake');
          const base = area.getBoundingClientRect();
          const starts = spans.map(s => {const r = s.getClientRects()[0] || s.getBoundingClientRect(); return [(r.left - base.left) / scale, (r.top - base.top) / scale]});
          const chips = toks.map((t, i) => {
            const d = div('tok', area); d.dir = 'auto'; d.style.setProperty('--col', COL[i % 5]); d.textContent = visible(t);
            const sm = document.createElement('small'); sm.textContent = 'ID ' + tokenId(t); d.appendChild(sm);
            d.style.transform = `translate(${starts[i][0]}px,${starts[i][1]}px)`; return d
          });
          sent.remove(); void area.offsetWidth;
          const move = (d, x, y, ms, rot = 0) => {d.style.transition = `transform ${ms}ms cubic-bezier(.3,.7,.2,1),background ${ms / 2}ms,box-shadow ${ms / 2}ms,font-size ${ms / 2}ms`; d.style.transform = `translate(${x}px,${y}px) rotate(${rot}deg)`};
          /* scatter: shuffled grid cells keep pieces spread over the whole page */
          const cells = []; for (let r = 0; r < 6; r++)for (let c = 0; c < 7; c++)cells.push([40 + c * 172, 265 + r * 66]);
          for (let i = cells.length - 1; i > 0; i--) {const j = Math.floor(Math.random() * (i + 1));[cells[i], cells[j]] = [cells[j], cells[i]]}
          const fly = dur(900);
          chips.forEach((d, i) => move(d, cells[i][0] + Math.random() * 30, cells[i][1] + Math.random() * 10, fly, Math.random() * 50 - 25));
          S.later(fly + dur(100), () => chips.forEach((d, i) => S.later(dur(i * 35), () => d.classList.add('chip'))));
          S.later(fly + dur(900) + dur(chips.length * 35), () => {
            /* measure final chip sizes with transitions off, then arrange rows in reading order */
            const sizes = chips.map(d => {d.style.transition = 'none'; return [d.offsetWidth, d.offsetHeight]});
            const rows = [[]]; let w = 0;
            sizes.forEach((s, i) => {if (w + s[0] > 1170 && rows[rows.length - 1].length) {rows.push([]); w = 0} rows[rows.length - 1].push(i); w += s[0] + 10});
            void area.offsetWidth;
            const rowH = Math.min(76, 340 / rows.length), top = rows.length < 3 ? 390 : 290;
            rows.forEach((row, r) => {
              const width = row.reduce((a, i) => a + sizes[i][0] + 10, -10); let x = (1280 - width) / 2;
              (rtl ? [...row].reverse() : row).forEach(i => {move(chips[i], x, top + r * rowH, dur(1000)); x += sizes[i][0] + 10})
            });
            S.later(dur(1050), () => {msg.textContent = `${total} tokens from ${[...text].length} characters.` + (total > 36 ? ' Showing the first 36.' : '') + (rtl ? ' Read right to left.' : '')});
          });
        });
      }
    });

    /* ---------- 4. BPE ---------- */
    const CORPUS = [['low', 5], ['lower', 2], ['newest', 6], ['widest', 3]];
    function pairCounts(words) {const m = new Map(); for (const w of words) for (let i = 0; i < w.s.length - 1; i++) {const k = w.s[i] + ' ' + w.s[i + 1]; m.set(k, (m.get(k) || 0) + w.n)} return m}
    function bestPair(m) {let best = null, n = 0; for (const [k, v] of m) if (v > n) {best = k; n = v} return best ? {a: best.split(' ')[0], b: best.split(' ')[1], n} : null}
    function mergeWord(s, a, b) {const out = [], fresh = []; for (let i = 0; i < s.length; i++) {if (s[i] === a && s[i + 1] === b) {fresh.push(out.length); out.push(a + b); i++} else out.push(s[i])} return {out, fresh}}
    SLIDES.push({
      title: 'BPE',
      notes: 'BPE starts with single characters. We count every pair of neighbours, using how often each word appears. The most common pair becomes one new symbol. Then we count again. If two pairs have the same count, this demo takes the first one it found.',
      how: ['Split every word into characters and add an end-of-word mark “_”.', 'Count all neighbouring pairs, weighted by word frequency.', 'Merge the most frequent pair everywhere. Ties: the first pair found wins.', 'Add the new symbol to the vocabulary.', 'Repeat until the vocabulary reaches the wanted size. Real systems do thousands of merges.'],
      init() {$('#bpeNext').onclick = () => this.step()},
      run(S, replay) {
        this.S = S; this.busy = false; this.n = 0; this.vocab = [];
        this.words = CORPUS.map(([w, n]) => ({s: [...w, '_'], n, fresh: []}));
        this.render(); $('#bpeMsg').textContent = 'Glowing = most frequent pair. Click Next Step.';
        if (replay) {const auto = () => {if (this.n < 8) {this.step(); S.later(2100, auto)} }; S.later(700, auto)}
      },
      render() {
        const box = $('#bpeWords'); box.textContent = ''; const m = pairCounts(this.words), best = this.n < 8 ? bestPair(m) : null;
        for (const w of this.words) {
          const row = div('word', box); div('n', row, '×' + w.n);
          const els = w.s.map((s, i) => div('sym mono' + (w.fresh.includes(i) ? ' new' : ''), row, s));
          if (best) for (let i = 0; i < w.s.length - 1; i++)if (w.s[i] === best.a && w.s[i + 1] === best.b) {els[i].classList.add('glow'); els[i + 1].classList.add('glow'); els[i].dataset.m = 1; els[i + 1].dataset.m = -1; i++}
        }
        const rows = [...m].sort((a, b) => b[1] - a[1]).slice(0, 8), t = $('#bpeTable'); t.textContent = '';
        for (const [k, v] of rows) {
          const tr = t.insertRow(); if (best && k === best.a + ' ' + best.b) tr.className = 'best';
          tr.insertCell().textContent = k.replace(' ', '  +  '); tr.insertCell().textContent = v; tr.cells[0].className = 'mono'; tr.cells[0].style.whiteSpace = 'pre'
        }
        $('#bpeVocab').textContent = this.vocab.length ? 'New symbols: ' + this.vocab.join('   ') : '';
        $('#bpeNext').disabled = this.n >= 8;
      },
      step() {
        if (this.busy || this.n >= 8) return; const best = bestPair(pairCounts(this.words)); if (!best) return;
        this.busy = true; $('#bpeNext').disabled = true;
        $('#bpeMsg').textContent = `Merge “${best.a}” + “${best.b}” (count ${best.n})`;
        $$('#bpeWords .sym[data-m]').forEach(e => e.style.transform = `translateX(${(+e.dataset.m) * 9}px)`);
        this.S.later(800, () => {
          for (const w of this.words) {const r = mergeWord(w.s, best.a, best.b); w.s = r.out; w.fresh = r.fresh}
          this.vocab.push(best.a + best.b); this.n++; this.busy = false; this.render();
          if (this.n >= 8) $('#bpeMsg').textContent = 'Done: 8 merges. Press Replay to watch again.'
        });
      }
    });

    /* ---------- 5. Embeddings ---------- */
    const WORDS = [['cat', -190, 105], ['dog', -145, 140], ['lion', -235, 65], ['horse', -100, 180],
    ['apple', 185, 85], ['banana', 235, 45], ['mango', 140, 150], ['orange', 230, 115],
    ['car', -40, -195], ['bus', 45, -175], ['train', 120, -165], ['bike', -120, -170],
    ['king', -15, 195], ['queen', 50, 220], ['prince', -45, 225]];
    const cosine = (a, b) => (a[0] * b[0] + a[1] * b[1]) / (Math.hypot(...a) * Math.hypot(...b));
    SLIDES.push({
      title: 'Embeddings',
      notes: 'Each word is now a point. Words with a similar meaning are close. Click two words. Cosine similarity looks at the angle between the two arrows. Close to 1 means same direction. Near 0 means unrelated. Negative means opposite directions. Real embeddings have hundreds or thousands of numbers, not two.',
      how: ['Every token ID points to a row of numbers (its vector).', 'These numbers are learned during training.', 'Words used in similar contexts tend to get similar vectors.', 'Cosine similarity = dot product divided by the two lengths.', 'The 2D positions here are hand-made so you can see the idea.'],
      init() {
        const s = $('#embSvg'); el('line', {x1: 0, y1: 265, x2: 780, y2: 265, stroke: '#333a75'}, s); el('line', {x1: 390, y1: 0, x2: 390, y2: 530, stroke: '#333a75'}, s);
        this.lines = el('g', {}, s);
        this.pts = WORDS.map((w, i) => {
          const g = el('g', {class: 'pt'}, s), c = COL[[0, 2, 3, 4][Math.floor(i / 4)]];
          el('circle', {class: 'halo', r: 20, fill: c}, g); el('circle', {class: 'dot', r: 8, fill: c}, g);
          el('text', {x: 13, y: i % 2 ? -8 : 18, 'font-size': 20}, g).textContent = w[0];
          g.addEventListener('click', () => this.pick(i)); return g
        });
      },
      xy(i) {return [390 + WORDS[i][1] * 1.1, 265 - WORDS[i][2] * 1.05]},
      run(S) {
        this.S = S; this.sel = []; this.lines.textContent = ''; $('#embOut').textContent = '';
        this.pts.forEach((g, i) => {
          g.classList.remove('sel'); g.style.transition = 'none';
          g.style.transform = `translate(${i % 2 ? -60 : 840}px,${(i * 137) % 530}px)`
        });
        void $('#embSvg').getBoundingClientRect();
        this.pts.forEach((g, i) => S.later(100 + i * 90, () => {g.style.transition = ''; const p = this.xy(i); g.style.transform = `translate(${p[0]}px,${p[1]}px)`}));
        S.later(2800, () => {if (!this.sel.length) {this.pick(0); this.pick(1)} });
      },
      pick(i) {
        if (this.sel.length === 2) this.sel = [];
        if (this.sel[0] === i) return;
        this.sel.push(i); this.pts.forEach((g, k) => g.classList.toggle('sel', this.sel.includes(k)));
        this.lines.textContent = '';
        this.sel.forEach((k, n) => {const p = this.xy(k); el('line', {class: 'beam', x1: 390, y1: 265, x2: p[0], y2: p[1], stroke: n ? '#ff4fb8' : '#22e6ff', 'stroke-width': 4}, this.lines)});
        const out = $('#embOut'); out.textContent = '';
        const vec = k => [WORDS[k][1] / 100, WORDS[k][2] / 100];
        this.sel.forEach((k, n) => {const v = vec(k); div('mono', out, `${n ? 'b' : 'a'} = ${WORDS[k][0]} [${v[0].toFixed(2)}, ${v[1].toFixed(2)}]`)});
        if (this.sel.length === 2) {
          const c = Math.max(-1, Math.min(1, cosine(vec(this.sel[0]), vec(this.sel[1]))));
          const big = div('', out, c.toFixed(3)); big.style.cssText = 'font-size:64px;font-weight:800;color:var(--g)';
          div('', out, `cosine similarity (angle ${Math.round(Math.acos(c) * 180 / Math.PI)}°)`);
          div('', out, c > .8 ? 'Very similar direction' : c > .3 ? 'Somewhat similar' : c > -.3 ? 'Mostly unrelated' : 'Pointing away from each other')
        }
        else div('', out, 'Now pick a second word.');
      }
    });

    /* ---------- 6. Attention ---------- */
    const ATT = ['The', 'cat', 'sat', 'on', 'the', 'mat', 'because', 'it', 'was', 'tired'];
    /* made-up raw scores (query index -> boosted keys); softmax turns them into weights */
    const BOOST = [{1: 2.5}, {0: 1.2, 2: 1.8}, {1: 2.4, 5: 1.4}, {2: 1.5, 5: 2}, {5: 2.6}, {3: 1.6, 4: 1.3, 2: 1}, {2: 1.4, 7: 1.2, 9: 1.8}, {1: 3.3, 5: 1.4, 9: 1.5}, {7: 2, 9: 2}, {1: 2.2, 7: 2, 8: 1}];
    function softmax(a) {const m = Math.max(...a), e = a.map(x => Math.exp(x - m)), s = e.reduce((p, q) => p + q, 0); return e.map(x => x / s)}
    const attWeights = q => softmax(ATT.map((_, k) => BOOST[q][k] !== undefined ? BOOST[q][k] : (k === q ? 1 : 0)));
    SLIDES.push({
      title: 'Attention',
      notes: 'Look at the word "it". What does it mean here? The cat or the mat? The thickest beam goes to "cat". Click other words. The percentages for one word always add up to 100 percent. In a real model there are many attention heads, and we do not always get such clear meanings.',
      how: ['Each token makes three vectors: Query (what I look for), Key (what I offer), Value (what I pass on).', 'Score = dot product of one Query with every Key.', 'Divide by √d_k so the numbers do not grow too large.', 'Softmax turns the scores into weights that add up to 1.', 'The result is the weighted sum of the Values.', 'This picture shows every word looking at the whole sentence. GPT-style text generators only let a word look at itself and earlier words.'],
      init() {
        const s = $('#attSvg'); this.beams = el('g', {}, s);
        this.words = ATT.map((w, i) => {
          const g = el('g', {class: 'aw'}, s), x = 62 + i * 119.5;
          el('rect', {x: x - 54, y: 330, width: 108, height: 54, rx: 12}, g); el('text', {x, y: 366, 'text-anchor': 'middle', 'font-size': 24}, g).textContent = w;
          g.addEventListener('click', () => this.pick(i)); return g
        });
        this.pcts = ATT.map((_, i) => el('text', {x: 62 + i * 119.5, y: 415, 'text-anchor': 'middle', 'font-size': 20}, s));
      },
      pick(q) {
        this.words.forEach((g, i) => g.classList.toggle('sel', i === q)); this.beams.textContent = '';
        const w = attWeights(q), x = i => 62 + i * 119.5;
        w.forEach((v, k) => {
          const a = x(q), b = x(k), h = Math.max(20, 300 - Math.abs(a - b) * .36 - 60);
          const d = k === q ? `M${a - 18},328 C${a - 60},230 ${a + 60},230 ${a + 18},328` : `M${a},328 Q${(a + b) / 2},${h - 60} ${b},328`;
          el('path', {class: 'beam', d, stroke: COL[k % 3], 'stroke-width': (1 + v * 30).toFixed(1), opacity: (.25 + Math.min(.7, v * 2)).toFixed(2)}, this.beams);
          this.pcts[k].textContent = (v * 100).toFixed(0) + '%'; this.pcts[k].style.fill = v === Math.max(...w) ? '#4dffb0' : '#a6b0d6'
        });
      },
      run(S) {
        this.beams.textContent = ''; this.pcts.forEach(p => p.textContent = ''); this.words.forEach(g => g.classList.remove('sel'));
        S.later(500, () => this.pick(7))
      }
    });

    /* ---------- 7. Neural network ---------- */
    SLIDES.push({
      title: 'Neural network',
      notes: 'Blue signals go forward and make a prediction. We compare it with the target. Then pink signals go backward. They tell each weight how much it caused the error. Weights change a little. Watch the loss go down.',
      how: ['Forward pass: each neuron adds its weighted inputs plus a bias, then applies the sigmoid function.', 'Loss: half the sum of squared differences between output and target.', 'Backward pass (backpropagation): use the chain rule to find how each weight affects the loss.', 'Update: weight ← weight − learning rate × gradient.', 'Repeat many times.'],
      run(S) {
        const g = canvas('#nnCv', 860, 520), sizes = [3, 5, 5, 2], x = [.9, .2, .6], target = [1, 0], lr = .8;
        let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647 * 2 - 1;
        const W = sizes.slice(1).map((n, l) => Array.from({length: n}, () => Array.from({length: sizes[l]}, rnd)));
        const B = sizes.slice(1).map(n => Array.from({length: n}, rnd));
        const sig = z => 1 / (1 + Math.exp(-z));
        const forward = () => {const a = [x]; W.forEach((layer, l) => a.push(layer.map((w, j) => sig(w.reduce((s, v, i) => s + v * a[l][i], B[l][j]))))); return a};
        const train = a => {
          const L = W.length, d = []; d[L - 1] = a[L].map((o, j) => (o - target[j]) * o * (1 - o));
          for (let l = L - 2; l >= 0; l--)d[l] = a[l + 1].map((o, j) => W[l + 1].reduce((s, w, k) => s + w[j] * d[l + 1][k], 0) * o * (1 - o));
          W.forEach((layer, l) => layer.forEach((w, j) => {w.forEach((_, i) => w[i] -= lr * d[l][j] * a[l][i]); B[l][j] -= lr * d[l][j]}))
        };
        const pos = sizes.map((n, l) => Array.from({length: n}, (_, i) => [70 + l * 240, 270 + (i - (n - 1) / 2) * 95]));
        let acts = forward(), iter = 0, updated = false, cycle = 0;
        const info = () => {
          const a = acts[3], loss = .5 * a.reduce((s, o, j) => s + (o - target[j]) ** 2, 0);
          $('#nnOut').innerHTML = `Training step <b>${iter}</b><br>Output 1: <b>${a[0].toFixed(3)}</b> (target 1)<br>Output 2: <b>${a[1].toFixed(3)}</b> (target 0)<br>Loss: <b style="color:var(--y)">${loss.toFixed(4)}</b><br><span id="nnPhase"></span>`
        };
        info();
        S.loop(t => {
          const c = Math.floor(t / 4), p = (t % 4) / 4;
          if (c !== cycle) {cycle = c; updated = false; acts = forward(); info()}
          if (p > .94 && !updated) {updated = true; train(acts); iter++; acts = forward(); info()}
          const fw = p < .45, bw = p >= .5 && p < .94;
          const ph = $('#nnPhase'); if (ph) {ph.textContent = fw ? '→ Forward signal' : bw ? '← Error flows back' : updated ? 'Weights updated' : 'Compare with target'; ph.style.color = bw ? '#ff4fb8' : '#22e6ff'}
          g.clearRect(0, 0, 860, 520);
          for (let l = 0; l < 3; l++)for (let j = 0; j < sizes[l + 1]; j++)for (let i = 0; i < sizes[l]; i++) {
            const a = pos[l][i], b = pos[l + 1][j], w = W[l][j][i];
            g.strokeStyle = 'rgba(130,140,230,.35)'; g.lineWidth = .6 + Math.min(4, Math.abs(w) * 1.5); g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke();
            let k = -1; if (fw) k = p / .45 * 3 - l; else if (bw) k = 1 - ((p - .5) / .44 * 3 - (2 - l));
            if (k > 0 && k < 1) {g.fillStyle = fw ? '#22e6ff' : '#ff4fb8'; g.beginPath(); g.arc(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, 4, 0, 7); g.fill()}
          }
          pos.forEach((layer, l) => layer.forEach((n, i) => {
            g.beginPath(); g.arc(n[0], n[1], 25, 0, 7); g.fillStyle = '#12153a'; g.fill();
            g.fillStyle = `rgba(34,230,255,${acts[l][i] * .55})`; g.fill(); g.lineWidth = 3; g.strokeStyle = bw ? '#ff4fb8' : '#9b6bff'; g.stroke();
            g.fillStyle = '#fff'; g.font = '14px system-ui'; g.textAlign = 'center'; g.fillText(acts[l][i].toFixed(2), n[0], n[1] + 5)
          }));
          g.fillStyle = '#a6b0d6'; g.font = '18px system-ui';['Input', 'Hidden 1', 'Hidden 2', 'Output'].forEach((s, l) => g.fillText(s, 70 + l * 240, 18));
        });
      }
    });

    /* ---------- 8. Gradient descent ---------- */
    SLIDES.push({
      title: 'Gradient descent',
      notes: 'The curve is the error. The ball is our weight. The slope tells us which way is down. The learning rate is the step size. Too small: very slow. Good: fast and stable. Too big: we jump over the bottom, farther each time.',
      how: ['Loss L(w) = w², so the slope (gradient) is 2w.', 'Update: w ← w − η × 2w, which equals w × (1 − 2η).', 'If 0 < η < 0.5, w approaches 0 without crossing it.', 'If 0.5 < η < 1, w jumps from side to side but still converges (at η = 0.5 it arrives in one step).', 'At η = 1 it bounces forever. If η > 1, it diverges. These limits are for this curve only.'],
      init() {
        const set = v => {$('#gdLr').value = v; this.restart()};
        $$('[data-lr]').forEach(b => b.onclick = () => set(b.dataset.lr));
        $('#gdLr').oninput = () => this.restart();
      },
      run(S) {this.parent = S; this.restart()},
      stop() {if (this.sub) this.sub.kill()},
      restart() {
        if (this.sub) this.sub.kill(); const S = this.sub = new Scope();
        const lr = +$('#gdLr').value; $('#gdLrV').textContent = lr.toFixed(2);
        const g = canvas('#gdCv', 880, 450), X = w => 440 + w * 70, Y = l => 420 - l * 10.5;
        const path = [-5.5]; while (path.length <= 60) {const w = path[path.length - 1], n = w - lr * 2 * w; path.push(n); if (Math.abs(n) < .05 || Math.abs(n) > 6.3) break}
        const verdict = lr > 1 ? 'Diverging!' : Math.abs(lr - 1) < 1e-9 ? 'Bouncing forever' : lr < .1 ? 'Slow' : lr <= .5 ? 'Good' : 'Zig-zag, still converges';
        S.loop(t => {
          const last = path.length - 1, u = Math.min(t / .6, last), i = Math.min(Math.floor(u), last - 1), f = u - i;
          const w = path[i] + (path[i + 1] - path[i]) * f, done = u >= last;
          g.clearRect(0, 0, 880, 450);
          g.strokeStyle = '#333a75'; g.lineWidth = 1; g.beginPath(); g.moveTo(0, Y(0)); g.lineTo(880, Y(0)); g.moveTo(X(0), 0); g.lineTo(X(0), 450); g.stroke();
          g.strokeStyle = '#9b6bff'; g.lineWidth = 4; g.beginPath(); for (let v = -6.3; v <= 6.3; v += .1) {v === -6.3 ? g.moveTo(X(v), Y(v * v)) : g.lineTo(X(v), Y(v * v))} g.stroke();
          g.fillStyle = 'rgba(34,230,255,.55)'; for (let k = 0; k <= Math.floor(u); k++) {g.beginPath(); g.arc(X(path[k]), Y(path[k] ** 2), 5, 0, 7); g.fill()}
          const bx = X(w), by = Math.max(14, Y(w * w) - 13);
          g.fillStyle = lr > 1 ? '#ff4fb8' : '#4dffb0'; g.shadowColor = g.fillStyle; g.shadowBlur = 20; g.beginPath(); g.arc(bx, by, 13 + (done && lr <= 1 ? Math.sin(t * 5) * 2 : 0), 0, 7); g.fill(); g.shadowBlur = 0;
          g.fillStyle = '#a6b0d6'; g.font = '18px system-ui'; g.fillText('loss', X(0) + 8, 18); g.fillText('weight w', 790, 443);
          const shown = path[Math.floor(u)];
          $('#gdOut').innerHTML = `step: ${Math.floor(u)}<br>w: ${shown.toFixed(3)}<br>loss: ${(shown * shown).toFixed(3)}<br>slope: ${(2 * shown).toFixed(3)}<br><b style="color:var(--y)">${verdict}</b>`;
          if (done && t > last * .6 + 3) {if (this.parent && !this.parent.dead) this.restart(); return false}
        });
      }
    });

    /* ---------- 9. Convolution ---------- */
    const IMG = [[0, 0, 1, 1, 0, 0], [0, 0, 1, 1, 0, 0], [0, 0, 1, 1, 0, 0], [0, 0, 1, 1, 0, 0], [0, 0, 1, 1, 0, 0], [0, 0, 1, 1, 0, 0]];
    const KER = [[1, 0, -1], [1, 0, -1], [1, 0, -1]];
    const convAt = (r, c) => KER.reduce((s, row, i) => s + row.reduce((t, k, j) => t + k * IMG[r + i][c + j], 0), 0);
    SLIDES.push({
      title: 'Convolution',
      notes: 'This is how many vision models look at pictures. The small filter moves over the image. At each place we multiply and add. A big positive or negative number means an edge was found. With this filter, a change from dark to bright (left to right) gives a negative number, and bright to dark gives a positive one. In a real network, the filter values are learned.',
      how: ['Place the 3×3 filter on the top-left of the image.', 'Multiply each filter number with the pixel under it.', 'Add the nine results. That is one output cell.', 'Move one pixel (stride 1) and repeat.', '6×6 input with a 3×3 filter and no padding gives a 4×4 output.', 'Deep-learning libraries do not flip the filter, so strictly this is cross-correlation.'],
      init() {
        const fill = (id, data) => data.flat().map(v => {const d = div('cell mono', $(id), v); return d});
        this.in = fill('#cvIn', IMG); this.in.forEach((d, i) => d.style.background = IMG.flat()[i] ? '#b9c6ff' : '#101336'); this.in.forEach((d, i) => d.style.color = IMG.flat()[i] ? '#111' : '#a6b0d6');
        fill('#cvF', KER).forEach((d, i) => d.style.background = ['#145a70', '#171a45', '#70245a'][i % 3]);
        this.out = Array.from({length: 16}, () => div('cell mono', $('#cvOut')));
        this.box = div('', $('#cvIn')); this.box.id = 'cvBox'; this.box.style.cssText = 'left:-3px;top:-3px;width:190px;height:190px';
      },
      run(S) {
        let n = 0;
        const reset = () => {n = 0; this.out.forEach(d => {d.textContent = ''; d.className = 'cell mono'; d.style.background = ''})};
        reset();
        const step = () => {
          if (n === 16) {reset()}
          const r = Math.floor(n / 4), c = n % 4, v = convAt(r, c);
          this.box.style.transform = `translate(${c * 63}px,${r * 63}px)`;
          const terms = []; for (let i = 0; i < 3; i++)for (let j = 0; j < 3; j++)terms.push(`${IMG[r + i][c + j]}×${KER[i][j] < 0 ? '(−1)' : KER[i][j]}`);
          $('#cvEq').textContent = terms.join(' + ') + ' = ' + v;
          S.later(450, () => {
            this.out.forEach(d => d.classList.remove('cur')); const d = this.out[n]; d.textContent = v; d.classList.add('cur');
            d.style.background = v > 0 ? `rgba(34,230,255,${v / 6})` : v < 0 ? `rgba(255,79,184,${-v / 6})` : ''; n++; S.later(n === 16 ? 3000 : 600, step)
          });
        };
        S.later(500, step);
      }
    });

    /* ---------- 10. Overfitting and dropout ---------- */
    /* least squares with modified Gram-Schmidt QR (numerically stable) */
    function polyfit(xs, ys, deg) {
      const n = deg + 1, Q = Array.from({length: n}, (_, j) => xs.map(x => x ** j)), R = Array.from({length: n}, () => Array(n).fill(0)), qty = [], y = ys.slice();
      const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
      for (let j = 0; j < n; j++) {
        R[j][j] = Math.sqrt(dot(Q[j], Q[j])); Q[j] = Q[j].map(v => v / R[j][j]);
        for (let k = j + 1; k < n; k++) {R[j][k] = dot(Q[j], Q[k]); Q[k] = Q[k].map((v, i) => v - R[j][k] * Q[j][i])}
        qty[j] = dot(Q[j], y); Q[j].forEach((v, i) => y[i] -= qty[j] * v)
      }
      const c = Array(n).fill(0); for (let j = n - 1; j >= 0; j--) {let s = qty[j]; for (let k = j + 1; k < n; k++)s -= R[j][k] * c[k]; c[j] = s / R[j][j]}
      return x => c.reduce((s, v, j) => s + v * x ** j, 0);
    }
    const truth = x => Math.sin(x * 2.8);
    const TRX = Array.from({length: 10}, (_, i) => -1 + i * 2 / 9), NOISE = [.12, -.2, .18, .22, -.16, .1, -.22, .2, -.15, .08];
    const TRY = TRX.map((x, i) => truth(x) + NOISE[i]);
    const TEX = Array.from({length: 9}, (_, i) => -1 + (i + .5) * 2 / 9), TEY = TEX.map((x, i) => truth(x) + [-.06, .08, -.04, .05, -.07, .04, .06, -.05, .03][i]);
    const mse = (f, xs, ys) => xs.reduce((s, x, i) => s + (f(x) - ys[i]) ** 2, 0) / xs.length;
    SLIDES.push({
      title: 'Overfitting and dropout',
      notes: 'Filled dots are training data. Rings are new test data. A straight line is too simple. A degree 9 curve goes through every training point, but it is bad on new data. On the right, dropout turns off random neurons during training, so the network cannot depend on only one path.',
      how: ['Underfitting: the model is too simple for the pattern.', 'Overfitting: training error is tiny but test error is high.', 'Here the curves are real least-squares polynomial fits.', 'Dropout: during training, each hidden neuron is switched off with probability p (here 0.5).', 'The remaining outputs are scaled by 1/(1−p) (inverted dropout).', 'At test time all neurons stay on. Dropout acts on networks, not on these polynomials.'],
      init() {
        $$('[data-deg]').forEach(b => b.onclick = () => {this.auto = false; this.curve(+b.dataset.deg)});
        $('#drBtn').onclick = () => {this.drop = !this.drop; this.mask()};
        const s = $('#drSvg'), layers = [3, 6, 6, 2];
        const pos = layers.map((n, l) => Array.from({length: n}, (_, i) => [55 + l * 117, 210 + (i - (n - 1) / 2) * 64]));
        const eg = el('g', {}, s); this.edges = []; this.nodes = [];
        for (let l = 0; l < 3; l++)pos[l].forEach((a, i) => pos[l + 1].forEach((b, j) => this.edges.push({e: el('line', {x1: a[0], y1: a[1], x2: b[0], y2: b[1], stroke: '#8a7dff', 'stroke-width': 1.5}, eg), a: l + ':' + i, b: (l + 1) + ':' + j})));
        pos.forEach((layer, l) => layer.forEach((p, i) => this.nodes.push({c: el('circle', {cx: p[0], cy: p[1], r: 20, fill: '#22e6ff'}, s), key: l + ':' + i, hidden: l === 1 || l === 2})));
      },
      mask() {
        const off = new Set(); for (const n of this.nodes) {
          const x = this.drop && n.hidden && Math.random() < .5; if (x) off.add(n.key);
          n.c.setAttribute('fill', x ? '#272a4d' : '#22e6ff'); n.c.style.transition = 'fill .35s'
        }
        for (const e of this.edges) {e.e.style.transition = 'opacity .35s'; e.e.style.opacity = off.has(e.a) || off.has(e.b) ? .04 : .55}
        $('#drBtn').textContent = 'Dropout: ' + (this.drop ? 'ON' : 'OFF'); $('#drBtn').classList.toggle('sel', this.drop);
        $('#drOut').textContent = this.drop ? `${off.size} of 12 hidden neurons off` : 'All neurons active';
      },
      curve(deg) {
        if (this.sub) this.sub.kill(); const S = this.sub = new Scope();
        const g = canvas('#ofCv', 690, 420), f = polyfit(TRX, TRY, deg), X = x => 345 + x * 315, Y = y => 210 - y * 125;
        $$('[data-deg]').forEach(b => b.classList.toggle('sel', +b.dataset.deg === deg));
        $('#ofOut').textContent = `Train error ${mse(f, TRX, TRY).toFixed(3)}   |   Test error ${mse(f, TEX, TEY).toFixed(3)}   (mean squared)`;
        $('#ofOut').style.whiteSpace = 'pre';
        S.loop(t => {
          const k = Math.min(t / 1.6, 1); g.clearRect(0, 0, 690, 420);
          g.save(); g.beginPath(); g.rect(0, 0, 690, 420); g.clip();
          g.strokeStyle = deg === 3 ? '#4dffb0' : '#ff4fb8'; g.lineWidth = 4; g.beginPath();
          for (let i = 0; i <= 300 * k; i++) {const x = -1 + i / 150; i ? g.lineTo(X(x), Y(f(x))) : g.moveTo(X(x), Y(f(x)))} g.stroke(); g.restore();
          TRX.forEach((x, i) => {g.fillStyle = '#22e6ff'; g.beginPath(); g.arc(X(x), Y(TRY[i]), 7, 0, 7); g.fill()});
          TEX.forEach((x, i) => {g.strokeStyle = '#ffd166'; g.lineWidth = 2.5; g.beginPath(); g.arc(X(x), Y(TEY[i]), 7, 0, 7); g.stroke()});
          g.font = '16px system-ui'; g.fillStyle = '#22e6ff'; g.fillText('● training', 14, 24); g.fillStyle = '#ffd166'; g.fillText('○ test', 14, 46);
          return k < 1
        });
      },
      run(S) {
        this.drop = true; this.auto = true; this.mask(); let i = 0;
        const cycle = () => {if (this.auto) {this.curve([1, 3, 9][i % 3]); i++; if (i < 3) S.later(3200, cycle)} }; cycle();
        const flick = () => {if (this.drop) this.mask(); S.later(1100, flick)}; S.later(1100, flick);
      },
      stop() {if (this.sub) this.sub.kill()}
    });

    /* ---------- 11. RAG ---------- */
    const DOCS = ['The campus library opens at 8:00 and closes at 20:00.',
      'Students may borrow up to five books from the library.',
      'The final database exam takes place in room B12.',
      'The cafeteria serves lunch between 12:00 and 14:00.',
      'The computer lab password is changed every month.',
      'Project reports must be submitted as a PDF file.'];
    const QS = [['When does the library close?', 'The library closes at 20:00.'],
    ['Where is the database exam?', 'The final database exam is in room B12.'],
    ['What time is lunch in the cafeteria?', 'Lunch is served from 12:00 to 14:00.']];
    const STOP = new Set('the a an is are be does do in at of from and to when where what time may must every as up'.split(' '));
    const terms = s => (s.toLowerCase().match(/[a-z0-9]+/g) || []).filter(w => !STOP.has(w)).map(w => w.replace(/^closes$/, 'close'));
    function overlap(q, d) {const a = new Set(terms(q)), b = new Set(terms(d)); let n = 0; a.forEach(w => {if (b.has(w)) n++}); return a.size && b.size ? n / Math.sqrt(a.size * b.size) : 0}
    SLIDES.push({
      title: 'RAG',
      notes: 'A model does not know your private or new documents. So we search first. We score each document, take the best two, and paste them into the prompt. Then the model answers from that text. This lowers mistakes, but it does not remove them. Always check the source.',
      how: ['Cut documents into chunks.', 'Turn the question and each chunk into vectors. Real systems use embeddings; this demo uses word counts (0 or 1) and cosine similarity.', 'Keep the top-scoring chunks (here 2).', 'Put them in the prompt together with the question.', 'The language model writes the answer using that context. It can still make mistakes.'],
      init() {
        QS.forEach((q, i) => {const b = document.createElement('button'); b.textContent = q[0]; b.onclick = () => this.ask(i); $('#ragQs').appendChild(b)});
        this.docs = DOCS.map((t, i) => {const d = div('doc glass', $('#ragDocs'), t); d.style.left = '48px'; d.style.top = (210 + i * 73) + 'px'; d.style.height = '66px'; const b = document.createElement('b'); d.appendChild(b); return d});
        this.q = 0;
      },
      ask(i) {
        this.stop(); this.q = i; const S = this.sub = new Scope(), q = QS[i][0];
        $$('#ragQs button').forEach((b, k) => b.classList.toggle('sel', k === i));
        $('#ragA').textContent = ''; $('#ragQ').textContent = 'Question: ' + q;
        const scores = DOCS.map(d => overlap(q, d));
        this.docs.forEach((d, k) => {
          d.classList.remove('scan', 'hit'); d.querySelector('b').textContent = '';
          S.later(300 + k * 330, () => {this.docs.forEach(x => x.classList.remove('scan')); d.classList.add('scan'); d.querySelector('b').textContent = 'score ' + scores[k].toFixed(2)})
        });
        const top = scores.map((s, k) => [s, k]).sort((a, b) => b[0] - a[0]).slice(0, 2);
        S.later(2500, () => {
          this.docs.forEach(d => d.classList.remove('scan'));
          top.forEach(([, k], n) => {
            this.docs[k].classList.add('hit');
            const f = div('doc glass fly hit', $('#ragDocs'), DOCS[k]); f.style.left = '48px'; f.style.top = (210 + k * 73) + 'px'; f.style.height = '86px';
            void f.offsetWidth; f.style.transform = `translate(452px,${100 + n * 104 - k * 73}px)`
          })
        });
        S.later(3800, () => {const words = QS[i][1].split(' '); words.forEach((w, k) => S.later(k * 180, () => $('#ragA').textContent += (k ? ' ' : '') + w))});
      },
      run(S) {this.ask(this.q)},
      stop() {if (this.sub) this.sub.kill(); $$('.fly').forEach(f => f.remove())}
    });

    /* ---------- 12. Finale ---------- */
    const NEXT = ['mat', 'floor', 'sofa', 'bed', 'chair', 'other'], LOGIT = [3.2, 2.2, 1.8, 1.5, 1.1, 2.1];
    SLIDES.push({
      title: 'Full pipeline',
      notes: 'Now all steps together. The sentence becomes tokens, then vectors. Attention mixes information. The network produces a score for every word. Softmax turns scores into probabilities. The model picks one word, adds it to the text, and repeats. Thank you. Any questions?',
      how: ['Tokenize the text.', 'Look up an embedding for each token and add position information.', 'Many transformer blocks apply attention, then a feed-forward network.', 'The last position gives a score (logit) for every token in the vocabulary.', 'Softmax turns logits into probabilities.', 'Pick or sample the next token, append it, and repeat. Attention and network layers alternate many times in a real model.'],
      run(S) {
        const text = 'The cat sat on the', toks = tokenize(text), probs = softmax(LOGIT), stages = $$('.stg');
        ['#f0', '#f1', '#f2', '#f3', '#f4', '#f5'].forEach(id => $(id).textContent = ''); stages.forEach(s => s.classList.remove('lit'));
        NEXT.forEach(w => {const r = div('pbar', $('#f5')); const s = document.createElement('span'); s.textContent = w; r.appendChild(s); r.appendChild(document.createElement('i')); r.appendChild(document.createElement('em'))});
        const at = (i, fn) => S.later(400 + i * 1300, () => {if (stages[i]) stages[i].classList.add('lit'); fn()});
        at(0, () => [...text].forEach((ch, i) => S.later(i * 40, () => $('#f0').textContent = text.slice(0, i + 1))));
        $('#f0').style.whiteSpace = 'pre';
        at(1, () => toks.forEach((t, i) => S.later(i * 120, () => {const m = div('mini', $('#f1'), visible(t)); m.style.borderColor = COL[i % 5]; const s = document.createElement('small'); s.textContent = tokenId(t); m.appendChild(s)})));
        at(2, () => toks.forEach((t, i) => S.later(i * 120, () => {
          const m = div('mini', $('#f2')); let h = tokenId(t) + 1; let out = '';
          for (let k = 0; k < 4; k++) {h = (h * 75 + 74) % 65537; out += (k ? '\n' : '') + ((h % 200 - 100) / 100).toFixed(2)} m.textContent = out; m.style.cssText = `font-size:12px;line-height:1.3;width:76px;border-color:${COL[i % 5]}`
        })));
        const X = i => 45 + i * 130;
        at(3, () => {
          const s = $('#f3'); attWeightsDemo.forEach((w, i) => {el('path', {class: 'beam', d: `M${X(4)},62 Q${(X(4) + X(i)) / 2},${i === 4 ? 10 : -20 + i * 8} ${X(i) + (i === 4 ? 24 : 0)},62`, stroke: COL[i % 5], 'stroke-width': 1 + w * 14}, s)});
          toks.forEach((t, i) => el('text', {x: X(i), y: 76, 'text-anchor': 'middle', 'font-size': 15}, s).textContent = visible(t))
        });
        at(4, () => {
          const s = $('#f4'), n = [5, 7, 7, 5]; n.forEach((c, l) => {if (l < 3) for (let i = 0; i < c; i++)for (let j = 0; j < n[l + 1]; j++)el('line', {class: (i + j) % 3 ? '' : 'beam', x1: 60 + l * 175, y1: 40 + (i - (c - 1) / 2) * 11, x2: 60 + (l + 1) * 175, y2: 40 + (j - (n[l + 1] - 1) / 2) * 11, stroke: '#6f63d9', 'stroke-width': 1, opacity: .5}, s)});
          n.forEach((c, l) => {for (let i = 0; i < c; i++)el('circle', {cx: 60 + l * 175, cy: 40 + (i - (c - 1) / 2) * 11, r: 4.5, fill: '#22e6ff'}, s)})
        });
        S.later(400 + 5 * 1300, () => {$$('#f5 .pbar').forEach((r, i) => {r.querySelector('i').style.width = (probs[i] * 340).toFixed(0) + 'px'; r.querySelector('em').textContent = (probs[i] * 100).toFixed(1) + '%'})});
        S.later(400 + 5 * 1300 + 1800, () => {const w = div('', $('#f5'), '“The cat sat on the mat”'); w.style.cssText = 'font-size:23px;color:var(--g);margin-top:22px;animation:pop .7s'});
      }
    });
    const attWeightsDemo = softmax([.6, 2.2, 1.8, 1.4, 1]);

    /* ---------- Engine ---------- */
    const sections = $$('.slide'); let cur = -1, scope = null, leaveTimer = 0;
    SLIDES.forEach(s => {if (s.init) s.init()});
    function play(replay) {
      if (scope) scope.kill(); const s = SLIDES[cur]; if (s.stop) s.stop();
      scope = new Scope(); s.run(scope, replay);
    }
    function go(n) {
      n = Math.max(0, Math.min(SLIDES.length - 1, n)); if (n === cur) return;
      closeModal();
      if (scope) scope.kill();
      clearTimeout(leaveTimer); sections.forEach(x => x.classList.remove('leaving', 'on'));
      document.documentElement.style.setProperty('--dir', n > cur ? 1 : -1);
      if (cur >= 0) {
        const old = sections[cur]; if (SLIDES[cur].stop && cur !== 2 && cur !== 10) SLIDES[cur].stop();
        old.classList.add('leaving'); leaveTimer = setTimeout(() => {old.classList.remove('leaving')}, 500)
      }
      if (cur === 2 || cur === 10) {const prev = SLIDES[cur]; if (prev.sub) prev.sub.kill()}
      cur = n; sections[n].classList.add('on');
      $('#count').textContent = `${n + 1} / ${SLIDES.length}`; $('#prog').style.width = ((n + 1) / SLIDES.length * 100) + '%';
      $('#prev').disabled = n === 0; $('#next').disabled = n === SLIDES.length - 1;
      $('#notes').textContent = 'Speaker notes — ' + SLIDES[n].title + ': ' + SLIDES[n].notes;
      scope = new Scope(); SLIDES[n].run(scope, false);
      history.replaceState(null, '', '#' + (n + 1));
    }
    function openModal() {
      const s = SLIDES[cur]; if (!s.how) return; $('#mTitle').textContent = 'How it works: ' + s.title; const l = $('#mList'); l.textContent = '';
      s.how.forEach(t => {const li = document.createElement('li'); li.textContent = t; l.appendChild(li)}); $('#modal').classList.add('on'); $('#mClose').focus()
    }
    function closeModal() {if ($('#modal').classList.contains('on')) {$('#modal').classList.remove('on'); if (document.activeElement) document.activeElement.blur()} }
    const toggleNotes = () => {const n = $('#notes'); n.style.display = n.style.display === 'block' ? 'none' : 'block'};
    function toggleFull() {
      const d = document;
      if (d.fullscreenElement) d.exitFullscreen().catch(() => { });
      else if (d.documentElement.requestFullscreen) d.documentElement.requestFullscreen().catch(() => { });
    }
    $('#prev').onclick = () => go(cur - 1); $('#next').onclick = () => go(cur + 1); $('#startBtn').onclick = () => go(1);
    $('#notesBtn').onclick = toggleNotes; $('#fsBtn').onclick = toggleFull;
    $('#mClose').onclick = closeModal; $('#modal').onclick = e => {if (e.target.id === 'modal') closeModal()};
    $$('[data-how]').forEach(b => b.onclick = openModal);
    $$('[data-replay]').forEach(b => b.onclick = () => play(true));
    /* release focus after mouse clicks so that arrow keys and Space keep working */
    document.addEventListener('click', e => {const b = e.target.closest('button'); if (b && e.detail > 0 && b.id !== 'mClose') b.blur()});
    document.addEventListener('keydown', e => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.target;
      if (t.closest && t.closest('input,textarea,select,[contenteditable="true"]')) {if (e.key === 'Escape') t.blur(); return }
      if (e.key === 'Escape') {closeModal(); return }
      if ($('#modal').classList.contains('on')) return;
      const k = e.key.toLowerCase();
      if (e.key === 'ArrowRight' || e.key === 'PageDown') {e.preventDefault(); go(cur + 1)}
      else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {e.preventDefault(); go(cur - 1)}
      else if (e.key === ' ' && !t.closest('button')) {e.preventDefault(); go(cur + 1)}
      else if (e.key === 'Home') go(0);
      else if (e.key === 'End') go(SLIDES.length - 1);
      else if (k === 'f' || e.code === 'KeyF') toggleFull();
      else if (k === 'n' || e.code === 'KeyN') toggleNotes();
    });
    function fit() {
      scale = Math.min(innerWidth / 1280, Math.max(100, innerHeight - 60) / 720);
      const st = $('#stage'); st.style.marginLeft = '-640px'; st.style.transformOrigin = 'top center';
      st.style.transform = `scale(${scale})`; st.style.top = Math.max(0, (innerHeight - 56 - 720 * scale) / 2) + 'px'
    }
    let rz = 0;/* only canvas slides need redrawing after a resize or fullscreen change */
    addEventListener('resize', () => {fit(); clearTimeout(rz); rz = setTimeout(() => {if ([0, 6, 7, 9].includes(cur)) play(false)}, 250)});
    fit(); go(Math.max(0, (parseInt(location.hash.slice(1), 10) || 1) - 1));
  
