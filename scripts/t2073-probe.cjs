// (@regress 없음 — 러너 밖 · T2073 관찰기 · 제품 무변 · 읽기만)
// === scripts/t2073-probe.cjs — 아는 것 장부(T1625 · `world._t1625`)와 길 위 캐러밴 칸(`_t1625S` · `_t1625K` · `_t1625B`)을 정본 꼴로 뜬다 ===
//   NODE_OPTIONS="--require scripts/t2073-probe.cjs" T2073_PROBE_OUT=<앞머리>  (t1308 마디 아이 존에 실린다)
//   ⇒ <앞머리>.boot-<날>.json — 부팅 복원 직후(첫 틱 전 · `villages.init` 이 돌아온 순간)
//     <앞머리>.exit-<날>.json — 존이 끝나는 순간(마디 끝 경계 저장 뒤 · `process.on('exit')`)
//   꼴: { day, on, L: { arm, day0, R, stat, today, snap0, know } | null, car: [[id, S, K, B]], pool: 해시, nPool, nObj, nCarMap }
//     스냅은 `이름 \u0001 날` 열쇠로 · Map 이 아닌 칸은 '꼴:<typeof>' 로 적는다(되살림이 Map 을 못 세우면 갈린다).
'use strict';
const OUT = process.env.T2073_PROBE_OUT; if (!OUT) return;
const path = require('path'), fs = require('fs'), crypto = require('crypto');
const Vm = require(path.join(__dirname, '..', 'server', 'villages'));
const key = (s) => (s && s.name != null ? s.name + '\u0001' + s.day : '꼴:' + typeof s);
function canon() {
  let W = null; try { W = Vm.__p3Bind({}).state.world; } catch (e) { return { err: String(e && e.message) }; }
  if (!W) return { world: 0 };
  const pool = new Map(), ids = new Set();
  const see = (s) => { if (s && typeof s === 'object' && s.name != null) { pool.set(key(s), JSON.stringify(s)); ids.add(s); } return key(s); };
  const mk = (M) => (M instanceof Map ? [...M.values()].map(see) : (M == null ? null : '꼴:' + (Array.isArray(M) ? 'array' : typeof M) + ':' + Object.keys(M).length));
  const L = W._t1625;
  const LL = L ? { arm: L.arm, day0: L.day0, R: L.R, stat: L.stat, today: mk(L.today), snap0: mk(L.snap0), know: L.know instanceof Map ? [...L.know.entries()].map(([a, r]) => [a, mk(r)]) : mk(L.know) } : null;
  const car = []; let nCarMap = 0;
  for (const c of (W.caravans || [])) { if (!c || !('_t1625S' in c || '_t1625K' in c || '_t1625B' in c)) continue;
    if (c._t1625K instanceof Map) nCarMap++; if (c._t1625B instanceof Map) nCarMap++;
    car.push([c.id, c._t1625S == null ? null : see(c._t1625S), mk(c._t1625K), mk(c._t1625B)]); }
  const ph = crypto.createHash('sha1').update(JSON.stringify([...pool.entries()].sort((a, b) => (a[0] < b[0] ? -1 : 1)))).digest('hex');
  return { day: W.day, on: !!L, L: LL, car, pool: ph, nPool: pool.size, nObj: ids.size, nCarMap };
}
const put = (tag) => { try { const o = canon(); fs.writeFileSync(`${OUT}.${tag}-${o.day}.json`, JSON.stringify(o)); } catch (e) {} };   // 날을 이름에 — 마디마다 따로(앞 마디 exit-8 ↔ 뒷 마디 boot-8)
const init0 = Vm.init;
Vm.init = function () { const r = init0.apply(this, arguments); put('boot'); return r; };
//   `T2073_PROBE_META=1` — 끝 순간에 메타 행(`_t728Meta` · 운영 저장이 쓰는 그 문)을 세 번 지어 길이 · ms 와 그 안 `k1625` 길이를 적는다(⑤ 저장 크기 · ms 끔 ↔ 켬)
function meta() { try { const B = Vm.__p3Bind({}); const ms = [], now = () => process.uptime() * 1000; let s = '';   // 가상 시계 판은 hrtime · performance 가 가짜 — uptime 으로
  for (let i = 0; i < 3; i++) { const t0 = now(); s = B._t728Meta(); ms.push(+(now() - t0).toFixed(1)); }
  const M = JSON.parse(s), K = M.t1340 && M.t1340.k1625; return { len: s.length, ms, k1625: K ? JSON.stringify(K).length : 0, t1340: M.t1340 ? JSON.stringify(M.t1340).length : 0, car: (M.caravans || []).length }; } catch (e) { return { err: String(e && e.message) }; } }
process.on('exit', () => { put('exit'); if (process.env.T2073_PROBE_META === '1') try { const W = Vm.__p3Bind({}).state.world; fs.writeFileSync(`${OUT}.meta-${W && W.day}.json`, JSON.stringify(meta())); } catch (e) {} });
