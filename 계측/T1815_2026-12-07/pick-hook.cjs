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
      if ((o === 'warrior') === (newJob === 'warrior')) return;
      const e = { d: day | 0, v: v && v.name, dir: newJob === 'warrior' ? 'in' : 'out', from: o, to: newJob, site: site || G.__T1815_C || '?',
        W: v && v.counts && (v.counts.warrior || 0), T: v && F ? F.warriorTarget(v) : null, weap: v && +(v.storage.weapon || 0).toFixed(2), N: v && v.npcs.length };
      if (e.dir === 'out' && !site) e.stack = String(new Error().stack).split('\n').slice(2, 6).map(s => s.trim().replace(/\(.*\//, '(')).join(' < ');
      res.ev.push(e);
    } catch (e) { res.err = String(e && e.stack || e).slice(0, 300); }
  };
  const _c = Module.prototype._compile;
  Module.prototype._compile = function (content, filename) {
    if (/economy-sim/.test(filename)) (res.seen || (res.seen = [])).push(filename + '|' + process.pid);
    if (/sim[\/\\]economy-sim\.js$/.test(filename)) {
      const L = content.split('\n'); const P = (n, f) => { const a = L[n - 1]; const b = f(a); if (a === b) throw new Error('T1815 patch miss ' + n); L[n - 1] = b; res.patch.push(n); };
      for (let n = 8361; n <= 8554; n++) {
        if (n === 8553) { P(n, s => s.replace('return _cands[0][0];', 'return globalThis.__T1815R(v, 8553, _cands[0][0], _cands);')); continue; }
        { const s0 = L[n - 1], ci = s0.indexOf('//'), code = ci < 0 ? s0 : s0.slice(0, ci); if (/\breturn\b/.test(code)) P(n, s => code.replace(/\breturn ([^;]*);/g, (m, x) => 'return globalThis.__T1815R(v, ' + n + ', ' + x + ');') + (ci < 0 ? '' : s0.slice(ci))); }
      }
      P(8365, s => 'globalThis.__T1815P(v, N, cap, counts, foodEquiv); ' + s);
      P(7177, s => 'globalThis.__T1815_C = "birth"; ' + s);
      P(8743, s => 'globalThis.__T1815_C = "switch"; ' + s);
      P(8632, s => 'globalThis.__T1815_C = "t1226"; ' + s);
      P(4112, s => 'globalThis.__T1815_C = "t1650"; ' + s);
      P(5107, s => 'globalThis.__T1815X(npc, newJob, day, v); ' + s);
      P(8759, s => s.replace('switchNPCJob(n,', 'globalThis.__T1815_SITE = "demob"; switchNPCJob(n,'));
      P(8802, s => s.replace('switchNPCJob(', 'globalThis.__T1815_SITE = "opp545"; switchNPCJob('));
      P(8811, s => s.replace('switchNPCJob(', 'globalThis.__T1815_SITE = "opp"; switchNPCJob('));
      content = L.join('\n') + '\n;globalThis.__T1815_FN = { warriorTarget, hasSlot };\n';
    }
    return _c.call(this, content, filename);
  };
  // 날 줄: 장부 scanDay(war-hook2 와 같은 자리)
  const Ev = require('/home/user/wt-farm/server/events'), mk = Ev.createLedger;
  Ev.createLedger = function () {
    const Lg = mk.apply(this, arguments), sd = Lg.scanDay;
    Lg.scanDay = function (world) {
      try { const F = G.__T1815_FN, d = world.day | 0, row = {};
        if (F) for (const v of world.villages || []) { const N = (v.npcs || []).length; if (!N) continue;
          const ts = v.tradeStats || {}; const sent = Math.max(1, ts.caravansSent || 0), rr = Math.min(0.9, (ts.caravansRaided || 0) / sent);
          const E = require('/home/user/wt-farm/sim/economy-sim');
          row[v.name] = [N, (v.counts && v.counts.warrior) || 0, Math.max(1, Math.round(N * 0.03)), F.warriorTarget(v), (rr > 0.03 || (ts.tradersKilled || 0) > 0) ? 1 : 0, +(E.totalFoodEquivalent ? E.totalFoodEquivalent(v) / N : -1).toFixed(1), +((v.storage && v.storage.weapon) || 0).toFixed(1)]; }
        res.day[d] = row;
        if (d % 10 === 0) fs.writeFileSync(OUT, JSON.stringify(res));
      } catch (e) { res.err = String(e && e.stack || e).slice(0, 300); }
      return sd.apply(this, arguments);
    };
    return Lg;
  };
  process.on('exit', () => { try { fs.writeFileSync(OUT, JSON.stringify(res)); } catch (e) { } });
}
