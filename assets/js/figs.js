/* Figures and labs. Arithmetic lives in core.js. */
(function () {
  'use strict';
  var C = window.C || globalThis.C, F = V.fmt;
  var MO = [['l8', '8B'], ['l70', '70B'], ['l405', '405B']], CH = [['h100', 'H100'], ['b200', 'B200'], ['mi455', 'MI455X'], ['tr3', 'Trainium3']], BI = [['fp16', '16-bit'], ['fp8', '8-bit'], ['int4', '4-bit']];
  function ms(x) { return x >= 1000 ? F(x / 1000, x < 1e4 ? 2 : 1) + ' s' : F(x, x < 10 ? 1 : 0) + ' ms'; }
  function key(x, y, items) { var g = [], cx = x; items.forEach(function (i) { g.push(V.rect(cx, y - 9, 11, 11, i[0])); g.push(V.t(cx + 16, y, i[1], 'sm')); cx += 30 + i[1].length * 5.9; }); return g; }

  /* ---------- 1 floors ---------- */
  V.fig('floors', function (b) {
    var R = [['6', 'Gateway', 'who are you, and which model?', 'Envoy, API gateways', 'JSON request', 1], ['5', 'Serving', 'which copy should answer?', 'KServe, llm-d, Dynamo, Ray Serve', 'chosen replica', 1], ['4', 'Engine', 'who shares the next step?', 'vLLM, SGLang, TensorRT-LLM, llama.cpp', 'a batch of token ids', 2], ['3', 'Runtime', 'what order do the operations run in?', 'PyTorch, ONNX Runtime, ExecuTorch', 'a list of operations', 2], ['2', 'Compiler and kernels', 'what machine code multiplies this?', 'torch.compile, XLA, Triton, CUTLASS', 'compiled kernels', 5], ['1', 'Driver', 'where does it go in memory?', 'CUDA, ROCm, Metal', 'commands and addresses', 5], ['0', 'Silicon', 'multiply, add, repeat', 'GPU, TPU, NPU, CPU', 'one row of scores', 3]];
    var s = V.svg(760, 462);
    R.forEach(function (r, i) { var y = 8 + i * 64; s.appendChild(V.g(0, y, [V.rect(0, 0, 760, 56, 't' + r[5]), V.rect(0, 0, 50, 56, 'yl'), V.t(25, 36, r[0], 'yk m b xl'), V.t(68, 24, r[1], 'b lg'), V.t(68, 43, r[2], 'dim'), V.t(372, 33, r[3], ''), V.t(i < 6 ? 690 : 740, i < 6 ? 50 : 33, r[4], 'e sm dim')])); });
    for (var i = 0; i < 6; i++) s.appendChild(V.arrow(705, 44 + i * 64, 705, 84 + i * 64));
    b.appendChild(s);
  });
  V.lab('budget', {
    title: 'Where does the time go?', ask: 'One request alone on a machine. Change the shape of the request and watch the two halves trade places.',
    controls: [{ k: 'm', label: 'Model', type: 'seg', opts: MO.slice(0, 2), v: 'l8' }, { k: 'c', label: 'Chip', type: 'seg', opts: CH, v: 'h100' }, { k: 'p', label: 'Prompt tokens', min: 100, max: 32000, step: 100, v: 2000 }, { k: 'o', label: 'Answer tokens', min: 10, max: 2000, step: 10, v: 300 }],
    draw: function (st, el, say) {
      var m = C.models[st.m], c = C.chips[st.c], n = st.m === 'l70' && c.mem < 90 ? 2 : 1, pre = C.prefillMs(m, st.p, c, n), step = C.stepMs(m, 8, c, 1, st.p, n).ms, dec = step * st.o, T = pre + dec, x = V.lin(0, T, 20, 740), s = V.svg(760, 120);
      V.s; s.appendChild(V.g(0, 0, [V.rect(20, 34, Math.max(2, x(pre) - 20), 46, 'f1'), V.rect(x(pre), 34, 740 - x(pre), 46, 'f5'), V.t(20, 24, 'Prefill ' + ms(pre), 'b'), V.t(740, 24, 'Decode ' + ms(dec), 'e b'), V.line(20, 92, 740, 92, 'ax'), V.t(20, 108, '0', 'sm dim'), V.t(740, 108, ms(T), 'e sm dim')]));
      for (var i = 1; i < Math.min(st.o, 120); i++) s.appendChild(V.line(x(pre) + (740 - x(pre)) * i / Math.min(st.o, 120), 34, x(pre) + (740 - x(pre)) * i / Math.min(st.o, 120), 80, 'gr'));
      el.appendChild(s);
      say('<p>First token after <b>' + ms(pre) + '</b>, then one every <b>' + ms(step) + '</b>, which is ' + F(1000 / step, 0) + ' tokens a second. Decode takes <b>' + F(dec / T * 100, 0) + '%</b> of the time' + (n > 1 ? ' (two chips, because 70B at 8 bits does not fit on one)' : '') + '.</p><p>These are floors: 8-bit weights, prefill at half of peak compute, decode at full memory bandwidth, no queue. Real engines come in above them.</p>');
    }
  });

  /* ---------- 2 phases ---------- */
  V.fig('twophases', function (b) {
    var s = V.svg(760, 220), W = ['Why', 'is', 'the', 'sky', 'blue', '?'], A = ['Because', 'air', 'scatters', 'short', 'waves', 'more'];
    s.appendChild(V.t(10, 20, 'Prefill: one pass, all positions at once', 'b')); s.appendChild(V.t(300, 20, 'Decode: one pass per token', 'b'));
    W.forEach(function (w, i) { s.appendChild(V.g(10, 34 + i * 29, [V.rect(0, 0, 90, 25, 't1'), V.t(45, 17, w, 'm')])); });
    s.appendChild(V.rect(118, 34, 60, 170, 'f1')); s.appendChild(V.t(148, 124, 'pass 1', 'm b on-c')); s.appendChild(V.arrow(102, 119, 116, 119)); s.appendChild(V.arrow(180, 119, 298, 119)); s.appendChild(V.t(238, 110, 'first token', 'm sm dim'));
    A.forEach(function (w, i) { var x = 300 + i * 76; s.appendChild(V.rect(x, 104, 68, 30, 't5')); s.appendChild(V.t(x + 34, 123, w, 'm')); if (i) { s.appendChild(V.rect(x + 14, 156, 40, 22, 'f5')); s.appendChild(V.t(x + 34, 171, 'pass ' + (i + 1), 'm xs b on-c')); s.appendChild(V.arrow(x + 34, 154, x + 34, 137)); s.appendChild(V.path('M' + (x - 42) + ' 136V167H' + (x + 12), 'ln')); } });
    b.appendChild(s);
  });
  V.lab('phase', {
    title: 'Memory time against compute time', ask: 'Every decode step must read all the weights, then do the arithmetic. Add people to the batch until the arithmetic becomes the slower half.',
    controls: [{ k: 'm', label: 'Model', type: 'seg', opts: MO.slice(0, 2), v: 'l8' }, { k: 'c', label: 'Chip', type: 'seg', opts: CH, v: 'b200' }, { k: 'x', label: 'Context per person', min: 0, max: 16000, step: 500, v: 1000 }, { k: 'b', label: 'People in the batch', min: 1, max: 512, v: 32 }],
    draw: function (st, el, say) {
      var m = C.models[st.m], c = C.chips[st.c], bs = []; for (var i = 1; i <= 512; i = Math.ceil(i * 1.12)) bs.push(i); var all = bs.map(function (n) { return C.stepMs(m, 8, c, n, st.x); }), mx = Math.max.apply(null, all.map(function (a) { return a.ms; })), mn = Math.min(all[0].cmp, all[0].mem), lo = Math.pow(10, Math.floor(Math.log10(mn))), hi = Math.pow(10, Math.ceil(Math.log10(mx)));
      var sx = V.log(1, 512, 60, 730), sy = V.log(lo, hi, 250, 26), yt = []; for (var v = lo; v <= hi * 1.01; v *= 10) yt.push(v); var r = C.stepMs(m, 8, c, st.b, st.x), s = V.svg(760, 292);
      s.appendChild(V.g(0, 0, V.axes({ x: 60, y: 26, w: 670, h: 224, sx: sx, sy: sy, xt: [1, 4, 16, 64, 256], yt: yt, xl: 'people in the batch', yl: 'ms per step', yf: function (v) { return F(v, 3); } })));
      s.appendChild(V.path(V.poly(all.map(function (a, i) { return [sx(bs[i]), sy(a.mem)]; })), 's1')); s.appendChild(V.path(V.poly(all.map(function (a, i) { return [sx(bs[i]), sy(a.cmp)]; })), 's5'));
      s.appendChild(V.line(sx(st.b), 26, sx(st.b), 250, 'ln dash')); s.appendChild(V.dot(sx(st.b), sy(r.mem), 5, 'f1')); s.appendChild(V.dot(sx(st.b), sy(r.cmp), 5, 'f5')); s.appendChild(V.g(0, 0, key(80, 20, [['f1', 'reading memory'], ['f5', 'doing arithmetic']]))); el.appendChild(s);
      say('<p>A step takes at least <b>' + ms(r.ms) + '</b>, set by <b>' + (r.mem > r.cmp ? 'memory' : 'arithmetic') + '</b>. Each person sees ' + F(1000 / r.ms, 0) + ' tokens a second; the chip makes <b>' + F(st.b * 1000 / r.ms, 0) + '</b> in total.</p><p>' + (r.mem > r.cmp * 3 ? 'The calculator is idle most of the time. More people cost almost nothing here.' : r.mem > r.cmp ? 'The two are getting close.' : 'Past the crossing, each extra person slows everyone.') + '</p>');
    }
  });

  /* ---------- 3 kv ---------- */
  V.lab('kvsize', {
    title: 'Pack the memory', ask: 'Weights go in first. Whatever is left holds conversations.',
    controls: [{ k: 'm', label: 'Model', type: 'seg', opts: MO, v: 'l70' }, { k: 'w', label: 'Weights', type: 'seg', opts: BI, v: 'fp8' }, { k: 'c', label: 'Chip', type: 'seg', opts: CH, v: 'b200' }, { k: 'n', label: 'Chips', min: 1, max: 8, v: 1 }, { k: 'x', label: 'Tokens per conversation', min: 500, max: 128000, step: 500, v: 8000 }],
    draw: function (st, el, say) {
      var m = C.models[st.m], c = C.chips[st.c], tot = c.mem * st.n, w = C.weightGB(m, C.bits[st.w]), res = tot * .1, free = tot - res - w, one = st.x * C.kvPerToken(m) / 1e9, n = Math.max(0, Math.floor(free / one)), x = V.lin(0, tot, 10, 750), s = V.svg(760, 110);
      s.appendChild(V.rect(10, 26, 740, 52, 'sk')); s.appendChild(V.rect(10, 26, x(Math.min(w, tot)) - 10, 52, 'f1')); s.appendChild(V.t(18, 57, 'weights ' + F(w) + ' GB', 'b on-c'));
      if (free > 0) { var dn = Math.min(n, 400), step = (x(tot - res) - x(w)) / (free / one); for (var i = 0; i < dn; i++) s.appendChild(V.rect(x(w) + i * step, 26, Math.max(.6, step - (step > 3 ? 1 : .2)), 52, 'f5')); }
      s.appendChild(V.rect(x(tot - res), 26, x(tot) - x(tot - res), 52, 't4')); s.appendChild(V.t(750, 18, tot + ' GB', 'e sm dim')); s.appendChild(V.g(0, 0, key(10, 100, [['f1', 'weights'], ['f5', 'one conversation each'], ['t4', '10% kept back for working space']]))); el.appendChild(s);
      say(free <= 0 ? '<p><b>It does not fit.</b> The weights need ' + F(w) + ' GB and ' + F(tot - res) + ' GB is usable. Add chips or use fewer bits.</p>' : '<p>Each token of history costs <b>' + F(C.kvPerToken(m) / 1024, 0) + ' KiB</b>, so one conversation costs <b>' + F(one) + ' GB</b> and <b>' + F(n, 0) + '</b> fit side by side.</p><p>This assumes a 16-bit cache and full-length conversations with nothing shared.</p>');
    }
  });
  V.lab('paging', {
    title: 'Reserve the most, or pay as you go', ask: 'Twelve requests of different lengths. Compare a full-length slab for each with small fixed blocks.',
    controls: [{ k: 'max', label: 'Longest allowed', min: 512, max: 4096, step: 256, v: 2048 }, { k: 'bl', label: 'Block size (tokens)', type: 'seg', opts: [['16', '16'], ['64', '64'], ['256', '256']], v: '16' }, { k: 'seed', label: 'New requests', type: 'button', run: function (st) { st.seed = (st.seed || 7) + 1; } }],
    init: function (st) { st.seed = 7; },
    draw: function (st, el, say) {
      var r = V.rng(st.seed), L = []; for (var i = 0; i < 12; i++) L.push(Math.round(Math.min(st.max, 60 + Math.pow(r(), 2.2) * st.max))); var z = C.reserve(L, st.max, +st.bl), x = V.lin(0, st.max, 60, 740), s = V.svg(760, 250);
      L.forEach(function (l, i) { var y = 24 + i * 18, a = Math.ceil(l / st.bl) * st.bl; s.appendChild(V.rect(60, y, x(st.max) - 60, 13, 'sk')); s.appendChild(V.rect(60, y, x(Math.min(st.max, a)) - 60, 13, 't4')); s.appendChild(V.rect(60, y, x(l) - 60, 13, 'f5')); s.appendChild(V.t(52, y + 10, String(l), 'e sm mo')); }); s.appendChild(V.g(0, 0, key(60, 14, [['f5', 'used'], ['t4', 'block rounding'], ['sk', 'slab, reserved and empty']]))); el.appendChild(s);
      say('<p>Slabs use <b>' + F(z.used / z.slab * 100, 0) + '%</b> of what they reserve. Blocks of ' + st.bl + ' use <b>' + F(z.used / z.paged * 100, 1) + '%</b>, so the same memory holds <b>' + F(z.slab / z.paged, 1) + '×</b> as many requests.</p>');
    }
  });
  V.fig('radix', function (b) {
    var s = V.svg(760, 236); function n(x, y, w, t, c, k) { s.appendChild(V.rect(x, y, w, 34, c)); s.appendChild(V.t(x + 10, y + 21, t, '')); if (k) s.appendChild(V.t(x + w - 8, y + 21, k, 'e sm mo dim')); }
    [[230, 116, 268, 48], [230, 116, 268, 176], [498, 48, 536, 22], [498, 48, 536, 74], [498, 176, 536, 150], [498, 176, 536, 202]].forEach(function (l) { s.appendChild(V.path('M' + l[0] + ' ' + l[1] + 'C' + (l[0] + 22) + ' ' + l[1] + ' ' + (l[2] - 22) + ' ' + l[3] + ' ' + l[2] + ' ' + l[3], 'ln')); });
    n(10, 99, 220, 'System prompt + tools', 'f2', ''); s.lastChild; s.appendChild(V.t(222, 120, '3,000', 'e sm mo on-c')); s.childNodes[s.childNodes.length - 2].setAttribute('class', 'tx on-c b');
    n(268, 31, 230, 'Contract A, in full', 't2', '18,000'); n(268, 159, 230, 'Contract B, in full', 't2', '9,000');
    n(536, 5, 214, 'Who signs it?', 't5', '6'); n(536, 57, 214, 'When does it end?', 't5', '7'); n(536, 133, 214, 'Is there a penalty?', 't5', '7'); n(536, 185, 214, 'Summarise it', 't5', '4'); b.appendChild(s);
  });

  /* ---------- 4 batching ---------- */
  V.lab('batch', {
    title: 'Three ways to share a chip', ask: 'Ten requests, a few seats. Each row is a seat; time runs to the right.',
    controls: [{ k: 'mode', label: 'Policy', type: 'seg', opts: [['static', 'Static'], ['continuous', 'Continuous'], ['chunked', 'Continuous + chunked prefill']], v: 'static' }, { k: 'sl', label: 'Seats', min: 2, max: 6, v: 4 }, { k: 'lp', label: 'Longest prompt (steps)', min: 1, max: 14, v: 8 }, { k: 'seed', label: 'New arrivals', type: 'button', run: function (st) { st.seed++; } }],
    init: function (st) { st.seed = 3; },
    draw: function (st, el, say) {
      var r = V.rng(st.seed), J = []; for (var i = 0; i < 10; i++) J.push({ at: Math.floor(i * 1.6), p: i === 4 ? st.lp : 1 + Math.floor(r() * 2), out: 3 + Math.floor(Math.pow(r(), 2) * 24) });
      var A = {}; ['static', 'continuous', 'chunked'].forEach(function (k) { A[k] = C.batch(J, st.sl, k); }); var R = A[st.mode], T = Math.max(A.static.t, A.continuous.t, A.chunked.t), x = V.lin(0, T, 56, 750), rh = 34, s = V.svg(760, 40 + st.sl * rh + 26), cls = ['1', '2', '3', '4', '5', '6'];
      for (i = 0; i < st.sl; i++) { s.appendChild(V.rect(56, 26 + i * rh, 694, rh - 6, 'sk')); s.appendChild(V.t(48, 26 + i * rh + 18, 'seat ' + (i + 1), 'e sm dim')); }
      R.jobs.forEach(function (j, q) { var c = cls[q % 6], y = 26 + j.slot * rh, lx = null; j.seg.forEach(function (g) { s.appendChild(V.rect(x(g[1]), y, x(g[2]) - x(g[1]) - (g[0] === 'd' ? .8 : 0), rh - 6, g[0] === 'd' ? 'f' + c : g[0] === 'p' ? 't' + c : 'no')); if (g[0] === 'd' && lx == null) lx = g[1]; }); if (lx != null) s.appendChild(V.t(x(lx) + 4, y + 18, String(q + 1), 'b on-c')); });
      s.appendChild(V.g(0, 0, key(56, 16, [['f1', 'making a token'], ['t1', 'reading a prompt'], ['no', 'held up'], ['sk', 'empty seat']]))); s.appendChild(V.line(x(R.t), 22, x(R.t), 30 + st.sl * rh, 'ln dash')); s.appendChild(V.t(x(R.t), 46 + st.sl * rh, 'done at ' + R.t, (R.t > T * .9 ? 'e' : 'm') + ' b')); el.appendChild(s);
      say('<div class="tw"><table><thead><tr><th>Policy</th><th>Finished at step</th><th>Seats busy</th><th>Average wait for first token</th><th>Longest freeze mid-answer</th></tr></thead><tbody>' + [['static', 'Static'], ['continuous', 'Continuous'], ['chunked', 'Chunked']].map(function (k) { var a = A[k[0]]; return '<tr><td>' + (k[0] === st.mode ? '<b>' + k[1] + '</b>' : k[1]) + '</td><td>' + a.t + '</td><td>' + F(a.util * 100, 0) + '%</td><td>' + F(a.ttft, 1) + ' steps</td><td>' + (a.gap ? a.gap + ' steps' : 'none') + '</td></tr>'; }).join('') + '</tbody></table></div>');
    }
  });

  /* ---------- 5 speculative ---------- */
  V.lab('specstep', {
    title: 'Draft, check, keep', ask: 'The small model guesses. The big model reads all the guesses in one pass and keeps them up to the first mistake.',
    controls: [{ k: 'a', label: 'Chance each guess is right', min: .2, max: .98, step: .02, v: .7, f: function (v) { return F(v * 100, 0) + '%'; } }, { k: 'k', label: 'Guesses per round', min: 1, max: 10, v: 5 }, { k: 'go', label: 'Another six rounds', type: 'button', run: function (st) { st.seed++; } }],
    init: function (st) { st.seed = 5; },
    draw: function (st, el, say) {
      var r = V.rng(st.seed), s = V.svg(760, 236), tot = 0;
      for (var q = 0; q < 6; q++) { var ok = 0, dead = false, y = 26 + q * 33; s.appendChild(V.t(10, y + 18, 'round ' + (q + 1), 'sm dim')); for (var i = 0; i < st.k; i++) { var hit = r() < st.a, x = 70 + i * 52; var c = dead ? 'no' : hit ? 'f2' : 'f5'; s.appendChild(V.rect(x, y, 46, 26, c)); s.appendChild(V.t(x + 23, y + 17, dead ? 'thrown' : hit ? 'kept' : 'wrong', 'm sm ' + (dead ? 'dim' : 'b on-c'))); if (!dead) { if (hit) ok++; else dead = true; } } s.appendChild(V.rect(70 + st.k * 52 + 8, y, 74, 26, 'yl')); s.appendChild(V.t(70 + st.k * 52 + 45, y + 17, '+1 from big', 'm sm b yk')); tot += ok + 1; s.appendChild(V.t(750, y + 18, (ok + 1) + ' tokens', 'e b')); }
      el.appendChild(s); say('<p>Six passes of the big model made <b>' + tot + '</b> tokens instead of 6. The long-run average at these settings is <b>' + F(C.specTokens(st.a, st.k)) + '</b> per pass.</p>');
    }
  });
  V.lab('spec', {
    title: 'How many guesses are worth making?', ask: 'Longer guesses land more tokens, and waste more when they miss.',
    controls: [{ k: 'a', label: 'Chance each guess is right', min: .2, max: .98, step: .02, v: .7, f: function (v) { return F(v * 100, 0) + '%'; } }, { k: 'c', label: 'Cost of one guess (share of a big pass)', min: .01, max: .4, step: .01, v: .08, f: function (v) { return F(v * 100, 0) + '%'; } }],
    draw: function (st, el, say) {
      var d = [], m = 1.2; for (var k = 0; k <= 16; k++) { var v = k ? C.specSpeed(st.a, k, st.c) : 1; d.push(v); m = Math.max(m, v); } var top = Math.ceil(m), sx = V.lin(0, 16, 60, 730), sy = V.lin(0, top, 230, 24), s = V.svg(760, 272), yt = []; for (var i = 0; i <= top; i += top > 6 ? 2 : 1) yt.push(i); var b = C.specBest(st.a, st.c);
      s.appendChild(V.g(0, 0, V.axes({ x: 60, y: 24, w: 670, h: 206, sx: sx, sy: sy, xt: [0, 2, 4, 6, 8, 10, 12, 14, 16], yt: yt, xl: 'guesses per round', yl: 'speed-up', yf: function (v) { return v + '×'; } }))); s.appendChild(V.line(60, sy(1), 730, sy(1), 'ln dash')); s.appendChild(V.path(V.poly(d.map(function (v, k) { return [sx(k), sy(v)]; })), 's5')); d.forEach(function (v, k) { s.appendChild(V.dot(sx(k), sy(v), k === b.k ? 6 : 3, 'f5')); }); s.appendChild(V.t(sx(b.k), sy(b.s) - 12, F(b.s) + '×', 'm b')); el.appendChild(s);
      say(b.k ? '<p>Best at <b>' + b.k + '</b> guesses: <b>' + F(b.s) + '×</b> faster for one person.' + (d[16] < 1 ? ' At 16 guesses you would be slower than not guessing at all.' : '') + '</p><p>This counts time for a single request. In a full batch the checking pass is no longer nearly free, and the gain shrinks.</p>' : '<p><b>Do not guess.</b> At this cost and hit rate, every setting loses.</p>');
    }
  });

  /* ---------- 6 engine loop ---------- */
  V.fig('engloop', function (b) {
    var s = V.svg(760, 250), N = [[20, 'Admit', 'take waiting requests', 'while blocks remain'], [168, 'Plan', 'token budget: decodes', 'first, then prompts'], [316, 'Run', 'one forward pass', 'through every layer'], [464, 'Sample', 'mask, pick a token', 'per request'], [612, 'Settle', 'send text, free blocks', 'of finished requests']];
    N.forEach(function (n, i) { s.appendChild(V.rect(n[0], 60, 128, 96, i === 2 ? 'f5' : 't1')); s.appendChild(V.t(n[0] + 12, 86, n[1], 'b lg' + (i === 2 ? ' on-c' : ''))); s.appendChild(V.t(n[0] + 12, 112, n[2], 'sm' + (i === 2 ? ' on-c' : ' '))); s.appendChild(V.t(n[0] + 12, 128, n[3], 'sm' + (i === 2 ? ' on-c' : ''))); if (i < 4) s.appendChild(V.arrow(n[0] + 129, 108, n[0] + 147, 108)); });
    s.appendChild(V.path('M676 158V206H84V164', 'ln')); s.appendChild(V.arrow(84, 180, 84, 158)); s.appendChild(V.t(380, 226, 'every 5 to 50 milliseconds, for as long as anyone is waiting', 'm')); s.appendChild(V.t(380, 34, 'The accelerator works only in the red box. Everything else is CPU time the engine tries to hide.', 'm dim')); b.appendChild(s);
  });

  /* ---------- 7 dispatch + partition ---------- */
  V.fig('dispatch', function (b) {
    var s = V.svg(760, 262), R = [['NVIDIA GPU', 'CUDA', 'cuBLAS or a CUTLASS kernel', 'tensor cores', 3], ['AMD GPU', 'ROCm / HIP', 'rocBLAS or Composable Kernel', 'matrix cores', 5], ['Intel or Arm CPU', 'oneDNN, KleidiAI', 'AMX, AVX-512, SME2 routines', 'vector and tile units', 1], ['Phone NPU', 'QAIRT, Core ML', 'compiled graph, no kernel choice', 'fixed MAC array', 2]];
    s.appendChild(V.rect(10, 96, 130, 66, 'yl')); s.appendChild(V.t(75, 124, 'y = W @ x', 'm b mo yk')); s.appendChild(V.t(75, 144, 'one line of code', 'm sm yk'));
    R.forEach(function (r, i) { var y = 8 + i * 64; s.appendChild(V.path('M140 129C180 129 170 ' + (y + 25) + ' 206 ' + (y + 25), 's' + r[4])); s.appendChild(V.rect(206, y, 544, 50, 't' + r[4])); s.appendChild(V.t(220, y + 30, r[0], 'b')); s.appendChild(V.t(336, y + 30, r[1])); s.appendChild(V.t(452, y + 30, r[2])); s.appendChild(V.t(740, y + 30, r[3], 'e dim')); }); b.appendChild(s);
  });
  V.lab('partition', {
    title: 'The price of one unsupported operation', ask: 'A small vision model on a phone. Switch off an operation the NPU supports and see where the graph breaks.',
    controls: [{ k: 'x', label: 'The NPU cannot run', type: 'seg', opts: [['', 'Nothing missing'], ['Resize', 'Resize'], ['HSwish', 'HardSwish'], ['Softmax', 'Softmax']], v: 'HSwish' }, { k: 'h', label: 'One hand-over (ms)', min: .1, max: 3, step: .1, v: .8, f: function (v) { return F(v, 1); } }],
    draw: function (st, el, say) {
      var O = ['Conv', 'HSwish', 'Conv', 'HSwish', 'Conv', 'Add', 'Resize', 'Conv', 'HSwish', 'Pool', 'FC', 'Softmax'], ok = {}; O.forEach(function (o) { ok[o] = o !== st.x; }); var P = C.partition(O, ok), s = V.svg(760, 132), x = 10, t = 0, w = 60;
      O.forEach(function (o, i) { var n = ok[o]; s.appendChild(V.rect(x, n ? 26 : 74, w - 4, 34, n ? 'f2' : 'f5')); s.appendChild(V.t(x + w / 2 - 2, n ? 47 : 95, o, 'm sm b on-c')); t += n ? .3 : 1.1; if (i && ok[O[i - 1]] !== n) s.appendChild(V.line(x - 2, 60, x - 2, 74, 's4')); x += w + 2; });
      s.appendChild(V.t(10, 16, 'on the NPU', 'sm dim')); s.appendChild(V.t(10, 124, 'back on the CPU', 'sm dim')); el.appendChild(s); var tot = t + P.cross * st.h;
      say('<p><b>' + P.cross + '</b> hand-overs. Work: ' + F(t, 1) + ' ms, hand-overs: ' + F(P.cross * st.h, 1) + ' ms, total <b>' + F(tot, 1) + ' ms</b> against 3.6 ms with everything on the NPU.</p><p>Per-operation times here are invented round numbers (0.3 ms on the NPU, 1.1 ms on the CPU). The shape is what carries over: many small islands cost more than the slow operation itself.</p>');
    }
  });

  /* ---------- 8 compiler ---------- */
  V.lab('fuse', {
    title: 'Fuse the operations', ask: 'Unpack 4-bit weights, scale them, multiply, add a bias, apply an activation. Run as separate kernels, each one writes its result to memory and the next reads it back.',
    controls: [{ k: 'f', label: 'Kernels fused together', min: 1, max: 5, v: 1, f: function (v) { return v === 1 ? 'none' : 'first ' + v; } }],
    draw: function (st, el, say) {
      /* 4096x4096 weights, batch of 32 vectors. bytes moved by each op, separately. */
      var n = 4096, W4 = n * n / 2, W16 = n * n * 2, X = 32 * n * 2, O = [['unpack', W4, W16], ['scale', W16, W16], ['matmul', W16 + X, X], ['+ bias', X, X], ['activation', X, X]], groups = [O.slice(0, st.f)].concat(O.slice(st.f).map(function (o) { return [o]; })), s = V.svg(760, 140), x = 10, tot = 0, base = O.reduce(function (a, o) { return a + o[1] + o[2]; }, 0);
      groups.forEach(function (g, i) { var w = g.length * 138 + (g.length - 1) * 12, b = g[0][1] + g[g.length - 1][2] + (g.length > 2 ? X : 0); tot += b; s.appendChild(V.rect(x, 20, w, 48, g.length > 1 ? 'f2' : 't1')); g.forEach(function (o, j) { s.appendChild(V.t(x + 69 + j * 150, 49, o[0], 'm b' + (g.length > 1 ? ' on-c' : ''))); }); s.appendChild(V.arrow(x + 14, 100, x + 14, 70)); s.appendChild(V.arrow(x + w - 14, 70, x + w - 14, 100)); s.appendChild(V.t(x + w / 2, 94, F(b / 1048576, 1) + ' MiB', 'm mo sm')); x += w + 12; });
      s.appendChild(V.rect(10, 108, 740, 22, 'sk')); s.appendChild(V.t(20, 123, 'memory', 'sm dim')); el.appendChild(s);
      say('<p>Traffic: <b>' + F(tot / 1048576, 1) + ' MiB</b>, against ' + F(base / 1048576, 1) + ' MiB unfused' + (tot < base ? ', or <b>' + F(base / tot, 1) + '× less</b>' : '') + '. The arithmetic is identical.</p><p>The big drop comes at <b>three</b>: once unpacking happens inside the multiply, the full-size 16-bit weights never touch memory. That is the whole reason 4-bit weights can be faster as well as smaller.</p>');
    }
  });
  V.fig('lowering', function (b) {
    var s = V.svg(760, 250), R = [['Python', 'y = gelu(W @ x + b)', 1], ['Graph', 'matmul → add → gelu', 1], ['Fused graph', 'one node: matmul_add_gelu', 2], ['Loops and tiles', 'for tile in 64×64: load, dot, store', 2], ['Device code', 'vector and matrix instructions', 5]];
    R.forEach(function (r, i) { var x = 10 + i * 34, y = 8 + i * 48; s.appendChild(V.rect(x, y, 440, 38, 't' + r[2])); s.appendChild(V.t(x + 12, y + 24, r[0], 'b')); s.appendChild(V.t(x + 428, y + 24, r[1], 'e mo sm')); });
    [['capture', 'follow the Python once, keep the maths'], ['optimise', 'fuse, drop dead work, plan memory'], ['schedule', 'choose tile sizes and layouts'], ['generate', 'emit code for one chip']].forEach(function (r, i) { s.appendChild(V.t(516 + i * 34 - i * 24, 50 + i * 48, r[0], 'b')); s.appendChild(V.t(516 + i * 10, 65 + i * 48, r[1], 'sm dim')); }); b.appendChild(s);
  });

  /* ---------- 9 formats ---------- */
  V.fig('bytes', function (b) {
    var s = V.svg(760, 268), R = [['safetensors', [['8 B', 44, 'f4', 'length'], ['JSON header', 120, 't4', 'names, types, shapes, offsets'], ['tensor bytes, back to back', 546, 't1', 'ready to map straight into memory']]], ['GGUF', [['GGUF', 54, 'f4', 'magic'], ['key-value metadata', 170, 't4', 'architecture, tokenizer, chat template'], ['tensor list', 100, 't2', 'type per tensor'], ['aligned quantized blocks', 386, 't1', 'scales sit beside their weights']]], ['ONNX', [['graph', 250, 't2', 'nodes, inputs, outputs, opset'], ['initialisers', 460, 't1', 'weights, or a pointer to a side file over 2 GB']]]];
    R.forEach(function (r, i) { var y = 28 + i * 86, x = 10; s.appendChild(V.t(10, y - 8, r[0], 'b lg')); r[1].forEach(function (c) { s.appendChild(V.rect(x, y, c[1], 34, c[2])); s.appendChild(V.t(x + c[1] / 2, y + 22, c[0], 'm' + (c[2][0] === 'f' ? ' b on-c' : ''))); s.appendChild(V.t(x, y + 50, c[3], 'sm dim')); x += c[1] + 10; }); }); b.appendChild(s);
  });
  V.lab('pack', {
    title: 'Two weights in one byte', ask: 'Type a few weights. They are scaled, rounded to 4 bits, and packed in pairs.',
    controls: [{ k: 'w', label: 'Weights', type: 'text', v: '0.31 -0.12 0.05 -0.44 0.27 0.08 -0.2 0.4' }],
    draw: function (st, el, say) {
      var w = st.w.split(/[\s,]+/).map(Number).filter(function (x) { return isFinite(x); }).slice(0, 8); if (!w.length) { say('Type some numbers.'); return; } var mx = Math.max.apply(null, w.map(Math.abs)) || 1, sc = mx / 7, q = C.quant(w, sc, 7), by = C.pack(q), s = V.svg(760, 176), cw = 90;
      w.forEach(function (v, i) { var x = 40 + i * cw; s.appendChild(V.t(x + 38, 20, F(v, 3), 'm mo')); s.appendChild(V.rect(x, 34, 76, 30, 't1')); s.appendChild(V.t(x + 38, 54, String(q[i]), 'm b')); s.appendChild(V.t(x + 38, 80, ((q[i] & 15).toString(2)).padStart(4, '0'), 'm mo sm')); s.appendChild(V.t(x + 38, 170, F(q[i] * sc, 3), 'm mo dim')); });
      by.forEach(function (v, i) { var x = 40 + i * 2 * cw; s.appendChild(V.rect(x, 92, 166, 34, 'f5')); s.appendChild(V.t(x + 83, 114, '0x' + v.toString(16).toUpperCase().padStart(2, '0'), 'm b mo on-c')); }); s.appendChild(V.t(40, 150, 'read back:', 'sm dim')); el.appendChild(s);
      var e = Math.max.apply(null, w.map(function (v, i) { return Math.abs(v - q[i] * sc); })); say('<p>Scale <b>' + F(sc, 4) + '</b>. ' + by.length + ' bytes instead of ' + w.length * 2 + ', plus the scale. Largest error <b>' + F(e, 4) + '</b>, never more than half the scale.</p><p>Here the first weight sits in the low half of the byte. Another tool may put it in the high half, and the file will load perfectly and talk nonsense.</p>');
    }
  });

  /* ---------- 10 quantize ---------- */
  V.lab('clip', {
    title: 'Where to cut the tail', ask: 'Activations have rare, huge values. Slide the clipping point and balance two kinds of error.',
    controls: [{ k: 'c', label: 'Clip at', min: 1, max: 20, step: .25, v: 14, f: function (v) { return F(v, 1); } }, { k: 'b', label: 'Bits', type: 'seg', opts: [['4', '4'], ['8', '8']], v: '4' }, { k: 'o', label: 'Largest outlier', min: 4, max: 20, v: 14 }],
    draw: function (st, el, say) {
      var r = V.rng(11), X = []; for (var i = 0; i < 4000; i++) { var g = Math.sqrt(-2 * Math.log(r() + 1e-12)) * Math.cos(6.2832 * r()); X.push(g); } for (i = 0; i < 3; i++) X[i] = st.o * (i % 2 ? -1 : 1) * (1 - i * .05);
      function errAt(c) { var L = Math.pow(2, +st.b - 1) - 1, sc = c / L, ro = 0, cl = 0; X.forEach(function (x) { var q = Math.max(-L, Math.min(L, Math.round(x / sc))) * sc, e = (x - q) * (x - q); if (Math.abs(x) > c) cl += e; else ro += e; }); return { r: ro / X.length, c: cl / X.length }; }
      var d = []; for (var c = 1; c <= 20; c += .25) { var e = errAt(c); d.push([c, e.r, e.c, e.r + e.c]); } var best = d.reduce(function (a, b) { return b[3] < a[3] ? b : a; }), now = errAt(st.c), top = Math.max.apply(null, d.map(function (q) { return q[3]; })), lo = Math.max(1e-5, Math.min.apply(null, d.map(function (q) { return q[3]; })) / 4), sx = V.lin(1, 20, 60, 740), sy0 = V.log(lo, top * 1.2, 220, 26), sy = function (v) { return Math.min(220, sy0(Math.max(v, lo))); }, s = V.svg(760, 262);
      s.appendChild(V.g(0, 0, V.axes({ x: 60, y: 26, w: 680, h: 194, sx: sx, sy: sy, xt: [1, 5, 10, 15, 20], yt: [], xl: 'clipping point (in standard deviations)', yl: 'squared error, log scale' }))); s.appendChild(V.path(V.poly(d.map(function (q) { return [sx(q[0]), sy(q[1])]; })), 's1')); s.appendChild(V.path(V.poly(d.map(function (q) { return [sx(q[0]), sy(q[2])]; })), 's4')); s.appendChild(V.path(V.poly(d.map(function (q) { return [sx(q[0]), sy(q[3])]; })), 's5')); s.appendChild(V.line(sx(st.c), 26, sx(st.c), 220, 'ln dash')); s.appendChild(V.dot(sx(st.c), sy(now.r + now.c), 5, 'f5')); s.appendChild(V.g(0, 0, key(330, 16, [['f1', 'rounding'], ['f4', 'clipping'], ['f5', 'both together']]))); el.appendChild(s);
      say('<p>Error now <b>' + F(now.r + now.c, 4) + '</b>. The best single cut for this data is at <b>' + F(best[0], 1) + '</b>, with error ' + F(best[3], 4) + '.</p><p>' + (st.b === '4' ? 'With only 15 levels, stretching to reach three outliers in 4,000 leaves almost none for everything else.' : 'With 255 levels there is far more room, which is why 8-bit activations are routine and 4-bit ones are not.') + '</p>');
    }
  });
  V.fig('stations', function (b) {
    var s = V.svg(760, 172), R = [['Baseline', 'score the', 'original'], ['Quantize', 'choose bits,', 'calibrate'], ['Inspect', 'load it back,', 'check config'], ['Score', 'same tests,', 'same prompts'], ['Load-test', 'real lengths,', 'real rates'], ['Canary', '1% of traffic,', 'then more']];
    s.appendChild(V.line(60, 60, 700, 60, 's5', { style: 'stroke-width:7' })); R.forEach(function (r, i) { var x = 60 + i * 128; s.appendChild(V.dot(x, 60, 13, 'bx')); s.appendChild(V.t(x, 65, String(i + 1), 'm b')); s.appendChild(V.t(x, 34, r[0], 'm b')); s.appendChild(V.t(x, 94, r[1], 'm sm dim')); s.appendChild(V.t(x, 108, r[2], 'm sm dim')); }); s.appendChild(V.path('M444 118V146H188V118', 'ln dash')); s.appendChild(V.t(316, 162, 'score dropped: keep more layers at full precision and go again', 'm sm')); b.appendChild(s);
  });

  /* ---------- 11 hardware ---------- */
  var HW = [['Groq 3 LPU', .5, 150, 4, 1, 0], ['Cerebras WSE-3', 44, 21000, 4, -1, 0], ['H100', 80, 3.35, 3, 1, 14], ['B200', 180, 8, 3, 1, 14], ['B300', 288, 8, 3, 1, 14], ['Rubin', 288, 19.2, 3, -1, 0], ['MI355X', 288, 8, 5, 0, 0], ['MI455X', 432, 23.3, 5, 1, 0], ['TPU 8i', 288, 8.6, 1, 0, 0], ['Trainium3', 144, 4.9, 2, -1, 0], ['M5 Max', 128, .614, 6, 1, 0], ['Jetson T5000', 128, .273, 6, 1, 0], ['Phone', 12, .077, 6, 1, 0]];
  V.fig('memmap', function (b) {
    var s = V.svg(760, 400), sx = V.log(.3, 2500, 60, 740), sy = V.log(.04, 40000, 350, 22);
    s.appendChild(V.g(0, 0, V.axes({ x: 60, y: 22, w: 680, h: 328, sx: sx, sy: sy, xt: [.5, 5, 50, 500], yt: [.1, 1, 10, 100, 1000, 10000], xl: 'memory on the package, GB', yl: 'bandwidth, TB/s', yf: V.si })));
    [[1, '1 full read a second'], [100, '100'], [10000, '10,000']].forEach(function (r) { var p = []; for (var x = .3; x <= 2400; x *= 1.3) { var y = r[0] * x / 1000; if (y > .04 && y < 40000) p.push([sx(x), sy(y)]); } s.appendChild(V.path(V.poly(p), 'gr dash', { style: 'stroke-width:1.4' })); var q = p[Math.floor(p.length * (r[0] === 1 ? .8 : .08))]; s.appendChild(V.t(q[0] + 4, q[1] - 6, r[1], 'xs dim')); });
    HW.forEach(function (h) { if (h[0] === 'MI355X') return; var x = sx(h[1]), y = sy(h[2]); s.appendChild(V.dot(x, y, 6, 'f' + h[3])); var lab = h[0] === 'B300' ? 'B300, MI355X, TPU 8i' : h[0]; if (h[0] === 'TPU 8i') return; var left = /Cerebras|Rubin|H100|B200/.test(h[0]); s.appendChild(V.t(x + (left ? -10 : 10), y + (h[0] === 'Trainium3' ? 14 : 4), lab, (left ? 'e' : '') + ' sm b')); }); b.appendChild(s);
  });
  V.lab('fit', {
    title: 'How many chips?', ask: 'Pick a model and how many people it must hold at once.',
    controls: [{ k: 'm', label: 'Model', type: 'seg', opts: MO, v: 'l70' }, { k: 'w', label: 'Weights', type: 'seg', opts: BI, v: 'fp8' }, { k: 'b', label: 'Conversations at once', min: 1, max: 256, v: 64 }, { k: 'x', label: 'Tokens each', min: 1000, max: 64000, step: 1000, v: 8000 }],
    draw: function (st, el, say) {
      var m = C.models[st.m], bt = C.bits[st.w], s = V.svg(760, 214), need = 0;
      CH.forEach(function (k, i) { var c = C.chips[k[0]], f = C.fits(m, bt, c, st.b, st.x, 1), n = Math.max(1, Math.ceil(f.need / (c.mem * .9))), t = C.stepMs(m, bt, c, st.b, st.x, n); need = f.need; var y = 26 + i * 46, w = Math.min(24, 380 / n - 3); s.appendChild(V.t(10, y + 18, c.name, 'b')); for (var j = 0; j < Math.min(n, 60); j++) { var x = 150 + j * (Math.max(3, w) + 3); s.appendChild(V.rect(x, y, Math.max(3, w), 28, 'sk')); var fill = Math.min(1, (f.need - j * c.mem * .9) / (c.mem * .9)); s.appendChild(V.rect(x, y + 28 * (1 - fill), Math.max(3, w), 28 * fill, 'f' + (i + 1))); } s.appendChild(V.t(600, y + 18, n + (n > 1 ? ' chips' : ' chip'), 'e b')); s.appendChild(V.t(750, y + 18, F(1000 / t.ms, 0) + ' tok/s each', 'e mo sm')); });
      s.appendChild(V.t(750, 14, 'ceiling per person', 'e sm dim')); el.appendChild(s);
      say('<p>You need <b>' + F(need, 0) + ' GB</b>: ' + F(C.weightGB(m, bt), 0) + ' for the weights and ' + F(st.b * st.x * C.kvPerToken(m) / 1e9, 0) + ' for the conversations.</p><p>The speed is a ceiling that ignores the cost of talking between chips. In practice engines split a model over 2, 4 or 8, so 3 becomes 4.</p>');
    }
  });

  /* ---------- 12 edge ---------- */
  V.lab('pocket', {
    title: 'How fast can it talk in your pocket?', ask: 'With one user, speed is close to memory bandwidth divided by model size.',
    controls: [{ k: 'p', label: 'Parameters (billions)', min: .5, max: 32, step: .5, v: 4, f: function (v) { return F(v, 1) + 'B'; } }, { k: 'b', label: 'Bits per weight', min: 2, max: 16, step: .5, v: 4.5, f: function (v) { return F(v, 1); } }],
    draw: function (st, el, say) {
      var D = [['Phone, LPDDR5X', 77, 12, 6], ['Laptop, two-channel', 120, 32, 6], ['Jetson T5000', 273, 128, 3], ['Apple M5 Max', 614, 128, 6], ['Desktop GPU, 32 GB', 1792, 32, 3]], gb = st.p * st.b / 8, s = V.svg(760, 218), sx = V.log(1, 1000, 190, 700);
      [1, 10, 100, 1000].forEach(function (v) { s.appendChild(V.line(sx(v), 16, sx(v), 186, 'gr')); s.appendChild(V.t(sx(v), 202, F(v, 0), 'm sm dim')); }); s.appendChild(V.t(740, 214, 'tokens per second, at most', 'e sm')); s.appendChild(V.line(sx(5), 10, sx(5), 186, 'ln dash')); s.appendChild(V.t(sx(5), 10, 'reading speed', 'm xs dim'));
      D.forEach(function (d, i) { var y = 22 + i * 33, ok = gb < d[2] * .7, v = Math.min(1000, Math.max(1, d[1] / gb)); s.appendChild(V.t(182, y + 16, d[0], 'e')); if (ok) { s.appendChild(V.rect(190, y, sx(v) - 190, 24, 'f' + d[3])); s.appendChild(V.t(sx(v) + 6, y + 16, F(d[1] / gb, d[1] / gb < 10 ? 1 : 0), 'b')); } else s.appendChild(V.t(198, y + 16, 'does not fit in ' + d[2] + ' GB', 'dim')); }); el.appendChild(s);
      say('<p>The model file is about <b>' + F(gb, 1) + ' GB</b>. Halving the bits halves the file and doubles the ceiling.</p><p>A model may use 70% of memory here; the rest belongs to the system and the cache. Phones also slow down after a minute or two as they warm up.</p>');
    }
  });

  /* ---------- 13 serving ---------- */
  V.lab('queue', {
    title: 'Why nobody runs at 95%', ask: 'Average waiting time in a queue served by several identical replicas.',
    controls: [{ k: 'r', label: 'How busy', min: .3, max: .98, step: .01, v: .8, f: function (v) { return F(v * 100, 0) + '%'; } }, { k: 'n', label: 'Replicas', min: 1, max: 32, v: 2 }],
    draw: function (st, el, say) {
      var s = V.svg(760, 272), sx = V.lin(.3, 1, 60, 740), sy = V.lin(0, 5, 230, 24); s.appendChild(V.g(0, 0, V.axes({ x: 60, y: 24, w: 680, h: 206, sx: sx, sy: sy, xt: [.3, .5, .7, .9, 1], yt: [0, 1, 2, 3, 4, 5], xl: 'how busy the replicas are', yl: 'wait, in units of one request’s service time', xf: function (v) { return F(v * 100, 0) + '%'; } })));
      [[1, 's4'], [8, 's2'], [st.n, 's5']].forEach(function (q, i) { var p = []; for (var r = .3; r < .996; r += .005) { var w = C.erlangC(q[0], r).w; if (w <= 5) p.push([sx(r), sy(w)]); } s.appendChild(V.path(V.poly(p), q[1])); if (i < 2 && q[0] !== st.n) { var l = p[p.length - 1]; s.appendChild(V.t(l[0] - 8, 40 + i * 0, q[0] + (q[0] > 1 ? ' replicas' : ' replica'), 'e sm dim')); } }); var z = C.erlangC(st.n, st.r); s.appendChild(V.line(sx(st.r), 24, sx(st.r), 230, 'ln dash')); s.appendChild(V.dot(sx(st.r), Math.max(24, sy(z.w)), 5, 'f5')); el.appendChild(s);
      say('<p>With <b>' + st.n + '</b> replica' + (st.n > 1 ? 's' : '') + ' at <b>' + F(st.r * 100, 0) + '%</b>, ' + F(z.p * 100, 0) + '% of requests wait, and the average wait is <b>' + F(z.w) + '</b> service times.</p><p>A textbook queue (random arrivals, exponential service). Engines that batch are gentler than this until their memory fills, then behave just like it.</p>');
    }
  });
  V.fig('routing', function (b) {
    var s = V.svg(760, 236); function panel(x, title, good) { s.appendChild(V.t(x, 18, title, 'b lg')); s.appendChild(V.rect(x, 92, 70, 48, 'yl')); s.appendChild(V.t(x + 35, 120, 'router', 'm b yk')); [['A', 1], ['B', 2], ['C', 5]].forEach(function (r, i) { var y = 34 + i * 66; s.appendChild(V.rect(x + 210, y, 140, 50, 'pn')); s.appendChild(V.t(x + 220, y + 18, 'replica ' + (i + 1), 'sm dim')); var held = good ? [i] : [0, 1, 2]; held.forEach(function (h, j) { s.appendChild(V.rect(x + 220 + j * 42, y + 24, 36, 18, 'f' + [1, 2, 5][h])); s.appendChild(V.t(x + 238 + j * 42, y + 37, 'doc ' + 'ABC'[h], 'm xs b on-c')); }); (good ? [i] : [0, 1, 2]).forEach(function (h, j) { s.appendChild(V.path('M' + (x + 70) + ' ' + (108 + h * 8) + 'C' + (x + 140) + ' ' + (108 + h * 8) + ' ' + (x + 140) + ' ' + (y + 14 + j * 11) + ' ' + (x + 208) + ' ' + (y + 14 + j * 11), 's' + [1, 2, 5][h])); }); }); }
    panel(10, 'Round robin', false); panel(400, 'Prefix-aware', true); b.appendChild(s);
  });

  /* ---------- 14 disaggregation ---------- */
  V.fig('disagg', function (b) {
    var s = V.svg(760, 190); s.appendChild(V.rect(10, 52, 90, 60, 'yl')); s.appendChild(V.t(55, 86, 'router', 'm b yk')); s.appendChild(V.rect(160, 34, 190, 96, 'f1')); s.appendChild(V.t(176, 62, 'Prefill pool', 'b lg on-c')); s.appendChild(V.t(176, 84, 'busy with arithmetic', 'on-c')); s.appendChild(V.t(176, 104, 'goal: first token soon', 'on-c')); s.appendChild(V.rect(490, 34, 260, 96, 'f5')); s.appendChild(V.t(506, 62, 'Decode pool', 'b lg on-c')); s.appendChild(V.t(506, 84, 'busy reading memory', 'on-c')); s.appendChild(V.t(506, 104, 'goal: steady tokens after that', 'on-c'));
    s.appendChild(V.arrow(102, 82, 156, 82)); s.appendChild(V.arrow(352, 82, 486, 82)); s.appendChild(V.t(420, 70, 'KV cache', 'm b')); s.appendChild(V.t(420, 100, 'NVLink or RDMA', 'm sm dim')); s.appendChild(V.path('M620 132V164H55V116', 'ln')); s.appendChild(V.arrow(55, 130, 55, 114)); s.appendChild(V.t(340, 182, 'tokens go back to the person as they are made', 'm sm dim')); b.appendChild(s);
  });
  V.lab('kvmove', {
    title: 'Is the hand-over worth it?', ask: 'After prefill, the whole cache crosses a wire. Compare the crossing with the prefill itself.',
    controls: [{ k: 'm', label: 'Model', type: 'seg', opts: MO, v: 'l70' }, { k: 'p', label: 'Prompt tokens', min: 500, max: 64000, step: 500, v: 8000 }, { k: 'n', label: 'Link', type: 'seg', opts: [['25', '25 Gb/s'], ['100', '100'], ['400', '400'], ['800', '800'], ['14400', 'NVLink 5']], v: '400' }],
    draw: function (st, el, say) {
      var m = C.models[st.m], n = { l8: 1, l70: 2, l405: 4 }[st.m], pre = C.prefillMs(m, st.p, C.chips.b200, n), mv = C.kvMoveMs(m, st.p, +st.n), step = C.stepMs(m, 8, C.chips.b200, 32, st.p, n).ms, mx = Math.max(pre, mv), x = V.lin(0, mx, 150, 660), s = V.svg(760, 134);
      [['Prefill', pre, 'f1'], ['Moving the cache', mv, 'f4'], ['One decode step', step, 'f5']].forEach(function (r, i) { var y = 10 + i * 40; s.appendChild(V.t(142, y + 19, r[0], 'e')); s.appendChild(V.rect(150, y, Math.max(2, Math.min(600, x(r[1]) - 150)), 28, r[2])); s.appendChild(V.t(Math.min(690, x(r[1])) + 8, y + 19, ms(r[1]), 'b')); }); el.appendChild(s);
      say('<p>The cache is <b>' + F(st.p * C.kvPerToken(m) / 1e9) + ' GB</b>. Moving it adds <b>' + F(mv / pre * 100, 0) + '%</b> to the time of the prefill' + (mv > pre ? '. <b>On this link it would be quicker to compute it again.</b>' : '.') + '</p><p>' + n + ' × B200 at 8 bits, prefill at half of peak. Real systems send layer by layer while prefill is still running, which hides much of this.</p>');
    }
  });

  /* ---------- 15 measuring ---------- */
  V.lab('tails', {
    title: 'The average is hiding someone', ask: '400 requests. Most are quick. A few met a queue.',
    controls: [{ k: 'q', label: 'Requests that hit a queue', min: 0, max: 15, v: 4, f: function (v) { return v + '%'; } }, { k: 'd', label: 'How long the queue adds', min: 1, max: 10, step: .5, v: 6, f: function (v) { return F(v, 1) + ' s'; } }],
    draw: function (st, el, say) {
      var r = V.rng(21), X = []; for (var i = 0; i < 400; i++) { var g = Math.sqrt(-2 * Math.log(r() + 1e-9)) * Math.cos(6.2832 * r()), u = r(), v = .4 * Math.exp(.32 * g); X.push(v + (i < st.q * 4 ? st.d * (.5 + u) : 0)); } X.sort(function (a, b) { return a - b; }); var mean = X.reduce(function (a, b) { return a + b; }) / 400, p = function (q) { return X[Math.min(399, Math.floor(q * 400))]; }, mx = 16, sx = V.lin(0, mx, 40, 740), bins = {}, s = V.svg(760, 190);
      X.forEach(function (v) { var k = Math.min(174, Math.floor(sx(v) / 4)); bins[k] = (bins[k] || 0) + 1; var n = bins[k]; if (n < 34) s.appendChild(V.rect(k * 4, 150 - n * 3.6, 3.2, 3, v > p(.95) ? 'f5' : 'f1')); }); s.appendChild(V.line(40, 152, 740, 152, 'ax')); [0, 4, 8, 12, 16].forEach(function (v) { s.appendChild(V.t(sx(v), 168, v + ' s', 'm sm dim')); });
      [[p(.5), 'median', 14], [mean, 'mean', 30], [p(.95), 'p95', 46], [p(.99), 'p99', 62]].forEach(function (q) { var x = sx(Math.min(mx, q[0])); s.appendChild(V.line(x, q[2] - 4, x, 152, 'ln dash')); s.appendChild(V.t(x + 5, q[2], q[1] + ' ' + F(q[0]) + ' s', 'sm b')); }); el.appendChild(s);
      say('<p>Median <b>' + F(p(.5)) + ' s</b>, mean ' + F(mean) + ' s, p95 ' + F(p(.95)) + ' s, p99 <b>' + F(p(.99)) + ' s</b>. An agent that makes 20 calls has a <b>' + F((1 - Math.pow(.99, 20)) * 100, 0) + '%</b> chance of meeting the slowest 1% at least once.</p>');
    }
  });
  V.lab('cost', {
    title: 'What does a million tokens cost?', ask: 'Rent divided by output. The third slider is the one people forget.',
    controls: [{ k: 'h', label: 'Price per chip-hour', min: 1, max: 12, step: .25, v: 4, f: function (v) { return '$' + F(v, 2); } }, { k: 't', label: 'Tokens a second when full', min: 100, max: 20000, step: 100, v: 4000 }, { k: 'u', label: 'Share of the day it is full', min: .05, max: 1, step: .05, v: .4, f: function (v) { return F(v * 100, 0) + '%'; } }],
    draw: function (st, el, say) {
      var s = V.svg(760, 254), sx = V.lin(0, 1, 60, 740), f = function (u) { return C.perMillion(st.h, st.t * u); }, top = f(.05) , sy = V.lin(0, top, 212, 24), p = []; for (var u = .05; u <= 1.001; u += .01) p.push([sx(u), sy(f(u))]); s.appendChild(V.g(0, 0, V.axes({ x: 60, y: 24, w: 680, h: 188, sx: sx, sy: sy, xt: [.05, .25, .5, .75, 1], yt: [0, top / 2, top], xl: 'share of the day it is full', yl: 'dollars per million tokens', xf: function (v) { return F(v * 100, 0) + '%'; }, yf: function (v) { return '$' + F(v, 2); } }))); s.appendChild(V.path(V.poly(p), 's5')); s.appendChild(V.dot(sx(st.u), sy(f(st.u)), 6, 'f5')); s.appendChild(V.t(sx(st.u) + 12, sy(f(st.u)) - 8, '$' + F(f(st.u), 2), 'b lg')); el.appendChild(s);
      say('<p><b>$' + F(f(st.u), 2) + '</b> per million output tokens. Full all day it would be $' + F(f(1), 2) + '; the empty hours cost you the rest.</p><p>Chip rent only. Staff, storage, networking and failed requests are extra.</p>');
    }
  });
  V.fig('pareto', function (b) {
    var s = V.svg(760, 300), sx = V.log(20, 80, 60, 740), m = C.models.l70, sy = V.log(20, 3000, 250, 26);
    s.appendChild(V.g(0, 0, V.axes({ x: 60, y: 26, w: 680, h: 224, sx: sx, sy: sy, xt: [20, 30, 40, 50, 60, 80], yt: [100, 1000], xl: 'tokens a second for each person', yl: 'tokens a second for the chip' })));
    [['h100', 2, 's1', 'H100 × 2'], ['b200', 1, 's5', 'B200']].forEach(function (q) { var c = C.chips[q[0]], p = [], tag = []; for (var n = 1; n <= 256; n = Math.ceil(n * 1.25)) { if (C.fits(m, 8, c, n, 4000, q[1]).need > C.fits(m, 8, c, n, 4000, q[1]).have) break; var t = C.stepMs(m, 8, c, n, 4000, q[1]).ms * 1.6 + 2; p.push([sx(1000 / t), sy(n * 1000 / t / q[1])]); tag.push(n); } s.appendChild(V.path(V.poly(p), q[2])); p.forEach(function (z, i) { if (i % 3 === 0 || i === p.length - 1) { s.appendChild(V.dot(z[0], z[1], 3.5, 'f' + q[2][1])); if (q[0] === 'b200') s.appendChild(V.t(z[0] + 7, z[1] - 5, String(tag[i]), 'sm dim')); } }); s.appendChild(V.t(p[0][0] + 6, p[0][1] + 16, q[3], 'b sm')); });
    b.appendChild(s);
  });

  /* ---------- 16 runbook ---------- */
  var SY = {
    gib: ['It loads, and talks nonsense', [['Wrong chat template', 'Send the exact prompt from the model card. If that works, the template is the culprit.', 'Point the server at the tokenizer’s own template.'], ['Wrong packing or scale order', 'Compare one layer’s output with the unquantized model on the same input.', 'Re-export with the tool the engine documents.'], ['Stale kernel for this format', 'Try a different attention or quantization backend flag.', 'Upgrade the engine, then report the bug.']]],
    ttft: ['The first token is slow', [['A queue', 'Read the count of waiting requests.', 'Add replicas, or shed load sooner.'], ['Prefix cache never hits', 'Check the hit rate. Look for a timestamp near the top of the prompt.', 'Put fixed text first and changing text last.'], ['Long prompts blocking short ones', 'Split the first-token time by prompt length.', 'Chunked prefill, or a separate prefill pool.']]],
    itl: ['Tokens stutter', [['Big prefills between decode steps', 'Line up the stalls with arriving prompts.', 'Lower the token budget per step.'], ['Preemption', 'Look for a preemption counter in the metrics.', 'Lower the batch limit or free some cache memory.'], ['Slow streaming path', 'Time tokens at the engine and at the client.', 'Turn off response buffering in the proxy.']]],
    oom: ['Out of memory', [['Cache reserved for a huge context', 'Read the start-up log: how many tokens of cache?', 'Set the maximum length to what you really need.'], ['Another process on the chip', 'List processes with nvidia-smi or rocm-smi.', 'Give the engine a smaller memory share.'], ['Images or audio', 'See whether it fails only on media requests.', 'Limit media size and count per request.']]],
    slow: ['Low throughput, chip looks busy', [['“Utilisation” only means something ran', 'Look at power draw and at batch size, not the percentage.', 'Send more requests at once.'], ['A CPU bottleneck', 'Profile the process: is Python at 100% of a core?', 'Give it more cores; move tokenizing out.'], ['No fast kernel for this format', 'Compare with the 16-bit model at batch size 1.', 'Choose a format the engine has a native kernel for.']]]
  };
  V.lab('triage', {
    title: 'What is wrong with it?', ask: 'Start from the symptom. Check the causes in this order.',
    controls: [{ k: 's', label: 'Symptom', type: 'seg', opts: Object.keys(SY).map(function (k) { return [k, SY[k][0]]; }), v: 'ttft' }],
    draw: function (st, el, say) { el.appendChild(V.h('div', { class: 'tw', html: '<table><thead><tr><th></th><th>Likely cause</th><th>How to tell</th><th>What to do</th></tr></thead><tbody>' + SY[st.s][1].map(function (r, i) { return '<tr><td>' + (i + 1) + '</td><td><b>' + r[0] + '</b></td><td>' + r[1] + '</td><td>' + r[2] + '</td></tr>'; }).join('') + '</tbody></table>' })); say(''); }
  });

  /* ---------- 17 companies ---------- */
  V.fig('who', function (b) {
    var fl = ['Chips', 'Kernels, compilers', 'Engine', 'Serving', 'Sells tokens'], R = [['NVIDIA', [1, 1, 1, 1, 1]], ['AMD', [1, 1, 0, 0, 0]], ['Google', [1, 1, 1, 1, 1]], ['Amazon', [1, 1, 0, 1, 1]], ['Microsoft', [1, 1, 1, 1, 1]], ['Intel', [1, 1, 1, 0, 0]], ['Apple', [1, 1, 1, 0, 0]], ['Qualcomm', [1, 1, 1, 0, 0]], ['Meta', [1, 1, 1, 0, 0]], ['Hugging Face', [0, 0, 1, 1, 1]], ['Red Hat', [0, 0, 1, 1, 0]], ['Together, Fireworks, Baseten', [0, 1, 1, 1, 1]], ['Groq, Cerebras', [1, 1, 1, 1, 1]]], s = V.svg(760, 30 + R.length * 28 + 10);
    fl.forEach(function (f, i) { s.appendChild(V.t(270 + i * 112, 16, f, 'm b sm')); }); R.forEach(function (r, j) { var y = 42 + j * 28; s.appendChild(V.t(200, y + 4, r[0], 'e b')); var on = r[1].map(function (v, i) { return v ? i : -1; }).filter(function (i) { return i >= 0; }); s.appendChild(V.line(214, y, 740, y, 'gr')); for (var i = 0; i < on.length - 1; i++) if (on[i + 1] === on[i] + 1) s.appendChild(V.line(270 + on[i] * 112, y, 270 + on[i + 1] * 112, y, 's' + (j % 6 + 1), { style: 'stroke-width:6' })); on.forEach(function (i) { s.appendChild(V.dot(270 + i * 112, y, 8, 'f' + (j % 6 + 1))); }); }); b.appendChild(s);
  });
})();
