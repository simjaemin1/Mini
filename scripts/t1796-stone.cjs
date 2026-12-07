// (@regress 없음 — 계측 훅 · 러너 밖 · T1796 덧붙임 · 판정 0 · 제품 무접촉)
// === scripts/t1796-stone.cjs — 마을 곳간의 돌이 어디로 드나드는지 마을-날마다 적는다 — 읽기만 ===
//   존 아이가 `sim/economy-sim-v2.js` · `sim/economy-sim.js` 를 읽는 순간 메모리 안 글자에 호출을 끼운다(앵커 수가 맞지 않으면 던진다). 세계에 쓰는 것 0.
//   빠짐: decay(v2 `tickDecay` 썩음 · 목표 × 10 넘으면 빨라짐) · subs(v2 `tickSubsistence` 의 살림 몫 0.04 × N) · maint(v1 `STONE_MAINT_PC` 건축 유지) · make(v1 석기 · 돌 무기 · 막석기 재료 — `v.storage.stone -= …` 줄마다 꼬리표)
//         build(v1 집 짓기) · outOwn(제 캐러밴 실어 냄 2175 · 2238) · outSell(남의 캐러밴이 사 감 2781) · outBasket(1789 · 1932) · tax(길드 3 % · 돌 받은 몫에서)
//   들어옴: inOwn(제 캐러밴이 돌을 들고 옴) · inVis(남의 캐러밴이 와서 판 돌)
//   나머지 = 그날 곳간 차 − (들어옴 − 빠짐) = 캔 돌 + 그 밖(가로챔 · 썩음 · 서버 쪽)
//   목표 칸(그날 `_targetV2` 의 돌 마지막 부름): subs · buffer · flowT · derivT · buildT · target
//   T1796_STONE_OUT=<파일.json.gz>
'use strict';
const OUT = process.env.T1796_STONE_OUT;
if (OUT && /zone\.js$/.test(process.argv[1] || '')) {
  const path = require('path'), fs = require('fs'), zlib = require('zlib'), Module = require('module');
  const EF = path.join(process.cwd(), 'sim', 'economy-sim.js'), E2 = path.join(process.cwd(), 'sim', 'economy-sim-v2.js');
  const R4 = (x) => (x == null || !isFinite(x)) ? null : Math.round(x * 1e4) / 1e4;
  const rows = [], acc = new Map(), last = new Map(), tgt = new Map();
  // 곳간 돌 칸 지킴이(값은 그대로 두고 쓰는 자리만 센다) — 마을 곳간 객체의 `stone` 을 같은 이름의 접근자로(열거 · 순서 · 값 그대로). 쓰는 자리 = 부른 줄(파일 : 줄)
  const lab = new Map(); let curDay = 0;
  const site = () => { const L = Error.stackTraceLimit; Error.stackTraceLimit = 4; const st = new Error().stack; Error.stackTraceLimit = L; const m = /\n\s+at [^\n]*?\/((?:sim|server)\/[\w.-]+\.js):(\d+)/.exec(st || ''); return m ? m[1] + ':' + m[2] : '?'; };
  const guard = (v) => {
    const o = v.storage; if (!o || o.__g796) return;
    let val = o.stone; const name = v.name;
    Object.defineProperty(o, '__g796', { value: 1, enumerable: false });
    Object.defineProperty(o, 'stone', { enumerable: true, configurable: true, get() { return val; }, set(x) { const d = (+x || 0) - (+val || 0); if (d !== 0) { const k = site() + '|' + (curDay <= 400 ? 'a' : 'b'); let r = lab.get(k); if (!r) lab.set(k, r = [0, 0, 0]); if (d > 0) r[0] += d; else r[1] -= d; r[2]++; } val = x; } });
  };
  const H = globalThis.__t1796 = {
    add(v, k, q) { if (!v || !(q > 0)) return; let a = acc.get(v.name); if (!a) acc.set(v.name, a = {}); a[k] = (a[k] || 0) + q; },
    tgt(v, t) { if (v) tgt.set(v.name, t); },
    e(v, day) {
      curDay = day | 0; guard(v);
      const s = (v.storage && v.storage.stone) || 0, a = acc.get(v.name) || {}; acc.delete(v.name);
      const p = last.has(v.name) ? last.get(v.name) : null; last.set(v.name, s);
      const o = { d: day | 0, v: v.name, N: v.npcs.length, mason: (v.counts && v.counts.mason) || 0, s: R4(s) };
      for (const k in a) o[k] = R4(a[k]);
      if (p != null) { const inn = (a.inOwn || 0) + (a.inVis || 0), outq = ['subs', 'maint', 'make', 'build', 'decay', 'outOwn', 'outSell', 'outBasket', 'tax'].reduce((q, k) => q + (a[k] || 0), 0); o.rest = R4(s - p - inn + outq); }
      const t = tgt.get(v.name); if (t) o.t = t.map(R4);
      rows.push(o);
    },
  };
  const cnt = (s, a) => s.split(a).length - 1;
  const one = (src, a, b, tag) => { const c = cnt(src, a); if (c !== 1) throw new Error('t1796-stone 앵커 ' + tag + ' 가 ' + c + '번'); return src.replace(a, b); };
  function patch2(src) {
    src = one(src, '    v.storage[r] = s * (1 - rate);\n', '    if (r === \'stone\') globalThis.__t1796.add(v, \'decay\', s * rate);\n    v.storage[r] = s * (1 - rate);\n', 'decay');
    src = one(src, '    const take = Math.min(need, have);\n', '    const take = Math.min(need, have);\n    if (r === \'stone\') globalThis.__t1796.add(v, \'subs\', take);\n', 'subs');
    src = one(src, '    av.storage[r] -= q;\n', '    if (r === \'stone\') globalThis.__t1796.add(av, \'outBasket\', q);\n    av.storage[r] -= q;\n', 'b1');
    src = one(src, '    B.storage[r] = (B.storage[r] || 0) - n;\n', '    if (r === \'stone\') globalThis.__t1796.add(B, \'outBasket\', n);\n    B.storage[r] = (B.storage[r] || 0) - n;\n', 'b2');
    src = one(src, '      a.v.storage[cand.res] -= N_units;\n', '      if (cand.res === \'stone\') globalThis.__t1796.add(a.v, \'outOwn\', N_units);\n      a.v.storage[cand.res] -= N_units;\n', 'o1');
    src = one(src, '        a.v.storage[_res2] -= _n2;', '        if (_res2 === \'stone\') globalThis.__t1796.add(a.v, \'outOwn\', _n2);\n        a.v.storage[_res2] -= _n2;', 'o2');
    src = one(src, '      c.to.storage[returnRes] = (c.to.storage[returnRes] || 0) - _buy.qty;\n', '      if (returnRes === \'stone\') globalThis.__t1796.add(c.to, \'outSell\', _buy.qty);\n      c.to.storage[returnRes] = (c.to.storage[returnRes] || 0) - _buy.qty;\n', 'sell');
    src = one(src, '    c.from.storage[res] -= tradeTax;\n', '    if (res === \'stone\') globalThis.__t1796.add(c.from, \'tax\', tradeTax);\n    c.from.storage[res] -= tradeTax;\n', 'tax');
    src = one(src, '  c.from.storage[res] = (c.from.storage[res] || 0) + received;\n', '  if (res === \'stone\') globalThis.__t1796.add(c.from, \'inOwn\', received);\n  c.from.storage[res] = (c.from.storage[res] || 0) + received;\n', 'inOwn');
    src = one(src, '    c.to.storage[c.giveRes] = (c.to.storage[c.giveRes] || 0) + deliveredGive;\n', '    if (c.giveRes === \'stone\') globalThis.__t1796.add(c.to, \'inVis\', deliveredGive);\n    c.to.storage[c.giveRes] = (c.to.storage[c.giveRes] || 0) + deliveredGive;\n', 'v1');
    src = one(src, '      c.to.storage[c.giveRes2] = (c.to.storage[c.giveRes2] || 0) + _delivered2;\n', '      if (c.giveRes2 === \'stone\') globalThis.__t1796.add(c.to, \'inVis\', _delivered2);\n      c.to.storage[c.giveRes2] = (c.to.storage[c.giveRes2] || 0) + _delivered2;\n', 'v2');
    src = one(src, '      B.storage[it.res] = (B.storage[it.res] || 0) + qs;\n', '      if (it.res === \'stone\') globalThis.__t1796.add(B, \'inVis\', qs);\n      B.storage[it.res] = (B.storage[it.res] || 0) + qs;\n', 'vb');
    const T = "    target = _fishTarget(v,r,Math.max(subs * _t1419Sub(v, r, 'ref'), buffer, flowT, derivT) + buildT);\n";
    { const c = cnt(src, T); if (c !== 2) throw new Error('t1796-stone 앵커 tgt 가 ' + c + '번'); src = src.split(T).join(T + "    if (r === 'stone') globalThis.__t1796.tgt(v, [subs, buffer, flowT, derivT, buildT, target]);\n"); }   // 결정층 `_targetV2` · 정산 `_priceParamsV2` 두 곳(같은 식)
    return src;
  }
  function patch1(src) {
    src = one(src, '  // 7) 직업 자율 전환', '  globalThis.__t1796.e(v, day);\n  // 7) 직업 자율 전환', 'rec');
    src = one(src, '  if (_maintS > 0) { v.storage.stone -= _maintS;', '  if (_maintS > 0) { globalThis.__t1796.add(v, \'maint\', _maintS); v.storage.stone -= _maintS;', 'maint');
    const B = '      v.storage.stone = Math.max(0, (v.storage.stone || 0) - Math.max(0, _needS - _pebUse * PEBBLE_STONE_EQ));';
    src = one(src, B, '      { const __b796 = v.storage.stone || 0;' + B.trim() + ' globalThis.__t1796.add(v, \'build\', __b796 - v.storage.stone); }', 'build');
    // 석기 · 돌 무기 · 막석기 재료(`v.storage.stone -= <식>;` 꼴 — maint 줄은 위에서 이미 바꿨다)
    let n = 0;
    src = src.replace(/v\.storage\.stone -= ([^;]+);/g, (m, e) => { if (/^_maintS$/.test(e.trim())) return m; n++; return '{ const __q796 = (' + e + '); globalThis.__t1796.add(v, \'make\', __q796); v.storage.stone -= __q796; }'; });
    if (n !== 6) throw new Error('t1796-stone make 줄이 ' + n + '번');
    return src;
  }
  const _p = Module._extensions['.js'];
  Module._extensions['.js'] = function (m, filename) {
    if (filename === EF || filename === E2) { const _c = m._compile; m._compile = function (src, fn) { return _c.call(this, filename === EF ? patch1(src) : patch2(src), fn); }; }
    return _p(m, filename);
  };
  process.on('exit', () => { try { fs.writeFileSync(OUT, zlib.gzipSync(JSON.stringify({ rows, sites: [...lab].map(([k, r]) => [k, r.map(R4)]) }))); } catch (e) { /* 무시 */ } });
}
