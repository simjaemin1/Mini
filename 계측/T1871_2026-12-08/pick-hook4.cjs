// T1871 — pick-hook3 + 야금공 몫 칸(연료 단계 식을 그대로 v 에 적음 · 값 무변) + 가짜 일(env T1871_FAKE=wood|rice · 날 101 장부 scanDay 에서 한 번)
// T1815 — 피커 줄 훅(관찰기 · 제품 파일 무접촉): sim/economy-sim.js 를 적재할 때 메모리 안 글자만 고친다(줄 수 그대로).
//  ① pickDeficitJob_rational(:8360-8554)의 return 마다 어느 줄 · 무슨 일로 돌아갔나 + 그 부름에서 전사 줄 문(목표 · 40일 · 무기 · 자리)을 따로 셈
//  ② 부른 곳 표지(출생 :7177 · 전환 :8743 · T1226 :8632 · T1650 :4112) ③ switchNPCJob(:5107)에서 전사가 들고 나는 사건(무장 해제 :8759 · 값 :8802/:8811)
// 출력 env T1815_OUT(JSON · 마디마다 이어 붙임) · zone 아이에서만.
const fs = require('fs'), path = require('path'), Module = require('module');
const OUT = process.env.T1815_OUT;
if (OUT && /zone\.js$/.test(process.argv[1] || '')) {
  let res = {}; try { res = JSON.parse(fs.readFileSync(OUT)); } catch (e) { res = {}; }
  res.vd = res.vd || {};      // "마을|날" → { 줄키: 부름 수 } (전사 < 목표인 부름만)
  res.gate = res.gate || {};  // "마을|날" → [부름, 40일 닫힘, 무기 닫힘, 자리 닫힘, 문 열림, 값후보 닫힘]
  res.ev = res.ev || [];      // 전사 들고 남
  res.day = res.day || {};    // 날 → 마을 → [N, 전사, 평시 목표, 목표, 위협, 곳간 일, 무기]
  res.calls = res.calls || 0; res.patch = res.patch || [];
  const G = globalThis; let S = null; G.__T1815_C = null; G.__T1815_SITE = null;
  G.__T1815P = function (v, N, cap, counts, foodEquiv) { S = { v, N, cap, counts, foodEquiv }; };
  G.__T1815R = function (v, line, job, cands) {
    try {
      res.calls++;
      { const d0 = (v._world && v._world.day) | 0, b = Math.floor((d0 - 1) / 10) * 10 + 1, A = res.all || (res.all = {}), m = A[b] || (A[b] = {}), kk = (G.__T1815_C || '?') + ':' + line + ':' + job; m[kk] = (m[kk] || 0) + 1; }
      const F = G.__T1815_FN; if (!S || S.v !== v || !F) return job;
      const d = (v._world && v._world.day) | 0, c = S.counts, T = F.warriorTarget(v), W = c.warrior || 0;
      if (W < T) {
        const k = v.name + '|' + d;
        const food = S.foodEquiv > S.N * 40, weap = (v.storage.weapon || 0) >= W + 1, slot = F.hasSlot(v, 'warrior', S.cap, c);
        const ts = v.tradeStats || {}; const seen = Math.max(0.5, ts.caravansSent || 0), rr = Math.min(0.9, (ts.caravansRaided || 0) / seen);
        const cand = seen > 1 && rr > 0.05;
        const g = res.gate[k] || (res.gate[k] = [0, 0, 0, 0, 0, 0]);
        g[0]++; if (!food) g[1]++; if (!weap) g[2]++; if (!slot) g[3]++; if (food && weap && slot) g[4]++; if (!cand) g[5]++;
        let key = (G.__T1815_C || '?') + ':' + line + ':' + job + ':' + (!food ? 'f' : !weap ? 'w' : !slot ? 's' : 'o') + (cand ? 'c' : '');
        if (line === 8553 && cands) { const i = cands.findIndex(x => x[0] === 'warrior'); key += i < 0 ? ':w-' : ':w' + i; }
        const m = res.vd[k] || (res.vd[k] = {}); m[key] = (m[key] || 0) + 1;
      }
    } catch (e) { res.err = String(e && e.stack || e).slice(0, 300); }
    return job;
  };
  G.__T1815X = function (npc, newJob, day, v) {
    try {
      const site = G.__T1815_SITE; G.__T1815_SITE = null;
      if (npc._warDraft) return;
      const F = G.__T1815_FN, o = npc.currentJob;
      const SM = (j) => j === 'smith' || j === 'weaponsmith' || j === 'armorsmith';
      if (SM(o) !== SM(newJob)) (res.smev || (res.smev = [])).push({ d: day | 0, v: v && v.name, dir: SM(newJob) ? 'in' : 'out', from: o, to: newJob, site: G.__T1815_SITE || G.__T1815_C || '?' });
      if ((o === 'warrior') === (newJob === 'warrior')) return;
      const e = { d: day | 0, v: v && v.name, dir: newJob === 'warrior' ? 'in' : 'out', from: o, to: newJob, site: site || G.__T1815_C || '?',
        W: v && v.counts && (v.counts.warrior || 0), T: v && F ? F.warriorTarget(v) : null, weap: v && +(v.storage.weapon || 0).toFixed(2), N: v && v.npcs.length };
      if (e.dir === 'out' && !site) e.stack = String(new Error().stack).split('\n').slice(2, 6).map(s => s.trim().replace(/\(.*\//, '(')).join(' < ');
      res.ev.push(e);
    } catch (e) { res.err = String(e && e.stack || e).slice(0, 300); }
  };
  G.__T1820V = function (v, day, need, w, bestIdx, bestCost) {
    try { const F = G.__T1815_FN; const best = v.npcs[bestIdx]; if (!best || best.currentJob !== 'warrior') return;
      const rows = v.npcs.map((n) => { let why = null; if (n.currentJob === need) why = 'need'; else if (n.captive && F.CAPTIVE_JOB_BAN[need]) why = 'captive'; else if (day - n.lastJobChangeDay < F.JOB_SWITCH_COOLDOWN) why = 'cool'; return { job: n.currentJob, why, cost: why ? null : +F.opportunityCost(n, v, w).toFixed(4), since: day - n.lastJobChangeDay }; });
      const sum = {}; for (const r of rows) { const k = r.why || 'cand'; sum[k] = (sum[k] || 0) + 1; }
      (res.val || (res.val = [])).push({ d: day | 0, v: v.name, need, bestCost: +bestCost.toFixed(4), W: v.counts.warrior || 0, T: F.warriorTarget(v), weap: +(v.storage.weapon || 0).toFixed(2), fd: +(F.totalFoodEquivalent(v) / v.npcs.length).toFixed(1), sum, cands: rows.filter((r) => !r.why).sort((a, b) => a.cost - b.cost).slice(0, 8), warriors: rows.filter((r) => r.job === 'warrior') });
    } catch (e) { res.err = String(e && e.stack || e).slice(0, 300); }
  };
  const _c = Module.prototype._compile;
  Module.prototype._compile = function (content, filename) {
    if (/economy-sim/.test(filename)) (res.seen || (res.seen = [])).push(filename + '|' + process.pid);
    if (/sim[\/\\]economy-sim\.js$/.test(filename)) {
      const L = content.split('\n'); const P = (n, f) => { const a = L[n - 1]; const b = f(a); if (a === b) throw new Error('T1815 patch miss ' + n); L[n - 1] = b; res.patch.push(n); };
      const find = (re, from) => { for (let i = (from || 1) - 1; i < L.length; i++) if (re.test(L[i])) return i + 1; throw new Error('T1820 find miss ' + re); };
      const fnOf = (n) => { for (let i = n - 1; i >= 0; i--) { const m = /^function (\w+)/.exec(L[i]); if (m) return m[1]; } return '?'; };
      const p0 = find(/^function pickDeficitJob_rational\(v, world\) \{/); let p1 = p0 + 1; while (L[p1 - 1] !== '}') p1++;
      res.pickRange = [p0, p1];
      for (let n = p0 + 1; n < p1; n++) {
        const s0 = L[n - 1];
        if (/return _cands\[0\]\[0\];/.test(s0)) { P(n, s => s.replace('return _cands[0][0];', 'return globalThis.__T1815R(v, ' + n + ', _cands[0][0], _cands);')); res.candLine = n; continue; }
        const ci = s0.indexOf('//'), code = ci < 0 ? s0 : s0.slice(0, ci); if (/\breturn\b/.test(code)) P(n, s => code.replace(/\breturn ([^;]*);/g, (m, x) => 'return globalThis.__T1815R(v, ' + n + ', ' + x + ');') + (ci < 0 ? '' : s0.slice(ci)));
      }
      P(find(/^  if \(T1650_WOOD_VALUE\) cap\.lumberjack = 0;/, p0), s => 'globalThis.__T1815P(v, N, cap, counts, foodEquiv); ' + s);
      res.warLines = []; for (let n = p0; n < p1; n++) if (/'warrior'\)/.test(L[n - 1])) res.warLines.push(n);
      for (let n = 1; n <= L.length; n++) { if (/const picker = (v\._world && v\._world|world && world)\.picker === 'rational'/.test(L[n - 1])) { const f = fnOf(n); P(n, s => 'globalThis.__T1815_C = "' + (f === 'autoSwitchJob' ? 'switch' : f === 'tickVillage' ? 'birth' : f === 't1650Unjob' ? 't1650' : f) + '"; ' + s); } }
      P(find(/^  const need = pickDeficitJob_rational\(v, world\);/), s => 'globalThis.__T1815_C = "t1226"; ' + s);
      const sw = find(/^function switchNPCJob\(/); P(find(/^  const oldJob = npc\.currentJob;/, sw), s => 'globalThis.__T1815X(npc, newJob, day, v); ' + s);
      const as = find(/^function autoSwitchJob\(/);
      P(find(/switchNPCJob\(n, opts\[0\]\[0\], day, v\);/, as), s => s.replace('switchNPCJob(n,', 'globalThis.__T1815_SITE = "demob"; switchNPCJob(n,'));
      const o1 = find(/switchNPCJob\(v\.npcs\[bestIdx\], need, day, v\);/, as); P(o1, s => s.replace('switchNPCJob(', 'globalThis.__T1815_SITE = "opp545"; switchNPCJob('));
      const o2 = find(/switchNPCJob\(v\.npcs\[bestIdx\], need, day, v\);/, o1 + 1); P(o2, s => s.replace('switchNPCJob(', 'globalThis.__T1815_SITE = "opp"; switchNPCJob('));
      // [T1820 덧붙임] 값 칸: 가장 싼 사람을 고른 뒤(`if (bestIdx >= 0) {`) 후보마다 값 · 건넌 까닭
      P(find(/^  if \(bestIdx >= 0\) \{/, as), s => 'globalThis.__T1820V && globalThis.__T1820V(v, day, need, w, bestIdx, bestCost); ' + s);
      { const fl = find(/^  const fuelNeed = _homeN \* _firewoodPC\(\)/); P(fl, s => s.replace('(T1815_FORGE_FIRE_ONCE ? t1815ForgeShare(v, smelters) : smelters * SMELT_FUEL_PER);', '(v._t1871F = (T1815_FORGE_FIRE_ONCE ? t1815ForgeShare(v, smelters) : smelters * SMELT_FUEL_PER)); v._t1871S0 = smelters * SMELT_FUEL_PER; v._t1871N = fuelNeed;')); res.fuelLine = fl; }
      content = L.join('\n') + '\n;globalThis.__T1815_FN = { warriorTarget, hasSlot, opportunityCost, JOB_SWITCH_COOLDOWN, totalFoodEquivalent, CAPTIVE_JOB_BAN, toolDepCount };\n';
    }
    return _c.call(this, content, filename);
  };
  // 날 줄: 장부 scanDay(war-hook2 와 같은 자리)
  const Ev = require('/home/user/wt-farm/server/events'), mk = Ev.createLedger;
  Ev.createLedger = function () {
    const Lg = mk.apply(this, arguments), sd = Lg.scanDay;
    Lg.scanDay = function (world) {
      try { const F = G.__T1815_FN, d = world.day | 0, row = {};
        if (process.env.T1871_FAKE && d === 101 && !res.fake) { const K = process.env.T1871_FAKE, vs = (world.villages || []).filter(v => (v.npcs || []).length);
          // 날 101 광산1 통나무 0(첫 판 m0 에서 잼) → 통나무: 야금공 있는 마을 가운데 제련 통나무 누계가 가장 큰 곳(통나무 ≥ 10) · 쌀: 쌀 ≥ 40 인 마을 가운데 사람이 가장 많은 곳
          const sm = v => ((v.counts || {}).smith || 0) + ((v.counts || {}).weaponsmith || 0) + ((v.counts || {}).armorsmith || 0);
          const v = K === 'wood0' ? vs.find(v => v.name === '광산1')
            : K === 'wood' ? vs.slice().sort((a, b) => (b.storage.wood || 0) - (a.storage.wood || 0))[0]
            : K === 'char' ? vs.find(v => v.name === '광산1')
            : vs.slice().sort((a, b) => (b.storage.rice || 0) - (a.storage.rice || 0))[0];   // 날 101 쌀 40 넘는 마을 없음(가장 많은 곳 농촌4 34.5) → 쌀이 가장 많은 마을에서 있는 만큼(40 상한)
          const key = K === 'rice' ? 'rice' : K === 'char' ? 'charcoal' : 'wood', amt = K === 'rice' ? 40 : 10, before = v ? (v.storage[key] || 0) : 0, take = Math.min(amt, before);
          if (v) v.storage[key] = before - take; res.fake = { d, v: v && v.name, key, before, take, N: v && v.npcs.length, sm: v && sm(v), cands: vs.map(x => [x.name, x.npcs.length, sm(x), +(x.storage.wood || 0).toFixed(1), +(x.storage.rice || 0).toFixed(1), +(x._smeltFuelWood || 0).toFixed(1), +(x.storage.charcoal || 0).toFixed(1), +(x.storage.food || 0).toFixed(1)]) }; }
        if (false) { const v = null, key = '', before = 0, take = 0;
          v.storage[key] = before - take; res.fake = { d, v: v.name, key, before, take, N: v.npcs.length, keys: Object.keys(v.storage).filter(k => v.storage[k] > 0).slice(0, 40) }; }
        if (F) for (const v of world.villages || []) { const N = (v.npcs || []).length; if (!N) continue;
          const ts = v.tradeStats || {}; const sent = Math.max(1, ts.caravansSent || 0), rr = Math.min(0.9, (ts.caravansRaided || 0) / sent);
          const E = require('/home/user/wt-farm/sim/economy-sim');
          row[v.name] = [N, (v.counts && v.counts.warrior) || 0, Math.max(1, Math.round(N * 0.03)), F.warriorTarget(v), (rr > 0.03 || (ts.tradersKilled || 0) > 0) ? 1 : 0, +(E.totalFoodEquivalent ? E.totalFoodEquivalent(v) / N : -1).toFixed(1), +((v.storage && v.storage.weapon) || 0).toFixed(1)]; }
        res.day[d] = row;
        { const E = require('/home/user/wt-farm/sim/economy-sim'), x = {}; for (const v of world.villages || []) { const N = (v.npcs || []).length; if (!N) continue; const c = v.counts || {}, st = v.storage || {};
            const td = G.__T1815_FN.toolDepCount(v), tools = (st.tool || 0) + (st.bronze_tool || 0) + (st.iron_tool || 0);
            x[v.name] = [E.t1363StoneShort(v) ? 1 : 0, E.t1363ToolCrit(v) ? 1 : 0, td ? +(tools / td).toFixed(3) : null, (c.smith || 0) + (c.weaponsmith || 0) + (c.armorsmith || 0), c.smith || 0, +(v._bronzeWeaponMade || 0).toFixed(3), +(v._smeltFuelCh || 0).toFixed(3), +(v._smeltFuelWood || 0).toFixed(3), +((v._consDay && v._consDay.wood) || 0).toFixed(3), v._fuelCov != null ? +v._fuelCov.toFixed(3) : null, v._fdDeadTot || 0, +(v._stoneWeaponMade || 0).toFixed(3), +(v._t1871F || 0).toFixed(4), +(v._t1871S0 || 0).toFixed(4), +(v._t1871N || 0).toFixed(4), +((st.wood) || 0).toFixed(3), c.lumberjack || 0]; }
          (res.dx || (res.dx = {}))[d] = x; }
        if (d % 10 === 0) fs.writeFileSync(OUT, JSON.stringify(res));
      } catch (e) { res.err = String(e && e.stack || e).slice(0, 300); }
      return sd.apply(this, arguments);
    };
    return Lg;
  };
  process.on('exit', () => { try { fs.writeFileSync(OUT, JSON.stringify(res)); } catch (e) { } });
}
