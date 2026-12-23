/* The arithmetic behind every lab on this site. Pure functions, tested by tools/test_core.js. */
(function (root) {
  'use strict';
  var C = {};

  /* Published architecture facts. params in billions; act = billions active per token (differs for MoE). */
  C.models = {
    l8:   { name: 'Llama 3.1 8B',  params: 8.03,  act: 8.03,  layers: 32, kv: 8, hd: 128 },
    l70:  { name: 'Llama 3.1 70B', params: 70.6,  act: 70.6,  layers: 80, kv: 8, hd: 128 },
    l405: { name: 'Llama 3.1 405B', params: 405.9, act: 405.9, layers: 126, kv: 8, hd: 128 }
  };
  /* mem GB, bw TB/s, fl = dense petaflops at FP8 */
  C.chips = {
    h100: { name: 'NVIDIA H100', mem: 80, bw: 3.35, fl: 1.98 },
    b200: { name: 'NVIDIA B200', mem: 180, bw: 8.0, fl: 4.5 },
    mi455: { name: 'AMD MI455X', mem: 432, bw: 23.3, fl: 20 },
    tr3: { name: 'AWS Trainium3', mem: 144, bw: 4.9, fl: 2.52 },
    m5max: { name: 'Apple M5 Max (40-core)', mem: 128, bw: 0.614, fl: 0 }
  };
  C.bits = { fp16: 16, fp8: 8, int4: 4.5 };   /* int4 with a 16-bit scale per 32 weights: 4 + 16/32 */

  C.kvPerToken = function (m, bytes) { return 2 * m.layers * m.kv * m.hd * (bytes || 2); };
  C.weightGB = function (m, bits) { return m.params * bits / 8; };
  /* Decode floor: every step reads the active weights once and each sequence's cache once. ms. */
  C.stepMs = function (m, bits, chip, batch, ctx, n) {
    n = n || 1; var w = m.act * 1e9 * bits / 8, kv = batch * ctx * C.kvPerToken(m, 2);
    var mem = (w + kv) / (chip.bw * 1e12 * n), cmp = chip.fl ? 2 * m.act * 1e9 * batch / (chip.fl * 1e15 * n * 0.5) : 0;
    return { ms: Math.max(mem, cmp) * 1e3, mem: mem * 1e3, cmp: cmp * 1e3 };
  };
  /* Prefill: 2 FLOPs per active parameter per prompt token, at a stated utilisation. ms. */
  C.prefillMs = function (m, prompt, chip, n, util) { return 2 * m.act * 1e9 * prompt / (chip.fl * 1e15 * (n || 1) * (util || 0.5)) * 1e3; };
  C.fits = function (m, bits, chip, batch, ctx, n) { var need = C.weightGB(m, bits) + batch * ctx * C.kvPerToken(m, 2) / 1e9; return { need: need, have: chip.mem * (n || 1) * 0.9 }; };

  /* Speculative decoding: expected tokens per verification, i.i.d. acceptance a, k drafts. */
  C.specTokens = function (a, k) { return a >= 1 ? k + 1 : (1 - Math.pow(a, k + 1)) / (1 - a); };
  C.specSpeed = function (a, k, cost) { return C.specTokens(a, k) / (1 + k * cost); };
  C.specBest = function (a, cost, kmax) { var b = 0, s = 1; for (var k = 1; k <= (kmax || 16); k++) { var v = C.specSpeed(a, k, cost); if (v > s) { s = v; b = k; } } return { k: b, s: s }; };

  /* Batching simulator. jobs: [{at, p (prompt chunks), out}]; slots; mode static | continuous | chunked.
     One unit = one decode step. A whole prompt prefilled in one go stalls the batch for p units. */
  C.batch = function (jobs, slots, mode) {
    var t = 0, q = jobs.map(function (j, i) { return { i: i, at: j.at, p: j.p, out: j.out, left: j.out, pre: j.p, seg: [], first: null, end: null }; }), run = [], done = 0, all = q.slice(), guard = 0, stall = 0, busy = 0;
    function waiting() { return q.filter(function (j) { return j.at <= t; }); }
    while (done < all.length && guard++ < 5000) {
      var w = waiting();
      if (mode === 'static') {
        if (!run.length) { if (!w.length) { t++; continue; } run = w.slice(0, slots); q = q.filter(function (j) { return run.indexOf(j) < 0; }); run.slots = run.length;
          var mp = Math.max.apply(null, run.map(function (j) { return j.p; })); run.forEach(function (j, s) { j.slot = s; j.seg.push(['p', t, t + mp]); j.pre = 0; }); t += mp; }
        run.forEach(function (j) { if (j.left > 0) { if (j.first == null) j.first = t + 1; j.seg.push(['d', t, t + 1]); busy++; j.left--; if (!j.left) { j.end = t + 1; done++; } } else j.seg.push(['i', t, t + 1]); });
        t++; if (run.every(function (j) { return j.left === 0; })) run = [];
      } else {
        while (run.length < slots && w.length) { var n = w.shift(); q.splice(q.indexOf(n), 1); var used = run.map(function (j) { return j.slot; }), s = 0; while (used.indexOf(s) > -1) s++; n.slot = s; run.push(n); }
        if (!run.length) { t++; continue; }
        var nw = run.filter(function (j) { return j.pre > 0; });
        if (mode === 'continuous' && nw.length) { var j0 = nw[0]; j0.seg.push(['p', t, t + j0.p]); run.forEach(function (j) { if (j !== j0 && j.pre === 0) { j.seg.push(['i', t, t + j0.p]); stall += j0.p; } }); t += j0.p; j0.pre = 0; continue; }
        if (nw.length) { nw[0].pre--; nw[0].seg.push(['p', t, t + 1]); }
        run.forEach(function (j) { if (j.pre > 0 || j === nw[0]) return; if (j.first == null) j.first = t + 1; j.seg.push(['d', t, t + 1]); busy++; j.left--; if (!j.left) { j.end = t + 1; done++; } });
        run = run.filter(function (j) { return j.left > 0; }); t++;
      }
    }
    var toks = all.reduce(function (a, j) { return a + j.out; }, 0), gap = 0;
    all.forEach(function (j) { var last = null; j.seg.forEach(function (s) { if (s[0] === 'd') { if (last != null) gap = Math.max(gap, s[1] - last); last = s[2]; } }); });
    return { jobs: all, t: t, toks: toks, util: busy / (t * slots), ttft: all.reduce(function (a, j) { return a + j.first - j.at; }, 0) / all.length, gap: gap };
  };

  /* Cache reservation: a slab per request at max length, or fixed blocks. */
  C.reserve = function (lens, max, block) { var used = 0, slab = 0, paged = 0; lens.forEach(function (l) { used += l; slab += max; paged += Math.ceil(l / block) * block; }); return { used: used, slab: slab, paged: paged }; };

  /* M/M/c waiting (Erlang C). rho = load per server. Returns mean wait in units of service time. */
  C.erlangC = function (c, rho) { if (rho >= 1) return { p: 1, w: Infinity }; var a = c * rho, term = 1, sum = 1; for (var i = 1; i < c; i++) { term *= a / i; sum += term; } term *= a / c; var pc = term / (1 - rho); var p = pc / (sum + pc); return { p: p, w: p / (c * (1 - rho)) }; };

  /* Dollars per million output tokens. */
  C.perMillion = function (usdHour, tokS) { return usdHour / (tokS * 3600) * 1e6; };
  /* Moving a prompt's cache between machines. ms */
  C.kvMoveMs = function (m, prompt, gbits) { return prompt * C.kvPerToken(m, 2) * 8 / (gbits * 1e9) * 1e3; };

  /* INT4 packing */
  C.pack = function (ws) { var b = []; for (var i = 0; i < ws.length; i += 2) b.push((ws[i] & 15) | ((ws[i + 1] || 0) & 15) << 4); return b; };
  C.unpack = function (bs) { var o = []; bs.forEach(function (b) { [b & 15, b >> 4].forEach(function (n) { o.push(n > 7 ? n - 16 : n); }); }); return o; };
  C.quant = function (xs, scale, lim) { return xs.map(function (x) { return Math.max(-lim - 1, Math.min(lim, Math.round(x / scale))); }); };

  /* Graph partition: ops with a support flag; returns runs and the number of device crossings. */
  C.partition = function (ops, ok) { var runs = []; ops.forEach(function (o) { var d = ok[o] ? 'npu' : 'cpu', l = runs[runs.length - 1]; if (l && l.d === d) l.ops.push(o); else runs.push({ d: d, ops: [o] }); }); return { runs: runs, cross: Math.max(0, runs.length - 1) }; };

  root.C = C;
  if (typeof module !== 'undefined') module.exports = C;
})(typeof window !== 'undefined' ? window : globalThis);
