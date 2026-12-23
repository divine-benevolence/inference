/* The Big Picture: a cutaway of a terminal with seven floors. One question goes down on the left, its answer comes up on the right. */
(function () {
  'use strict';
  var FY = { 6: 150, 5: 320, 4: 490, 3: 800, 2: 960, 1: 1120, 0: 1270 }, FH = { 6: 160, 5: 160, 4: 300, 3: 150, 2: 150, 1: 140, 0: 220 }, NM = { 6: 'Gateway', 5: 'Serving', 4: 'Engine', 3: 'Runtime', 2: 'Compiler and kernels', 1: 'Driver', 0: 'Silicon' };
  function person(x, y, c, k) { k = k || 1; return V.g(x, y, [V.dot(0, -30 * k, 8 * k, c), V.path('M' + -10 * k + ' 0V' + -12 * k + 'Q' + -10 * k + ' ' + -20 * k + ' 0 ' + -20 * k + 'Q' + 10 * k + ' ' + -20 * k + ' ' + 10 * k + ' ' + -12 * k + 'V0Z', c)]); }
  function bag(x, y, w, c, t) { return [V.rect(x, y, w, 24, c, { rx: 3 }), V.t(x + w / 2, y + 16, t, 'm b sm on-c')]; }
  function draw(svg) {
    function G(id, kids) { svg.appendChild(V.s('g', { id: id }, kids)); }
    var i, k = [];
    /* street */
    k = [V.rect(0, 0, 1200, 150, 'bgsky'), V.line(0, 148, 1200, 148, 'ln', { style: 'stroke-width:4' })];
    for (i = 0; i < 9; i++) k.push(V.rect(620 + i * 62, 92 - (i * 37 % 46), 48, 56 + (i * 37 % 46), 'sk'));
    k.push(person(180, 146, 'f5', 1.4)); k.push(V.rect(226, 34, 300, 52, 'pn', { rx: 10 })); k.push(V.path('M240 86l-22 20l44 -20z', 'pn')); k.push(V.t(242, 66, 'Can I bring my cello?', 'lg b')); G('street', k);
    /* building shell */
    k = []; for (var f = 6; f >= 0; f--) { k.push(V.rect(130, FY[f], 940, FH[f], f === 0 ? 'sk' : 'pn')); k.push(V.rect(130, FY[f], 46, 46, 'yl')); k.push(V.t(153, FY[f] + 33, String(f), 'm b xl yk')); k.push(V.t(190, FY[f] + 28, NM[f], 'b lg')); } G('shell', k);
    /* lifts */
    k = [V.rect(40, 148, 80, 1342, 'sk')]; for (i = 0; i < 13; i++) k.push(V.path('M64 ' + (196 + i * 100) + 'l16 16l16 -16', 's5')); k.push(V.t(80, 180, 'IN', 'm b')); G('down', k);
    k = [V.rect(1080, 148, 80, 1342, 'sk')]; for (i = 0; i < 13; i++) k.push(V.path('M1104 ' + (222 + i * 100) + 'l16 -16l16 16', 's2')); k.push(V.t(1120, 180, 'OUT', 'm b')); G('up', k);
    /* 6 gateway */
    k = []; for (i = 0; i < 3; i++) { k.push(V.rect(420 + i * 130, 226, 90, 84, 'sk')); k.push(V.rect(420 + i * 130, 212, 90, 16, 'fi')); k.push(person(465 + i * 130, 308, 'f' + [5, 1, 6][i])); } k.push(V.t(420, 200, 'key valid?', 'dim')); k.push(V.t(550, 200, 'under the limit?', 'dim')); k.push(V.t(680, 200, 'which model?', 'dim')); G('gate', k);
    /* 5 serving */
    k = [V.rect(360, 372, 150, 90, 'yl'), V.t(435, 412, 'which copy', 'm b yk'), V.t(435, 430, 'knows this text?', 'm b yk')]; for (i = 0; i < 3; i++) { var x = 650 + i * 134; k.push(V.rect(x, 372, 120, 90, i === 1 ? 't5' : 'sk')); k.push(V.t(x + 10, 394, 'copy ' + (i + 1), 'b')); k.push(V.t(x + 10, 414, ['nearly full', 'has your file', 'idle'][i], 'sm')); k.push(V.rect(x + 10, 430, 100, 14, 'pn')); k.push(V.rect(x + 10, 430, [92, 46, 8][i], 14, 'f' + [4, 5, 3][i])); } k.push(V.path('M512 417C580 417 580 350 640 350H840V368', 's5')); G('serve', k);
    /* 4 engine: train and lockers */
    k = [V.path('M250 640H770A56 56 0 0 1 770 752H250A56 56 0 0 1 250 640Z', 'rail')]; for (i = 0; i < 4; i++) { x = 270 + i * 128; k.push(V.rect(x, 588, 116, 62, 'bx', { rx: 9 })); k.push(V.rect(x + 9, 598, 98, 26, 'sk')); k.push(person(x + 34, 624, 'f' + [5, 1, 2, 6][i], .62)); if (i !== 2) k.push(person(x + 80, 624, 'f' + [4, 3, 1, 5][i], .62)); k.push(V.dot(x + 26, 652, 7, 'fi')); k.push(V.dot(x + 90, 652, 7, 'fi')); } k.push(V.t(510, 702, 'one lap = one more word for everyone aboard', 'm')); G('train', k);
    k = []; ['Can', 'I', 'bring', 'my', 'cello', '?'].forEach(function (w, i) { k = k.concat(bag(276 + i * 78, 546, 70, 'f5', w)); }); G('board', k);
    k = [V.t(872, 520, 'Notebook (KV cache)', 'b')]; for (i = 0; i < 40; i++) k.push(V.rect(872 + i % 8 * 23, 534 + Math.floor(i / 8) * 34, 20, 30, i < 6 ? 'f5' : i < 19 ? 't1' : i < 29 ? 't2' : 'sk')); k.push(V.t(872, 726, 'one page set for each word', 'sm dim')); k.push(V.t(872, 742, 'already read', 'sm dim')); G('notes', k);
    /* 3 runtime */
    k = []; ['embed', 'attend', 'add', 'mix', 'add', 'score'].forEach(function (o, i) { k.push(V.rect(350 + i * 112, 856, 92, 44, 't2')); k.push(V.t(396 + i * 112, 883, o, 'm b')); if (i < 5) k.push(V.arrow(443 + i * 112, 878, 460 + i * 112, 878)); }); k.push(V.t(462, 926, 'the middle four repeat once for every layer', 'dim')); G('run', k);
    /* 2 compiler */
    k = [V.rect(350, 1010, 160, 70, 'sk')]; for (i = 0; i < 4; i++) k.push(V.rect(360 + i * 37, 1022, 32, 46, 't4')); k.push(V.arrow(520, 1045, 580, 1045)); k.push(V.t(550, 1034, 'fuse', 'm sm')); k.push(V.rect(590, 1010, 130, 70, 'f4')); k.push(V.t(655, 1050, 'one kernel', 'm b on-c')); k.push(V.t(745, 1040, 'cut to the shape of this chip,', '')); k.push(V.t(745, 1058, 'and no other', '')); k.push(V.t(350, 1098, 'four small steps', 'sm dim')); G('comp', k);
    /* 1 driver */
    k = [V.line(300, 1222, 1000, 1222, 'ln', { style: 'stroke-width:5' })]; for (i = 0; i < 14; i++) k.push(V.dot(312 + i * 52, 1232, 7, 'bx')); for (i = 0; i < 6; i++) { k.push(V.rect(330 + i * 112, 1184, 76, 34, 't1')); k.push(V.t(368 + i * 112, 1206, '0x' + (4096 + i * 512).toString(16), 'm mo sm')); } G('drive', k);
    /* 0 silicon */
    k = [V.rect(330, 1312, 620, 160, 'fi')]; for (i = 0; i < 4; i++) { x = i % 2 ? 842 : 346; var y = 1326 + Math.floor(i / 2) * 70; for (var q = 0; q < 4; q++) k.push(V.rect(x, y + q * 14, 92, 11, 'f1')); } for (i = 0; i < 126; i++) k.push(V.rect(522 + i % 18 * 13.2, 1336 + Math.floor(i / 18) * 16, 10.5, 12.5, i * 7 % 5 ? 'f5' : 'f4')); for (i = 0; i < 5; i++) { k.push(V.line(444, 1340 + i * 26, 514, 1340 + i * 26, 's1')); k.push(V.line(766, 1340 + i * 26, 836, 1340 + i * 26, 's1')); } k.push(V.t(346, 1300, 'memory', 'b')); k.push(V.t(640, 1300, 'multipliers', 'm b')); k.push(V.t(934, 1300, 'memory', 'e b')); G('chip', k);
    /* answer */
    k = [person(1010, 146, 'f5', 1.4), V.rect(720, 26, 256, 56, 'pn', { rx: 10 }), V.path('M960 82l24 20l-46 -20z', 'pn')]; ['Yes,', 'it', 'needs', 'its'].forEach(function (w, i) { k = k.concat(bag(732 + i * 60, 42, 54, 'f2', w)); }); k.push(V.t(760, 116, 'the rest is still being made', 'sm dim')); G('answer', k);
  }
  addEventListener('DOMContentLoaded', function () {
    var el = document.querySelector('.tour'); if (!el) return;
    V.tour(el, { w: 1200, h: 1500, draw: draw, stops: [{}, { box: [60, -40, 560, 420], on: ['street', 'down'] }, { box: [140, 130, 940, 480], on: ['gate', 'shell', 'down'] }, { box: [130, 290, 950, 400], on: ['serve', 'shell'] }, { box: [230, 480, 640, 330], on: ['board', 'train', 'shell'] }, { box: [620, 480, 480, 300], on: ['notes', 'board', 'shell'] }, { box: [150, 520, 930, 330], on: ['train', 'notes', 'shell'] }, { box: [130, 790, 960, 330], on: ['run', 'comp', 'shell'] }, { box: [280, 1100, 720, 400], on: ['drive', 'chip', 'shell'] }, { box: [560, -60, 640, 620], on: ['up', 'answer', 'street'] }, {}] });
  });
})();
