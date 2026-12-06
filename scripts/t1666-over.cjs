// (@regress 없음 — 계측 훅 · 러너 밖 · T1666 덧붙임 하나 할 일 3 · 판정 0 · 제품 무접촉)
// === scripts/t1666-over.cjs — 닿음마다 한 줄(날 · 보낸 마을 · 받는 마을 · 넘침) — 넘침 표(넘친 날 그 받는 곳에 몇 마을에서 몇 명이 같이 닿았나) ===
//   존 아이가 `sim/economy-sim.js` 를 읽는 순간 메모리 안 글자에 두 줄을 끼운다(앵커가 글자 그대로 한 번씩 없으면 던진다).
//     ① 떠날 때 `p._t1652Exp` 를 적는 자리 앞 — 보낸 마을 이름을 사람에 단다(`p._t1666From`)
//     ② `t1652Arrived` 끝 — [날, 보낸 마을, 받는 마을, 넘침 0/1, 사람 표]
//   T1666_ARR=<파일.json.gz>
'use strict';
const OUT = process.env.T1666_ARR;
if (OUT && /zone\.js$/.test(process.argv[1] || '')) {
  const path = require('path'), fs = require('fs'), zlib = require('zlib'), Module = require('module');
  const EF = path.join(process.cwd(), 'sim', 'economy-sim.js');
  const rows = []; let id = 0;
  globalThis.__t1666 = { arr(p, u, day) { if (!p) return; if (!p._t1666Id) p._t1666Id = ++id; rows.push([day | 0, p._t1666From || null, u && u.name, p._t1652Over ? 1 : 0, p._t1666Id]); } };
  function patch(src) {
    const a1 = '    { const cu = Q.cand.get(dest); if (cu) {';
    const a2 = '  delete p._t1652Exp;\n}';
    for (const a of [a1, a2]) { const c = src.split(a).length - 1; if (c !== 1) throw new Error('t1666-over 앵커가 ' + c + '번: ' + a.slice(0, 60)); }
    src = src.replace(a1, '    p._t1666From = v.name;\n' + a1);
    src = src.replace(a2, '  globalThis.__t1666.arr(p, u, day);\n' + a2);
    return src;
  }
  const _p = Module._extensions['.js'];
  Module._extensions['.js'] = function (m, filename) {
    if (filename === EF) { const _c = m._compile; m._compile = function (src, fn) { return _c.call(this, patch(src), fn); }; }
    return _p(m, filename);
  };
  process.on('exit', () => { try { fs.writeFileSync(OUT, zlib.gzipSync(JSON.stringify({ cols: ['d', 'from', 'to', 'over', 'id'], rows }))); } catch (e) { /* 관찰 실패 무시 */ } });
}
