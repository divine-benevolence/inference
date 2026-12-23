// The lab arithmetic, checked against numbers worked by hand and quoted in the chapters.
require('../assets/js/core.js'); const C = globalThis.C, a = require('assert'); let n = 0;
const near = (x, y, tol, m) => { n++; a.ok(Math.abs(x - y) <= tol, `${m}: ${x} vs ${y}`); };
const { l8, l70 } = C.models, { h100, b200 } = C.chips;
near(C.kvPerToken(l8), 131072, 0, '8B cache, 128 KiB a token'); near(C.kvPerToken(l70), 327680, 0, '70B cache, 320 KiB a token');
near(C.weightGB(l70, 16), 141.2, .01, '70B in 16 bits'); near(C.weightGB(l70, 4.5), 39.7, .1, '70B in 4 bits');
near(C.stepMs(l8, 8, h100, 1, 0).ms, 2.4, .01, '8B step on H100'); near(C.stepMs(l8, 8, h100, 1, 0).cmp, .0162, .001, 'its arithmetic');
near(C.prefillMs(l8, 2000, h100), 32.4, .1, '2,000-token prefill'); near(8000 * C.kvPerToken(l70) / 1e9, 2.62, .01, '8,000 tokens of 70B cache');
near(C.kvMoveMs(l70, 8000, 400), 52.4, .1, 'moving it at 400 Gb/s'); near(C.specTokens(.7, 5), 2.94, .01, 'expected tokens'); near(C.specTokens(1, 5), 6, 0, 'perfect guesses');
near(C.specSpeed(.7, 4, .08), 2.1, .01, 'speed-up at 4'); near(C.perMillion(4, 4000), .278, .001, 'cost when full'); near(C.perMillion(4, 1600), .694, .001, 'cost at 40%');
near(C.erlangC(1, .8).w, 4, 1e-9, 'M/M/1 wait is rho/(1-rho)'); near(C.erlangC(8, .8).w, .28, .02, 'eight servers'); near(C.erlangC(1, .5).p, .5, 1e-9, 'M/M/1 wait chance');
const w = [3, -7, 0, 7, -1, 5]; n++; a.deepStrictEqual(C.unpack(C.pack(w)), w);
const z = C.reserve([100, 17], 2048, 16); near(z.paged, 144, 0, 'blocks'); near(z.slab, 4096, 0, 'slab');
n++; a.strictEqual(C.partition(['a', 'b', 'a'], { a: 1 }).cross, 2);
const J = [{ at: 0, p: 1, out: 2 }, { at: 0, p: 1, out: 10 }, { at: 1, p: 6, out: 4 }, { at: 2, p: 1, out: 3 }], r = Object.fromEntries(['static', 'continuous', 'chunked'].map(k => [k, C.batch(J, 2, k)]));
for (const k in r) { near(r[k].toks, 19, 0, 'tokens ' + k); near(r[k].jobs.reduce((s, j) => s + j.seg.filter(g => g[0] === 'd').length, 0), 19, 0, 'every token drawn ' + k); r[k].jobs.forEach(j => { n++; a.ok(j.end >= j.first); }); }
n++; a.ok(r.continuous.t < r.static.t); n++; a.ok(r.chunked.gap < r.continuous.gap);
console.log(n + ' checks passed');
