/* The Interchange: every tool as a line, every floor of the stack as a stop. Data: _data/tools.yml and _data/pulse.json. */
(function () {
  'use strict';
  addEventListener('DOMContentLoaded', function () {
    var root = document.getElementById('ix'); if (!root) return; var D = JSON.parse(document.getElementById('ix-data').textContent), T = D.tools, P = D.pulse, st = { hw: '', fmt: '', sel: 'vllm' };
    var FL = ['Silicon', 'Driver', 'Compiler', 'Runtime', 'Engine', 'Serving', 'Gateway'], Z = [['dc', 'In the datacentre'], ['any', 'Almost anywhere'], ['local', 'On your desk'], ['edge', 'In your pocket and in machines']];
    var HW = [['', 'Any chip'], ['nv', 'NVIDIA'], ['amd', 'AMD'], ['intel', 'Intel'], ['tpu', 'TPU'], ['cpu', 'CPU'], ['apple', 'Apple'], ['phone', 'Phone'], ['mcu', 'Microcontroller']], FM = [['', 'Any file'], ['st', 'safetensors'], ['gguf', 'GGUF'], ['onnx', 'ONNX'], ['pte', '.pte'], ['tflite', '.tflite'], ['coreml', 'Core ML'], ['mlx', 'MLX']];
    var ctl = V.h('div', { class: 'ix-c' }), map = V.h('div', { class: 'map-x' }), det = V.h('div', { class: 'ix-d', 'aria-live': 'polite' }), say = V.h('p', { class: 'ix-s', 'aria-live': 'polite' });
    [['hw', 'My chip', HW], ['fmt', 'My file', FM]].forEach(function (c) { ctl.appendChild(V.h('div', {}, [V.h('span', { class: 'cl' }, c[1]), V.h('div', { class: 'seg', role: 'radiogroup', 'aria-label': c[1] }, c[2].map(function (o) { return V.h('button', { type: 'button', role: 'radio', 'data-k': c[0], 'data-x': o[0], on: { click: function () { st[c[0]] = o[0]; draw(); } } }, o[1]); }))])); });
    root.appendChild(ctl); root.appendChild(say); root.appendChild(map); root.appendChild(det);
    function name(l, k) { var f = l.filter(function (o) { return o[0] === k; })[0]; return f ? f[1] : k; }
    function ok(t) { return (!st.hw || t.hw.indexOf(st.hw) > -1) && (!st.fmt || t.fmt.indexOf(st.fmt) > -1); }
    function draw() {
      ctl.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-checked', String(st[b.dataset.k] === b.dataset.x)); });
      var rows = []; Z.forEach(function (z) { rows.push([z]); T.filter(function (t) { return t.zone === z[0]; }).forEach(function (t) { rows.push(t); }); });
      var H = 52, X = function (f) { return 260 + f * 112; }, ys = rows.map(function (r) { var y = H; H += Array.isArray(r) ? 42 : 30; return y; }), s = V.svg(1040, H + 12, null, { role: 'group' });
      FL.forEach(function (f, i) { s.appendChild(V.rect(X(i) - 50, 8, 100, 28, 'yl')); s.appendChild(V.t(X(i), 27, i + '  ' + f, 'm b yk')); s.appendChild(V.line(X(i), 40, X(i), H, 'gr')); });
      rows.forEach(function (r, i) {
        var y = ys[i]; if (Array.isArray(r)) { s.appendChild(V.t(14, y + 28, r[0][1], 'b lg')); return; } y += 15;
        var on = ok(r), g = V.s('g', { class: 'tool' + (on ? '' : ' off') + (st.sel === r.id ? ' sel' : ''), tabindex: on ? 0 : -1, role: 'button', 'aria-label': r.name, 'data-id': r.id, on: { click: function () { st.sel = r.id; draw(); }, keydown: function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); st.sel = r.id; draw(); map.querySelector('[data-id="' + r.id + '"]').focus(); } } } }, [V.rect(0, y - 14, 1040, 28, 'hit'), V.t(200, y + 4, r.name, 'e b')]);
        g.appendChild(V.line(X(r.lo), y, X(r.hi), y, 's' + r.line, { style: 'stroke-width:8;stroke-linecap:round' })); for (var f = r.lo; f <= r.hi; f++) g.appendChild(V.dot(X(f), y, 7.5, 'cap s' + r.line)); s.appendChild(g);
      });
      map.textContent = ''; map.appendChild(s);
      var n = T.filter(ok).length, cover = [1, 2, 3, 4, 5, 6].filter(function (f) { return !T.some(function (t) { return ok(t) && t.lo <= f && t.hi >= f; }); });
      say.innerHTML = '<b>' + n + ' of ' + T.length + '</b> tools' + (st.hw || st.fmt ? ' work with ' + [st.hw && name(HW, st.hw), st.fmt && name(FM, st.fmt)].filter(Boolean).join(' and ') : '') + '.' + ((st.hw || st.fmt) && cover.length ? ' Nothing on this map covers: ' + cover.map(function (f) { return FL[f].toLowerCase(); }).join(', ') + '. ' + (n ? 'On a device that is normal, because the app does that job itself.' : 'Convert the file, or change the chip.') : '');
      var t = T.filter(function (t) { return t.id === st.sel; })[0], p = t.pypi && P.pkg[t.pypi];
      det.innerHTML = '<h3>' + t.name + '</h3><p>' + t.d + '</p><p class="kv">Floors ' + t.lo + (t.hi > t.lo ? ' to ' + t.hi : '') + '. Runs on ' + t.hw.map(function (h) { return name(HW, h); }).join(', ') + '. Opens ' + t.fmt.map(function (h) { return name(FM, h); }).join(', ') + (p ? '. ' + t.pypi + ' ' + p.v + ' on PyPI, ' + p.d + '.' : '.') + '</p><p><a href="' + KIT.base + t.u + '">Read more</a></p>';
    }
    draw();
  });
})();
