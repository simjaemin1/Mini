// (@regress 없음 — 계측 관찰기 · 러너 밖 · T1969 · 제품 무접촉) — 서버 판(t1308 아이). NODE_OPTIONS **맨 앞**에 `--require`.
//   economy-sim.js 를 메모리 안 글자 덧으로 고쳐(파일 무변) 전환 문 넷 자리에 훅을 단다:
//     D = 7) 직업 자율 전환 머리(그날 간격 · 다수 · 곳간 날치) · A = autoSwitchJob 피커 답 직후 · B = 옮길 사람 고른 뒤(bestIdx 문 앞) · S = switchNPCJob 머리(모든 길).
//   T1969_OUT = 줄 파일(jsonl) · T1969_VIL = 볼 마을 이름(쉼표 · 기본 임업1,광산2).
//   B 훅은 사냥꾼마다 `_t1936Opp` · `opportunityCost` · 쿨다운 · 촌장 표지 · 포로를 다시 잰다(읽기만 — 두 함수는 순수 셈).
'use strict';
const OUT = process.env.T1969_OUT;
if (OUT) {
  const fs = require('fs'), Module = require('module');
  const VIL = new Set((process.env.T1969_VIL || '임업1,광산2').split(','));
  const oc = Module.prototype._compile;
  const R = (s, a, b) => { if (s.split(a).length !== 2) throw new Error('t1969: 자리 ' + JSON.stringify(a.slice(0, 60)) + ' 가 한 번이 아님'); return s.replace(a, b); };
  Module.prototype._compile = function (src, file) {
    if (/sim[\\/]economy-sim\.js$/.test(file)) {
      src = R(src, "  v._dbgSwitch = { day, need: need || null, did: null };",
        "  v._dbgSwitch = { day, need: need || null, did: null }; if (globalThis.__t1969A) globalThis.__t1969A(v, day, need, picker === pickDeficitJob_rational);");
      src = R(src, "  if (bestIdx >= 0) {\n    // ★히스테리시스",
        "  if (globalThis.__t1969B) globalThis.__t1969B(v, day, need, bestIdx, bestCost, w, counts, _t63Mason, _t63Stone);\n  if (bestIdx >= 0) {\n    // ★히스테리시스");
      src = R(src, "  if (T1545_JOB_SCALE && !t1226On()) {",
        "  if (globalThis.__t1969D) globalThis.__t1969D(v, day, switchInterval, multiSwitch, foodEquiv_for_switch, T1545_JOB_SCALE, t1226On());\n  if (T1545_JOB_SCALE && !t1226On()) {");
      src = R(src, "  if (npc._warDraft) return;\n  const oldJob = npc.currentJob;",
        "  if (globalThis.__t1969S) globalThis.__t1969S(npc, newJob, day, v);\n  if (npc._warDraft) return;\n  const oldJob = npc.currentJob;");
      src += "\n;globalThis.__t1969F = { _t1936Opp, opportunityCost, _needValueOf, _t1936G, t1936On, totalFoodEquivalent, t1419Days, JOB_SWITCH_COOLDOWN, CAPTIVE_JOB_BAN, _T1085_FOOD, _t1085Hungry, hasSlot, jobCapacity, jobCounts };\n";
      fs.appendFileSync(OUT, JSON.stringify({ hook: 'econ', file }) + '\n');
    }
    return oc.call(this, src, file);
  };
  const rec = new Map();   // 마을 이름 → 그날 기록(다음 D 에서 쏟음)
  const r3 = (x) => (typeof x === 'number' && isFinite(x)) ? +x.toFixed(3) : x;
  const flush = (name) => { const r = rec.get(name); if (r) { fs.appendFileSync(OUT, JSON.stringify(r) + '\n'); rec.delete(name); } };
  process.on('exit', () => { for (const k of [...rec.keys()]) flush(k); });
  globalThis.__t1969D = (v, day, iv, multi, fe, s45, s26) => {
    if (!VIL.has(v.name)) return;
    flush(v.name);
    const F = globalThis.__t1969F, N = v.npcs.length, c = {};
    for (const n of v.npcs) c[n.currentJob] = (c[n.currentJob] || 0) + 1;
    const hs = v.npcs.filter((n) => n.currentJob === 'hunter');
    rec.set(v.name, { v: v.name, d: day, N, iv, multi, call: !s45 && !s26 && day % iv === 0, s45, s26, fd: r3(fe / Math.max(1, N)),
      c, game: r3(v.land && v.land.game), g36: r3(v._t1936Game), on36: F.t1936On(v), meat: r3(v._allocEma && v._allocEma.meat), stMeat: r3(v.storage && v.storage.meat),
      hl: hs.map((n) => [n.id, day - (n.lastJobChangeDay == null ? -999 : n.lastJobChangeDay), n._chiefAssignDay == null ? null : day - n._chiefAssignDay, n._chiefAssignDay != null && n._chiefAssignDay === n.lastJobChangeDay ? 1 : 0, n.captive ? 1 : 0]),
      A: [], B: [], S: [] });
  };
  globalThis.__t1969A = (v, day, need, rat) => { const r = rec.get(v.name); if (r) r.A.push([day, need || null, rat ? 1 : 0]); };
  globalThis.__t1969B = (v, day, need, bi, bc, w, counts, m63, s63) => {
    const r = rec.get(v.name); if (!r) return;
    const F = globalThis.__t1969F, N = v.npcs.length;
    const nv = F._needValueOf(v, need, w);
    const foodSec = F.totalFoodEquivalent(v) > (N || 1) * F.t1419Days(v, null, 30, 'foodsec');
    // 사냥꾼마다 — 이 문에서 빠질 까닭(쿨다운 · 포로 · 같은 일) · 떠날 값 둘
    const hunt = [];
    let byJob = {};
    for (let i = 0; i < N; i++) {
      const n = v.npcs[i];
      if (n.currentJob === need) continue;
      if ((m63 && n.currentJob === 'mason') || (s63 && n.currentJob === 'forager')) continue;
      if (n.captive && F.CAPTIVE_JOB_BAN[need]) continue;
      const cool = day - n.lastJobChangeDay < F.JOB_SWITCH_COOLDOWN;
      const chiefOk = n._chiefAssignDay != null && n._chiefAssignDay === n.lastJobChangeDay && F._T1085_FOOD[need] && F._t1085Hungry(v);
      if (cool && !chiefOk) { if (n.currentJob === 'hunter') hunt.push([n.id, 'cool', day - n.lastJobChangeDay]); continue; }
      const cost = F._t1936Opp(n, v, w);
      const j = n.currentJob; const b = byJob[j] || (byJob[j] = [Infinity, 0, 0]); if (cost < b[0]) b[0] = cost; b[1]++; if (cost === 0) b[2]++;
      if (j === 'hunter') hunt.push([n.id, 'ok', r3(cost), r3(F.opportunityCost(n, v, w)), i]);
    }
    for (const k of Object.keys(byJob)) byJob[k][0] = r3(byJob[k][0]);
    const bn = bi >= 0 ? v.npcs[bi] : null;
    r.B.push({ day, need, bi, bJob: bn && bn.currentJob, bId: bn && bn.id, bc: r3(bc), nv: r3(nv), foodSec, gate: r3(bc * 1.3), slot: F.hasSlot ? F.hasSlot(v, need, F.jobCapacity(v), counts) : null, byJob, hunt });
  };
  globalThis.__t1969S = (npc, nj, day, v) => {
    if (!v || !VIL.has(v.name)) return;
    const r = rec.get(v.name);
    const st = (new Error().stack || '').split('\n').slice(2, 5).map((s) => s.trim().replace(/^at /, '').replace(/\(.*[\\/]/, '(')).join(' < ');
    const row = [day, npc.id, npc.currentJob, nj, npc._warDraft ? 1 : 0, st];
    if (r) r.S.push(row); else fs.appendFileSync(OUT, JSON.stringify({ v: v.name, d: day, S: [row], off: 1 }) + '\n');
  };
}
