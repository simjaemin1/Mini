'use strict';
// (@regress 없음 — 러너 밖 · T1548 곁 관찰기 · 읽기만 · 제품 무변 · `node:crypto` 만)
// === t1548-observe.js — 저장 → 되살림이 잃는 칸 찾기: 날마다 칸 지문 · 지정한 날 경계의 전수 덤프 ===
//   NODE_OPTIONS="-r <이 파일>" T1548_OBS=<폴더> T1548_TAG=<꼬리표> T1548_DUMP=<날,날…> T1548_DUMP_FIRST=1 node scripts/t1308-long-run.js …
//   날마다 `day-<시드>.jsonl` : 날 · 인구 · 마을별 인구 지문(fp) · 칸 지문 h{ 경로 : 해시 }(마을 · 몸 줄은 인덱스를 * 로 접은 합 해시 · 깊이 ≤ 3 · 더 깊은 칸은 접힌 해시)
//   T1548_DUMP=a,b — 그 날 마감 직후(= 다음 날 첫 tickVillage 직전)의 전수 칸 해시표(깊이 ≤ 6 · 인덱스 그대로 · 몸 · 마을은 이름/id 열쇠) → `dump-<시드>-d<날>.json`
//   T1548_DUMP_FIRST=1 — 다시 뜬 프로세스의 첫 tickVillage 직전(= 되살림 직후 · 멈춘 날 마감 직후와 같은 자리)에도 같은 덤프.
//   뿌리: villages `__t740()` 상태(세계 · 캐시 · 길 캐시 …) · econ 난수(`__t722G`) · zone `__testBind()` 그릇 일부(몸 · 짐승 · 밭 · 건물 …) · 판 자 잇기 훅 상태.
//   읽기만: Map · Set 은 열쇠 문자열 정렬 · 함수는 `fn` · 순환/공유 참조는 첫 방문 경로만 풀고 이후는 `^ref`.
const path = require('path'), fs = require('fs'), crypto = require('crypto');
const A1 = process.argv[1] || '';
if (!(process.env.T577_SEED && /server[\/\\]zone\.js$/.test(A1))) return;
const DIR = process.env.T1548_OBS; if (!DIR) return;
// 하네스 손잡이 — 다시 뜬 프로세스에서는 전쟁 픽스처(`WAR_FIXTURE` · 메모리 깃발 `_warFixtured` 가 안 담겨 다시 선포한다)를 끈다: 쌍의 두 쪽이 전쟁을 한 번씩만 선포하게.
if (process.env.T1548_FIX_ONCE === '1' && process.env.T577_RESUMED === '1') { delete process.env.WAR_FIXTURE; delete process.env.WAR_FIXTURE_REPEAT; }
fs.mkdirSync(DIR, { recursive: true });
const ROOT = path.resolve(path.dirname(A1), '..');
const SEED = process.env.T577_SEED, TAG = process.env.T1548_TAG || 'x';
const DUMPS = new Set(String(process.env.T1548_DUMP || '').split(',').filter(Boolean).map(Number));
const DUMP_FIRST = process.env.T1548_DUMP_FIRST === '1' && process.env.T577_RESUMED === '1';
const LINES = path.join(DIR, `day-${SEED}.jsonl`);
const sha = (s) => crypto.createHash('sha1').update(s).digest('hex').slice(0, 12);
const V1 = require(path.join(ROOT, 'sim', 'economy-sim'));

const WIDE = 3000;   // 자식이 WIDE 넘는 그릇(길 격자 · 청크 …)은 자식 경로를 안 적고 합 해시만
// 해시표 만들기 — out[경로] = 해시 (깊이 ≤ maxd · 더 깊은 곳은 해시 없이 글자로 이어 그 깊이의 해시에 접힘 = 빠름)
function walk(root, base, out, seen, maxd) {
  const rec = (v, p, d) => {
    if (v === null || v === undefined) return 'n';
    const t = typeof v;
    if (t === 'number') return Number.isFinite(v) ? 'd' + v : 'x' + v;
    if (t === 'string') return 's' + v;
    if (t === 'boolean') return v ? 'T' : 'F';
    if (t === 'bigint') return 'b' + v;
    if (t === 'function') return 'fn';
    if (t === 'symbol') return 'sym';
    if (seen.has(v)) return '^ref';
    seen.add(v);
    let parts = [];
    const n = v instanceof Map || v instanceof Set ? v.size : Array.isArray(v) ? v.length : 0, wide = n > WIDE;
    const ch = (x, key) => { const q = d + 1 <= maxd ? p + key : ''; const h = rec(x, q, d + 1); if (q && !wide && !(x === null || x === undefined)) out[q] = h; return h; };
    if (v instanceof Map) { const es = [...v.entries()].map(([k, x]) => [typeof k === 'object' ? '#obj' : String(k), x]); es.sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0)); for (const [k, x] of es) parts.push(k + '=' + ch(x, '[' + k + ']')); }
    else if (v instanceof Set) { const es = [...v].map((x) => (typeof x === 'object' ? '#obj' : String(x))); es.sort(); parts = es; }
    else if (Array.isArray(v)) { for (let i = 0; i < v.length; i++) parts.push(ch(v[i], '[' + i + ']')); }
    else if (ArrayBuffer.isView(v)) { parts.push(sha(Buffer.from(v.buffer, v.byteOffset, v.byteLength))); }
    else if (v instanceof Date) { parts.push('D' + v.getTime()); }
    else { for (const k of Object.keys(v).sort()) { if (k === '_gcObs') continue; parts.push(k + '=' + ch(v[k], '.' + k)); } }
    const s = parts.join('|');
    return d > maxd ? '{' + s + '}' : sha(s);
  };
  out[base] = rec(root, base, 0);
}
function roots() {
  // 순서가 곧 "누가 먼저 풀리나" — 마을 · 세계 · 몸 · 건물을 앞에 놓아 공유 참조가 캐시 쪽이 아니라 이쪽에서 풀리게 한다(뒤는 `^ref`)
  const R = {}, D = {};   // D = 뿌리별 최대 깊이
  let S = null; try { const VL = require(path.join(ROOT, 'server', 'villages')); if (VL.__t740) S = VL.__t740(); } catch (e) {}
  if (S) {
    R.V = S.villages; D.V = 9; R.W = S.world; D.W = 9;
    if (S.deps) { R.P = S.deps.players; D.P = 8; R.B = S.deps.buildings; D.B = 6; R.CM = S.deps.chunkManager; D.CM = 7; R.N = S.deps.npcs; D.N = 6; }
    R.S = S; D.S = 4;
  }
  try { if (V1.__t722G) { R.econG = V1.__t722G(); D.econG = 3; } } catch (e) {}
  try { if (global.__t1308Keep) { R.keepStat = global.__t1308Keep(); D.keepStat = 3; } } catch (e) {}
  try { const zm = require.cache[path.join(ROOT, 'server', 'zone.js')] || require.main; const zx = zm && zm.exports; const Z = zx && zx.__testBind ? zx.__testBind() : null; if (Z) { const Zs = {}; for (const k of ['npcs', 'claims', 'buildings', 'players', 'mobLive', 'resources', 'harvestedSeeds', 'seedHp']) if (Z[k] !== undefined) Zs[k] = Z[k]; R.Z = Zs; D.Z = 4; } } catch (e) {}
  return { R, D };
}
const up = () => { try { return parseFloat(fs.readFileSync('/proc/uptime', 'utf8')); } catch (e) { return NaN; } };
function table(full) {
  const { R, D } = roots(), out = {}, seen = new Set(), sizes = {};
  for (const [k, v] of Object.entries(R)) { const t0 = up(); walk(v, k, out, seen, full ? D[k] : Math.min(D[k], 3)); sizes[k] = +(up() - t0).toFixed(2); }
  return { out, ms: sizes };
}
// 접은 표(날마다) — 인덱스 · 열쇠를 * 로 접어 깊이 ≤ 3 까지 합 해시
function fold(out) {
  const g = {};
  for (const [p, h] of Object.entries(out)) {
    const q = p.replace(/\[[^\]]*\]/g, '[*]');
    const depth = (q.match(/[.\[]/g) || []).length;
    if (depth > 3) continue;
    (g[q] = g[q] || []).push(p + ':' + h);
  }
  const f = {}; for (const [q, a] of Object.entries(g)) { a.sort(); f[q] = sha(a.join(',')); }
  return f;
}
function pops() {
  let pop = 0, vills = 0, fp = '';
  try { const P = require(path.join(ROOT, 'server', 'villages')).__labProbe._t569Probe.setup(); const cs = []; for (const vil of (P.villages || [])) { const e = vil.econ; if (!e) continue; vills++; const n = (e.npcs || []).length; pop += n; cs.push(n); } fp = sha(cs.join(',')); } catch (e) {}
  return { pop, vills, fp };
}
function onDay(day, full) {
  const row = Object.assign({ day }, pops());
  try { const T = table(full); row.h = fold(T.out); row.ms = T.ms; if (full) { fs.writeFileSync(path.join(DIR, `dump-${SEED}-d${day}-${TAG}.json`), JSON.stringify(T.out)); row.dump = true; writeCensus('d' + day); } } catch (e) { row.err = String(e && e.message).slice(0, 160); }
  try { fs.appendFileSync(LINES, JSON.stringify(row) + '\n'); } catch (e) {}
}

// ── [T1548 곁] 조건 센서스 + 칸 원값(짧은 판 전용 · 읽기만) ──────────────────────────────────────────────
//   dump 날 · 되살림 직후마다 `census-<TAG>-d<날>[-first].json` : 전쟁 · 캐러밴 몸 · 사냥꾼 짐 · 다리 일 · 걸음 일 · 건물 번호 범위 · 날씨 원값 · 벤 장부(harvestedSeeds) 원값
function census() {
  const o = {};
  let S = null; try { const VL = require(path.join(ROOT, 'server', 'villages')); if (VL.__t740) S = VL.__t740(); } catch (e) {}
  if (!S) return o;
  const tr = (k, f) => { try { o[k] = f(); } catch (e) { o[k] = 'err ' + String(e.message).slice(0, 60); } };
  tr('wars', () => (S.war && S.war.WARS ? S.war.WARS.length : null));
  tr('warList', () => (S.war && S.war.WARS ? S.war.WARS.map((w) => [w.atk && w.atk.name, w.def && w.def.name, w.state || w.stage || w.phase || null, w.declareDay != null ? w.declareDay : null]) : null));
  tr('warBodies', () => (S.warBodies ? S.warBodies.size : null));
  tr('caravans', () => (S.world && S.world.caravans ? S.world.caravans.length : null));
  tr('caravanBodies', () => { const B = S.caravanBodies; if (!B) return null; const ph = {}; for (const b of B.values()) ph[b.phase] = (ph[b.phase] || 0) + 1; return { n: B.size, ph }; });
  tr('bodyExits', () => (S.bodyExits ? S.bodyExits.size : null));
  tr('walkJobs', () => (S._walkJobs ? S._walkJobs.size : null));
  tr('walkCache', () => (S.walkCache ? S.walkCache.size : null));
  tr('saveQueue', () => (S.saveQueue ? S.saveQueue.length : null));
  tr('bridges', () => (S._t527Sites ? S._t527Sites.map((s) => [s.stage, s.done ? 1 : 0, s.cut ? 1 : 0, s.dk ? Math.round((s.dk.v || 0) * 1000) / 1000 : null, s.t19 ? 1 : 0]) : null));
  tr('hunters', () => { const P = S.deps && S.deps.players; if (!P) return null; let n = 0, bag = 0, bud = 0, wk = 0; for (const p of P.values()) { if (p && p.simJob === 'hunter') { n++; if (p._huntBud) bud++; if (p._huntWk) wk++; const b = p._bag; if (b && (Array.isArray(b) ? b.length : Object.keys(b).length)) bag++; } } return { n, bag, bud, wk }; });
  tr('bandits', () => { const P = S.deps && S.deps.players; let n = 0; if (P) for (const p of P.values()) if (p && p.simJob === 'bandit') n++; return n; });
  tr('weather', () => (S.villages || []).map((v) => { const w = v.econ && v.econ._weather; return w ? [v.dbId, w.name, w.untilDay, JSON.stringify(w.mult)] : null; }).filter(Boolean));
  tr('t1447Jobs', () => { const VL = require(path.join(ROOT, 'server', 'villages')); return VL.__t1447 && VL.__t1447.jobs ? VL.__t1447.jobs.filter((j) => j.st !== 'done').length : 'n/a'; });
  tr('warBodyPhases', () => { const W = S.warBodies; if (!W) return null; const ph = {}; for (const b of W.values()) { const k = (b.phase || b.stage || (b.w && (b.w.state || b.w.stage)) || '?'); ph[k] = (ph[k] || 0) + 1; } return ph; });
  tr('pop', () => (S.villages || []).reduce((a, v) => a + ((v.econ && v.econ.npcs) ? v.econ.npcs.length : 0), 0));
  tr('buildingIds', () => { const B = S.deps && S.deps.buildings; if (!B) return null; const ids = []; for (const b of (B instanceof Map ? B.values() : B)) if (b && b.dbId != null) ids.push(b.dbId | 0); ids.sort((a, b) => a - b); let dup = 0; for (let i = 1; i < ids.length; i++) if (ids[i] === ids[i - 1]) dup++; return { n: ids.length, min: ids[0], max: ids[ids.length - 1], dup, h: sha(ids.join(',')) }; });
  tr('vb', () => { const B = S.deps && S.deps.buildings; if (!B) return null; let n = 0; for (const b of (B instanceof Map ? B.values() : B)) if (b && b.dbId == null && b.sim) n++; return n; });
  return o;
}
function hsRaw() { try { const zm = require.cache[path.join(ROOT, 'server', 'zone.js')] || require.main; const Z = zm && zm.exports && zm.exports.__testBind ? zm.exports.__testBind() : null; const m = Z && Z.harvestedSeeds; if (!m) return null; return [...m.entries()].sort((a, b) => (a[0] < b[0] ? -1 : 1)); } catch (e) { return null; } }
function writeCensus(tag) { try { fs.writeFileSync(path.join(DIR, `census-${TAG}-${tag}.json`), JSON.stringify(census())); } catch (e) {} try { const h = hsRaw(); if (h) fs.writeFileSync(path.join(DIR, `hs-${TAG}-${tag}.json`), JSON.stringify(h)); } catch (e) {} }
let last = -1, first = true;
const _t = V1.tickVillage;
V1.tickVillage = function (v, day) {
  if (day !== last) {
    if (last > 0) onDay(last, DUMPS.has(last));
    else if (first && DUMP_FIRST) { try { fs.writeFileSync(path.join(DIR, `dump-${SEED}-d${day - 1}-${TAG}-first.json`), JSON.stringify(table(true).out)); } catch (e) {} writeCensus('d' + (day - 1) + '-first'); }
    first = false; last = day;
  }
  return _t.apply(this, arguments);
};
process.on('exit', () => { if (last > 0) onDay(last, DUMPS.has(last) || DUMPS.has(last - 1)); });
