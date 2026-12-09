// @harness-only
'use strict';
// T1978 하네스 아이 — env `T1978_PAIR_RISK` 로 띄운 제품(또는 미끼 사본 · 옛 코드 `T1978_SOURCE_REF`)에서 짝 위험을 읽어 JSON 으로 낸다.
const path = require('path'), fs = require('fs'), cp = require('child_process'), Module = require('module');
const ROOT = path.join(__dirname, '..'), BAIT = process.env.T1978_BAIT || '', REF = process.env.T1978_SOURCE_REF || '';
function srcOf(rel) { return REF ? cp.execFileSync('git', ['show', `${REF}:${rel}`], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1e9 }) : fs.readFileSync(path.join(ROOT, rel), 'utf8'); }
function load(rel, edit) {   // 제품 글자(또는 옛 코드)를 제자리 이름으로 컴파일 — 상대 require 가 그대로 닿는다
  const file = path.join(ROOT, rel); let src = srcOf(rel);
  if (edit) { const s2 = edit(src); if (s2 === src) throw new Error('bait did not apply: ' + rel); src = s2; }
  const m = new Module(file, module); m.filename = file; m.paths = Module._nodeModulePaths(path.dirname(file)); m._compile(src, file); require.cache[file] = m; return m.exports;
}
const B = load('server/bandits.js', BAIT === 'nohit' ? (s) => s.replace("    if (T1978_PAIR_RISK) _t1978Hit(k, day);", '    ') : BAIT === 'noload' ? (s) => s.replace(/  if \(T1978_PAIR_RISK && Array\.isArray\(T\.t1978\)\)[^\n]*\n/, '') : null);
const E = load('sim/economy-sim-v2.js', BAIT === 'noread' ? (s) => s.replace('          if (world.banditPairRisk) expectedLossRatio = _t1978Loss(world, a.v, b.v, _t1978B);', '') : null);
const out = { has: { probe: !!B._t1978Probe, eprobe: !!E._t1978Probe } };
const V = (name, w) => ({ name, counts: { warrior: w || 0 }, _banditRisk: 0, storage: {} });
const A = V('A마을'), Bv = V('B마을'), C = V('C마을'), D = V('D마을');
const W = { day: 10 };
B._t765Probe.setHost({ world: W, villages: [] });
const g = { id: 1, n: 4, food: 40, camp: { cx: 0, cy: 0 }, lootN: 0, lastLoot: 0 };
B.gangs().push(g);
const key = (a, b) => a.name < b.name ? a.name + '|' + b.name : b.name + '|' + a.name;
const pairs = B._t1978Probe ? B._t1978Probe.pairs() : null;
if (pairs) { pairs.set(key(A, Bv), [g]); pairs.set(key(A, C), [g]); }
B._t1079Probe.install();
const legR = (a, b) => E._t1978Probe ? +E._t1978Probe.legRisk(W, { v: a }, { v: b }, 500).expectedLossRatio.toFixed(6) : null;
const snap = () => ({ AB: legR(A, Bv), BA: legR(Bv, A), AC: legR(A, C), CA: legR(C, A), AD: legR(A, D), route: W.banditRouteRisk ? W.banditRouteRisk(A, Bv) : null, riskA: +A._banditRisk.toFixed(6), riskB: +Bv._banditRisk.toFixed(6) });
out.installed = typeof W.banditPairRisk === 'function';
out.before = snap();
W.onBanditLoot(A, Bv, 'rice', 30, 10);   // A 의 캐러밴이 A→B 짝에서 털림(길목 표의 단)
out.after1 = snap();
out.ledger = B.t1978 ? B.t1978().pairs : null;
if (B._t1978Probe) B._t1978Probe.decay();
out.decay1 = B.t1978 ? B.t1978().pairs : null;
W.onBanditLoot(Bv, A, 'food', 20, 11);   // 맞은편 B 의 캐러밴이 같은 짝에서 털림 — 같은 장부
out.after2 = B.t1978 ? B.t1978().pairs : null;
out.after2Leg = snap();
// 랩 꼴: 훅 없는 세계(단 없음) — env 와 상관없이 같은 값
out.lab = { AB: +E._t1978Probe.legRisk({}, { v: V('A마을') }, { v: V("B마을") }, 500).expectedLossRatio.toFixed(6) };
// 끔 바이트 대조용: 갱 줄 결과 그대로(이 판의 모든 값)
// ★[T1987 덧] 죽었다 뜬 세계 — 하루 저장 줄(T1544 칸)로 저장 → 장부를 비움(= 새 프로세스의 빈 장부) → 그 줄로 되살림 → 짝 위험이 같은가
{ const cap = [];
  B._t765Probe.setHost({ world: W, villages: [], players: new Map(), t1544Pack: () => null, t1544Spawn: () => false, t1544VilPids: () => new Set() }, { upsertBanditState: (z, data) => cap.push(data) });
  const _l = console.log; console.log = () => {};
  try {
    B._t765Probe.save(12);
    const ledger = () => (B.t1978 ? B.t1978().pairs : null);
    const before = { ledger: ledger(), leg: snap() };
    if (B._t1978Probe) B._t1978Probe.map().clear();
    const mid = { ledger: ledger(), leg: snap() };
    B._t765Probe.restore({ data: cap[0], day: 12 });
    out.reload = { data: cap[0], before, mid, after: { ledger: ledger(), leg: snap() } };
  } finally { console.log = _l; }
}
process.stdout.write('\nT1978JSON ' + JSON.stringify(out) + '\n');
