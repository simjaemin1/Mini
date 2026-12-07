// (@regress 없음 — 계측 훅 · 러너 밖 · T1781 할 일 2 · 판정 0 · 제품 무접촉)
// === scripts/t1781-job.cjs — 사람의 직업을 바꾸는 줄이 무엇을 읽고 누구를 어디로 옮겼나를 적는다 — 읽기만 ===
//   존 아이가 `sim/economy-sim.js` 를 읽는 순간 메모리 안 글자에 호출을 끼운다(앵커가 글자 그대로 한 번씩 없으면 던진다). 세계에 쓰는 것 0.
//     ① 피커 첫 줄 뒤 — 갈래 = 'gate'(기근 블록 · 한계 후보 앞 이른 return)
//     ② 기근 블록 `foodOpts.sort` 앞 — 갈래 = 'famine' · 그 표(일 · 값)
//     ③ 한계 후보 `_cands.sort` 앞 — 갈래 = 'marginal' · 위 넷
//     ④ autoSwitchJob `if (bestIdx >= 0) {` 앞 — 내줄 사람(가장 싼 기회비용) · 일마다 가장 싼 값 · 모자란 일 값 · 식량 안보
//     ⑤ switchNPCJob 첫 줄(징발 뒤) — 옛 일 → 새 일 · 부른 줄(스택의 줄 번호 → 이름)
//     ⑥ 출생 `createNPC` 앞 — 새 사람의 일 · 그때 갈래
//     ⑦ `const dailyFoodProd = …` 앞 — 그날 생산 버퍼를 일마다 식량 등가로(JOBS 의 output · byproduct 품목)
//     ⑧ `// 7) 직업 자율 전환` 앞 — 사람 · 곳간 · 일마다 사람 · 자리 · 문턱 · 값표 · 도구 · 그날 박자 · 캐러밴/거래 장부의 도구
//   T1781_OUT=<파일.json.gz>
'use strict';
const OUT = process.env.T1781_OUT;
if (OUT && /zone\.js$/.test(process.argv[1] || '')) {
  const path = require('path'), fs = require('fs'), zlib = require('zlib'), Module = require('module');
  const EF = path.join(process.cwd(), 'sim', 'economy-sim.js');
  const R3 = (x) => (x == null || !isFinite(x)) ? null : Math.round(x * 1000) / 1000;
  const FOOD = ['farmer', 'fisher', 'hunter', 'forager'];
  const PK = ['food', 'fish', 'meat', 'hide', 'wheat', 'rice', 'barley', 'millet', 'tool'];
  const rows = [], sw = [], dn = [], born = [], car = [], tl = [];
  const cur = new Map();
  let lineLab = null, flags = null, lastDay = -1;
  const seenC = new WeakSet(), seenT = new WeakSet();
  const H = globalThis.__t1781 = {
    br: null, op: null, pend: null, X: {},
    gate() { H.br = 'gate'; H.op = null; },
    famine(opts) { H.br = 'famine'; H.op = opts.map((o) => [o[0], R3(o[1])]); },
    marg(c) { H.br = 'marginal'; H.op = c.slice().sort((a, b) => b[1] - a[1]).slice(0, 4).map((o) => [o[0], R3(o[1])]); },
    donor(v, day, need, bestIdx, bestCost, w) {
      const X = H.X, N = v.npcs.length || 1;
      const mins = {};
      for (const n of v.npcs) { if (!FOOD.includes(n.currentJob)) continue; const c = X.opp(n, v, w); if (!(mins[n.currentJob] <= c)) mins[n.currentJob] = R3(c); }
      const fe = X.fe(v);
      const foodSec = fe > N * X.days(v, null, 30, 'foodsec');
      let nv = null; try { nv = R3(X.nv(v, need, w)); } catch (e) { nv = null; }
      H.pend = { d: day | 0, v: v.name, need, br: H.br, op: H.op, from: bestIdx >= 0 ? v.npcs[bestIdx].currentJob : null, cost: R3(bestCost), mins, nv, foodSec, wf: R3(w('food')), wfi: R3(w('fish')), moved: 0 };
      dn.push(H.pend);
    },
    sw(npc, newJob, day, v) {
      if (!v) return;
      const st = (new Error().stack || '').split('\n');
      let lab = '?';
      for (let i = 1; i < st.length; i++) {
        if (!/switchNPCJob/.test(st[i])) continue;
        const m = /economy-sim\.js:(\d+):\d+/.exec(st[i + 1] || ''); if (m) lab = (lineLab && lineLab[+m[1]]) || ('L' + m[1]);
        break;
      }
      const e = { d: day | 0, v: v.name, o: npc.currentJob, n: newJob, lab, br: H.br };
      if (lab === 'normal' && H.pend && H.pend.v === v.name && H.pend.d === (day | 0)) { H.pend.moved++; e.cost = H.pend.cost; }
      sw.push(e);
    },
    born(v, day, job) { born.push({ d: day | 0, v: v.name, j: job, br: H.br, op: H.op }); },
    prod(v, buf) {
      const X = H.X, o = {};
      for (const k of Object.keys(buf || {})) { const q = buf[k]; if (!(q > 0)) continue; const e = X.tfpe({ [k]: q }, v); if (!(e > 0)) continue; const j = X.itemJob[k] || 'other'; o[j] = (o[j] || 0) + e; }
      for (const j in o) o[j] = R3(o[j]);
      cur.set(v.name, o);
    },
    e(v, day) {
      const X = H.X, N = v.npcs.length || 1, w0 = v._world || {};
      if (!flags) flags = X.flags(w0);
      const fe = X.fe(v);
      const c = {}; for (const n of v.npcs) c[n.currentJob] = (c[n.currentJob] || 0) + 1;
      const cap = X.cap(v); const capF = {}; for (const j of FOOD.concat(['lumberjack', 'miner'])) capF[j] = cap[j];
      let iv = (w0.autoSwitchInterval) || 7, mult = 1;
      const famThr = N * X.days(v, null, 30, 'famine'), swThr = N * X.days(v, day, 30, 'switch');
      if (fe < N * 10) { iv = 1; mult = 2; } else if (fe < swThr) iv = 10;
      const pt = (typeof w0.priceFn === 'function') ? w0.priceFn(v) : null;
      const p = {}; if (pt) for (const k of PK) p[k] = R3(pt[k]);
      const st = v.storage || {};
      rows.push({ d: day | 0, v: v.name, N: v.npcs.length, fe: R3(fe), c, cap: capF, famThr: R3(famThr), swThr: R3(swThr), iv, mult, swd: (day % iv) === 0 ? 1 : 0,
        p, tools: [R3(st.tool || 0), R3(st.bronze_tool || 0), R3(st.iron_tool || 0)], deps: X.deps(v), prod: cur.get(v.name) || null,
        land: day === 0 ? { fert: R3(v.land.fertility), water: R3(v.land.water), game: R3(v.land.game) } : undefined });
      cur.delete(v.name);
      if (day !== lastDay) {
        lastDay = day;
        for (const k of (w0.caravans || [])) {
          if (!k || seenC.has(k)) continue; seenC.add(k);
          const b = k.basket || [{ res: k.giveRes, amt: k.giveAmt }];
          const tq = b.filter((it) => /tool/.test(it.res || ''));
          if (!tq.length) continue;
          car.push({ d: day | 0, id: k.id, from: k.from && k.from.name, to: k.to && k.to.name, dep: k.departDay, arr: k.arriveDay, tools: tq.map((it) => [it.res, R3(it.amt), R3(it.pFrom)]),
            basket: b.map((it) => [it.res, R3(it.amt)]), ret: (k._t1136 && k._t1136.ret || []).map((x) => [x.res, R3(x.amt)]), how: k._t1136 && k._t1136.how });
        }
        for (const r of (w0.tradeLog || [])) {
          if (!r || typeof r !== 'object' || seenT.has(r)) continue; seenT.add(r);
          let s; try { s = JSON.stringify(r, (key, val) => (val && typeof val === 'object' && val.npcs) ? (val.name || '?') : val); } catch (e) { continue; }
          if (!/tool/.test(s)) continue;
          tl.push({ d: day | 0, s: s.slice(0, 900) });
        }
      }
    },
  };
  function patch(src) {
    const cnt = (s, a) => s.split(a).length - 1;
    const A = {
      g: 'function pickDeficitJob_rational(v, world) {\n',
      f: '    foodOpts.sort((a, b) => b[1] - a[1]);\n    if (foodOpts.length > 0) return foodOpts[0][0];\n',
      m: '  _cands.sort((a, b) => b[1] - a[1]);\n  if (_cands.length > 0) return _cands[0][0];\n  return null;\n}\n',
      d: '  if (bestIdx >= 0) {\n',
      s: '  if (npc._warDraft) return;\n  const oldJob = npc.currentJob;\n',
      b: '    const npc = createNPC({ job: newJob, inheritSkill: apprenticeInherit(v, newJob) });',
      p: '  const dailyFoodProd = totalFoodProductionEquivalent(',
      e: '  // 7) 직업 자율 전환',
    };
    for (const a of Object.values(A)) { const c = cnt(src, a); if (c !== 1) throw new Error('t1781-job 앵커가 ' + c + '번: ' + a.slice(0, 60)); }
    src = src.replace(A.g, A.g + '  globalThis.__t1781.gate();\n');
    src = src.replace(A.f, '    globalThis.__t1781.famine(foodOpts);\n' + A.f);
    src = src.replace(A.m, '  globalThis.__t1781.marg(_cands);\n' + A.m);
    src = src.replace(A.d, '  globalThis.__t1781.donor(v, day, need, bestIdx, bestCost, w);\n' + A.d);
    src = src.replace(A.s, '  if (npc._warDraft) return;\n  globalThis.__t1781.sw(npc, newJob, day, v);\n  const oldJob = npc.currentJob;\n');
    src = src.replace(A.b, '    globalThis.__t1781.born(v, day, newJob);\n' + A.b);
    src = src.replace(A.p, '  globalThis.__t1781.prod(v, dailyProduction);\n' + A.p);
    src = src.replace(A.e, '  globalThis.__t1781.e(v, day);\n' + A.e);
    // switchNPCJob 을 부르는 줄 → 이름(원래 파일 차례: t1650Unjob · 촌장 · T1226 · 작은 마을 · 무장 못 한 전사 · T1545 · 보통)
    const L = src.split('\n'), calls = [];
    for (let i = 0; i < L.length; i++) if (/switchNPCJob\(/.test(L[i]) && !/^function switchNPCJob/.test(L[i]) && !/^\s*\/\//.test(L[i])) calls.push(i + 1);
    const NAMES = ['t1650Unjob', 'chief', 't1226', 'small', 'demob', 't1545', 'normal'];
    lineLab = {}; calls.forEach((ln, k) => { lineLab[ln] = NAMES[k] || ('c' + k); });
    globalThis.__t1781CallLines = calls.length;
    return src + '\nObject.assign(globalThis.__t1781.X, { fe: totalFoodEquivalent, tfpe: totalFoodProductionEquivalent, opp: opportunityCost, nv: _needValueOf, days: t1419Days, cap: jobCapacity, deps: toolDepCount,\n' +
      '  itemJob: (() => { const m = {}; for (const j of ["farmer", "fisher", "hunter", "forager"]) { const d = JOBS[j]; if (d.output && !m[d.output]) m[d.output] = j; for (const k of Object.keys(d.byproduct || {})) if (!m[k]) m[k] = j; } return m; })(),\n' +
      '  flags: (w) => { const f = {}; const T = (n, fn) => { try { f[n] = fn(); } catch (e) { f[n] = "?"; } };\n' +
      '    T("T1545_JOB_SCALE", () => T1545_JOB_SCALE); T("t1226On", () => t1226On()); T("T1408_FARM_VALUE", () => T1408_FARM_VALUE); T("T1421_FARM_DIV", () => T1421_FARM_DIV);\n' +
      '    T("T1419_FOOD_NEED", () => T1419_FOOD_NEED); T("T1363_FAMINE_TOOLS", () => T1363_FAMINE_TOOLS); T("T1374_FAMINE_HARV", () => T1374_FAMINE_HARV); T("T1156_SPECIALTY_JOB", () => T1156_SPECIALTY_JOB);\n' +
      '    T("T1452_AHEAD", () => T1452_AHEAD); T("T1518_FUEL_COLD", () => T1518_FUEL_COLD); T("T1283_WOOD_DEMAND", () => T1283_WOOD_DEMAND); T("T1148_FUEL_JOB", () => T1148_FUEL_JOB);\n' +
      '    T("T1650_WOOD_VALUE", () => T1650_WOOD_VALUE); T("allocRealOn", () => allocRealOn()); T("STONE_NET_ON", () => STONE_NET_ON); T("TOOLBOOT_ON", () => TOOLBOOT_ON); T("SWITCH2_ON", () => SWITCH2_ON);\n' +
      '    T("fuelGateOn", () => fuelGateOn()); T("T1422_SIDE_WORK", () => T1422_SIDE_WORK); T("picker", () => w.picker); T("autoSwitchInterval", () => w.autoSwitchInterval); T("allocFn", () => typeof w.allocFn); T("JOB_SWITCH_COOLDOWN", () => JOB_SWITCH_COOLDOWN);\n' +
      '    return f; } });\n';
  }
  const _p = Module._extensions['.js'];
  Module._extensions['.js'] = function (m, filename) {
    if (filename === EF) { const _c = m._compile; m._compile = function (src, fn) { return _c.call(this, patch(src), fn); }; }
    return _p(m, filename);
  };
  process.on('exit', () => { try { fs.writeFileSync(OUT, zlib.gzipSync(JSON.stringify({ flags, callLines: globalThis.__t1781CallLines, rows, sw, dn, born, car, tl }))); } catch (e) { /* 무시 */ } });
}
