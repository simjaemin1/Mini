'use strict';
// @harness-only  T1970 날 지문 관찰기(읽기만 · 값 무변 · `test-t1970-resume-full.js` 가 NODE_OPTIONS 로 싣는다): 서버 존 아이에서 econ 날이 바뀔 때마다
//   마을 51 곳간 칸 전부(원석 종류 칸 포함 · 소수 9자리) · 사람 수 · 사람 지문(주민 번호 정렬) · 캐러밴 지문(번호 · 상태 · 출발 · 도착 · 짐 · 양)을 T1970_DAY_OUT 에 한 줄(jsonl).
const fs = require('fs'), crypto = require('crypto');
const OUT = process.env.T1970_DAY_OUT;
if (!OUT || !/zone\.js$/.test(String(process.argv[1] || ''))) return;
const h = (x) => crypto.createHash('sha1').update(JSON.stringify(x)).digest('hex').slice(0, 12);
let VS = null, dPrev = null;
function snap(W, d) {
  const vil = {}; const ids = [];
  for (const v of W.villages || []) {
    const st = {}; for (const k of Object.keys(v.storage || {}).sort()) { const x = v.storage[k]; if (typeof x === 'number') st[k] = +x.toFixed(9); }
    vil[v.name] = { n: (v.npcs || []).length, st };
    for (const p of v.npcs || []) ids.push(String(p.id));
  }
  ids.sort();
  const cs = (W.caravans || []).filter((c) => !c._done).map((c) => [c.id, c.state, c.from && c.from.name || c.from, c.to && c.to.name || c.to, c.res || c.resource || null, +(+(c.amt || c.amount || c.giveAmt || 0)).toFixed(6)]);
  fs.appendFileSync(OUT, JSON.stringify({ d, vil, pop: ids.length, ph: h(ids), car: h(cs), nc: cs.length }) + '\n');
}
const t = setInterval(() => {
  try {
    if (!VS) for (const k of Object.keys(require.cache)) if (/server[\\/]villages\.js$/.test(k)) VS = require.cache[k].exports;
    if (!VS || !VS.__t1440) return; const W = VS.__t1440.state().world; if (!W || !Number.isFinite(W.day)) return;
    const d = W.day | 0; if (dPrev == null) { dPrev = d; return; } if (d === dPrev) return; dPrev = d; snap(W, d);
  } catch (e) { try { fs.appendFileSync(OUT, JSON.stringify({ err: e.message }) + '\n'); } catch (e2) {} }
}, 15);
t.unref && t.unref();
