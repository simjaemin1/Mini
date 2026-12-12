// T2109 = obs94 + 갑옷장이 · 대장장이 장부(사람 · 낸 것 · 못 낸 까닭 · 세운 문 · 간 곳 · 목표 · 청동 자격 · T1580 부름) / 옛: T2094 = obs87 + 제품 손잡이 줄 닻 고침 · 실제 석공 하루(pOut) · 대장장이 · 갑옷장이 식 닳음 ↔ 실제(쓰는 닳음 · 썩음) 칸 / 옛: T2087 = obs84 + 석공 수 식 칸(masonTarget · 그 도구 몫 · 무기 몫 · 식 닳음 · 목표 곳간 · 석검 만듦 · 식량 문 · 돌 문 · 덮개) · T2084 연장 장부 관찰기(제품 0 · 값 무변 · 메모리 안 글자 덧붙임 · 읽기만) — NODE_OPTIONS 맨 앞.
//   서버 존 안(SBC_HOOK=1 · T577_OUT) · T2087_OUT 있을 때만. 출력 T2087_OUT.<pid>
//   날마다 마을마다 C 칸: [사람, 도구 쓰는 이, 농부, 석공, 석기 곳간, 청동, 철, 돌 곳간, toolQ, 석공 만듦(_stoneToolMade 차 · 곱하기 앞 · 견줌만), 석공 만듦 곳간에 든 것(madeNet), 손수 만듦(_self),
//     쓰임 닳음(toolWear), 삭음(×0.0006), 제 캐러밴 실어 나감(cOut), 남이 실어 옴(cIn), 남의 캐러밴이 사 감(cSold), 제 캐러밴이 되사 옴(cBack),
//     제 바구니 나감(bOut), 바구니로 들어옴(bIn), 남의 바구니가 사 감(bSold), 세금(tax), 금고에서(vault), 농부 먹을 것 거둠, 곳간 날치, 석기 몫]
//   석기(`tool`)만 흐름을 센다(청동 · 철은 새로 안 만듦 · 곳간만).
'use strict';
if (process.env.SBC_HOOK === '1' && process.env.T577_OUT && process.env.T2087_OUT) {
  const path = require('path'), fs = require('fs'), Module = require('module');
  const ROOT = process.env.OBS25_ROOT || process.cwd(); const OUT = process.env.T2087_OUT + '.' + process.pid;
  const K = ['made', 'madeNet', 'self', 'wear', 'decay', 'cOut', 'cIn', 'cIn1', 'cSold', 'cBack', 'bOut', 'bIn', 'bSold', 'tax', 'vault', 'subs', 'rot', 'ffood', 'wUse', 'aUse', 'wRot', 'aRot', 'a_cOut', 'w_cOut', 'a_cIn', 'w_cIn', 'a_cIn1', 'w_cIn1', 'a_cSold', 'w_cSold', 'a_cBack', 'w_cBack', 'a_bOut', 'w_bOut', 'a_bIn', 'w_bIn', 'a_bSold', 'w_bSold', 'a_tax', 'w_tax', 'a_vault', 'w_vault'];
  const acc = new Map(); const add = (v, k, q) => { if (!v || !(q > 0)) return; let a = acc.get(v.name); if (!a) { a = {}; acc.set(v.name, a); } a[k] = (a[k] || 0) + q; };
  globalThis.__t84 = (v, r, q, k) => { try { if (r === 'tool') add(v, k, +q); else if (r === 'weapon' || r === 'armor') { if (k === 'rot' || k === 'use') add(v, r[0] + (k === 'rot' ? 'Rot' : 'Use'), +q); else add(v, r[0] + '_' + k, +q); } } catch (e) {} };
  globalThis.__t84f = (v, q) => { try { add(v, 'ffood', +q); } catch (e) {} };
  const E1 = [   // economy-sim.js — [찾을 글자, 바꿀 글자, 기대 수]
    ['  v.storage.tool = Math.max(0, v.storage.tool - toolWear);', '  { const __t84a = v.storage.tool || 0; v.storage.tool = Math.max(0, v.storage.tool - toolWear); if (globalThis.__t84) globalThis.__t84(v, \'tool\', __t84a - v.storage.tool, \'wear\'); }', 1],
    ['  if (v.storage.tool) v.storage.tool *= (1 - 0.0006);', '  if (v.storage.tool) { const __t84a = v.storage.tool; v.storage.tool *= (1 - 0.0006); if (globalThis.__t84) globalThis.__t84(v, \'tool\', __t84a - v.storage.tool, \'decay\'); }', 1],
    ['v.storage.tool = (v.storage.tool || 0) + _self;', 'v.storage.tool = (v.storage.tool || 0) + _self; if (globalThis.__t84) globalThis.__t84(v, \'tool\', _self, \'self\');', 2],
    ["      else { v.storage[r] = (v.storage[r] || 0) + (amt - tax); if (T2094_MASON_REAL_OUT && r === 'tool') v._t2094Day = (v._t2094Day || 0) + (amt - tax); }", "      else { v.storage[r] = (v.storage[r] || 0) + (amt - tax); if (T2094_MASON_REAL_OUT && r === 'tool') v._t2094Day = (v._t2094Day || 0) + (amt - tax); if (globalThis.__t84f && r === 'food' && npc.currentJob === 'farmer') globalThis.__t84f(v, amt); if (globalThis.__t84 && r === 'tool') globalThis.__t84(v, 'tool', amt - tax, 'madeNet'); if (globalThis.__t109p) globalThis.__t109p(v, npc, r, amt - tax); }", 1],
    ['    c.to.storage[c.giveRes] = (c.to.storage[c.giveRes] || 0) + deliveredGive;', '    c.to.storage[c.giveRes] = (c.to.storage[c.giveRes] || 0) + deliveredGive; if (globalThis.__t84) globalThis.__t84(c.to, c.giveRes, deliveredGive, \'cIn1\');', 1],
  ];
  E1.push(...[
    ["      const _melt = _alloyMelt(v);", "      const _melt = _alloyMelt(v); if (globalThis.__t109s) globalThis.__t109s(v, npc, _smelted > 0, _melt ? ((_smSwordStock < _bronzeArmoryCap || (T1333_EXPORT_CAST && _t1333ExportCast(v))) ? 'cast' : 'armoryFull') : 'noMetal');", 1],
    ["        _t932Note(v, npc, day);", "        _t932Note(v, npc, day); if (globalThis.__t109s) globalThis.__t109s(v, npc, true, 'smeltDay');", 1],
    ["function switchNPCJob(npc, newJob, day, v) {", "function switchNPCJob(npc, newJob, day, v) { if (globalThis.__t109sw) globalThis.__t109sw(v, npc, newJob, null);", 1],
    ["    const npc = createNPC({ job: newJob, inheritSkill: apprenticeInherit(v, newJob) });   // ★S4 명장 견습(세대 전승)", "    const npc = createNPC({ job: newJob, inheritSkill: apprenticeInherit(v, newJob) }); if (globalThis.__t109sw) globalThis.__t109sw(v, { currentJob: null }, newJob, 'birth');   // ★S4 명장 견습(세대 전승)", 1],
    ["    const newJob = pickInitialJob(best);\n    npc.currentJob = newJob;", "    const newJob = pickInitialJob(best); if (globalThis.__t109sw) globalThis.__t109sw(best, { currentJob: null }, newJob, 'migr');\n    npc.currentJob = newJob;", 1],
    ["      if ((T1188_ORE_SPLIT&&inp==='ore'?oreTotal(v):v.storage[inp]) < need) { inputMult = 0; break; }", "      if ((T1188_ORE_SPLIT&&inp==='ore'?oreTotal(v):v.storage[inp]) < need) { inputMult = 0; if (globalThis.__t109i) globalThis.__t109i(v, npc, inp); break; }", 1],
    ["      if (jdef.stockCap && (v.storage[jdef.output] || 0) >= jdef.stockCap(v)) { continue; }", "      if (jdef.stockCap && (v.storage[jdef.output] || 0) >= jdef.stockCap(v)) { if (globalThis.__t109i) globalThis.__t109i(v, npc, 'cap'); continue; }", 1],
    ["function _t1580MasonUse(v, nMason) {", "function _t1580MasonUse(v, nMason) { if (globalThis.__t109m) globalThis.__t109m();", 1],
  ]);
  const E2 = [   // economy-sim-v2.js
    ['    v.storage[r] = Math.max(0, have - Math.min(wear, have));\n  }\n}', '    v.storage[r] = Math.max(0, have - Math.min(wear, have)); if (globalThis.__t84) globalThis.__t84(v, r, have - v.storage[r], \'use\');\n  }\n}', 1],
    ['    av.storage[r] -= q;', '    av.storage[r] -= q; if (globalThis.__t84) globalThis.__t84(av, r, q, \'bOut\');', 1],
    ['      B.storage[it.res] = (B.storage[it.res] || 0) + qs;', '      B.storage[it.res] = (B.storage[it.res] || 0) + qs; if (globalThis.__t84) globalThis.__t84(B, it.res, qs, \'bIn\');', 1],
    ['    B.storage[r] = (B.storage[r] || 0) - n;', '    B.storage[r] = (B.storage[r] || 0) - n; if (globalThis.__t84) globalThis.__t84(B, r, n, \'bSold\');', 1],
    ['      a.v.storage[cand.res] -= N_units;', '      a.v.storage[cand.res] -= N_units; if (globalThis.__t84) globalThis.__t84(a.v, cand.res, N_units, \'cOut\');', 1],
    ['    c.to.storage[c.giveRes] = (c.to.storage[c.giveRes] || 0) + deliveredGive;', '    c.to.storage[c.giveRes] = (c.to.storage[c.giveRes] || 0) + deliveredGive; if (globalThis.__t84) globalThis.__t84(c.to, c.giveRes, deliveredGive, \'cIn\');', 1],
    ['      c.to.storage[returnRes] = (c.to.storage[returnRes] || 0) - _buy.qty;', '      c.to.storage[returnRes] = (c.to.storage[returnRes] || 0) - _buy.qty; if (globalThis.__t84) globalThis.__t84(c.to, returnRes, _buy.qty, \'cSold\');', 1],
    ['  c.from.storage[res] = (c.from.storage[res] || 0) + received;', '  c.from.storage[res] = (c.from.storage[res] || 0) + received; if (globalThis.__t84) globalThis.__t84(c.from, res, received, \'cBack\');', 1],
    ['    c.from.storage[res] -= tradeTax;', '    c.from.storage[res] -= tradeTax; if (globalThis.__t84) globalThis.__t84(c.from, res, tradeTax, \'tax\');', 1],
    ['  if (n > 0) { v.treasury[r] -= n; v.storage[r] = (v.storage[r] || 0) + n; }', '  if (n > 0) { v.treasury[r] -= n; v.storage[r] = (v.storage[r] || 0) + n; if (globalThis.__t84) globalThis.__t84(v, r, n, \'vault\'); }', 1],
    ['    v.storage[r] = have - take;\n    // 부족분은 누락', '    v.storage[r] = have - take; if (globalThis.__t84) globalThis.__t84(v, r, take, \'subs\');\n    // 부족분은 누락', 1],
    ['    v.storage[r] = s * (1 - rate);\n  }', '    v.storage[r] = s * (1 - rate); if (globalThis.__t84) globalThis.__t84(v, r, s * rate, \'rot\');\n  }', 1],
  ];
  if (process.env.T2087_ARM === '1') E1.push(['  let need = wearPerDay / perMasonOut + deficit / (perMasonOut * 50);', '  const __t87p = globalThis.__t87o ? globalThis.__t87o(v) : perMasonOut; let need = wearPerDay / __t87p + deficit / (__t87p * 50);   // ★[T2087 훅 팔] 도구 몫의 석공 1인 만듦 = 이 마을 석공이 실제로 곳간에 넣은 석기 누계 ÷ 석공-날(덮개 안 선 날 · 곳간 ÷ 일꾼 ≤ 2.5) · 없으면 종전 0.5', 1]);
  const CUM = new Map(); if (process.env.T2087_ARM === '1') globalThis.__t87o = (v) => { const c = CUM.get(v.name); return (c && c[1] > 0 && c[0] > 0) ? c[0] / c[1] : 0.5; };
  const J9 = new Map(); const SW = []; let T1580N = 0; const J9K = ['armorsmith', 'smith'];
  const j9 = (v) => { let a = J9.get(v.name); if (!a) { a = { arProd: 0, smProd: 0, arMade: 0, smOut: {}, sh: {}, smSh: {}, inArm: {}, inSm: {}, outArm: {}, outSm: {} }; J9.set(v.name, a); } return a; };
  globalThis.__t109m = () => { T1580N++; };
  globalThis.__t109s = (v, npc, smelted, why) => { try { const a = j9(v); if (smelted) { npc.__t109d = 1; a.smSh.smelt = (a.smSh.smelt || 0) + 1; } a.smSh[why] = (a.smSh[why] || 0) + 1; } catch (e) {} };
  globalThis.__t109p = (v, npc, r, q) => { try { if (!npc || !(q > 0)) return; const j = npc.currentJob; if (j === 'armorsmith') { npc.__t109d = 1; if (r === 'armor') j9(v).arMade += q; } else if (j === 'smith') { npc.__t109d = 1; const a = j9(v); a.smOut[r] = (a.smOut[r] || 0) + q; } } catch (e) {} };
  globalThis.__t109i = (v, npc, why) => { try { const j = npc && npc.currentJob; if (j === 'armorsmith') { const a = j9(v); a.sh[why] = (a.sh[why] || 0) + 1; } else if (j === 'smith') { const a = j9(v); a.smSh[why] = (a.smSh[why] || 0) + 1; } } catch (e) {} };
  globalThis.__t109sw = (v, npc, nj, door) => { try { const oj = npc && npc.currentJob; if (!(J9K.includes(nj) || J9K.includes(oj))) return; let d = door; if (!d) { const st = String(new Error().stack).split('\n'); const m = /economy-sim\.js:(\d+)/.exec(st[3] || '') || /:(\d+):\d+\)?$/.exec(st[3] || ''); d = 'L' + (m ? m[1] : '?'); } const a = j9(v); if (J9K.includes(nj)) { const k = nj + '|' + d + '|' + (oj || '-'); a.inArm[k] = (a.inArm[k] || 0) + 1; } if (J9K.includes(oj)) { const k = oj + '|' + d + '|' + nj; a.outArm[k] = (a.outArm[k] || 0) + 1; } } catch (e) {} };
  const SUB = [];
  const _c = Module.prototype._compile;
  Module.prototype._compile = function (src, filename) {
    const L = /[\\/]sim[\\/]economy-sim\.js$/.test(filename) ? E1 : /[\\/]sim[\\/]economy-sim-v2\.js$/.test(filename) ? E2 : null;
    if (L) for (const [a, b, n] of L) { const m = src.split(a).length - 1; if (m !== n) { SUB.push('MISS:' + a.trim().slice(0, 40) + ':' + m); continue; } src = src.split(a).join(b); SUB.push('ok:' + m); }
    return _c.call(this, src, filename); };
  let EC = null, last = -1, names = null; const D = []; const mk0 = new Map(); const sw0m = new Map();
  const dump = () => { try { fs.writeFileSync(OUT, JSON.stringify({ SUB, T1580N, names, cols: ['N', 'toolDeps', 'farmer', 'mason', 'tool', 'bronze', 'iron', 'stone', 'toolQ'].concat(K, ['foodDays', 'toolShare', 'emigTot', 'fdDeadTot', 'mTarget', 'mToolPart', 'fWear', 'desired', 'swordMade', 'foodGate', 'stoneGate', 'cov', 'pOut', 'weapon', 'armor', 'swordStock', 'warrior', 'hunter', 'fSwWear', 'fArWear', 'smithN', 'armorsmithN', 'j9']), D })); } catch (e) {} };
  const Ev = require(path.join(ROOT, 'server', 'events')); const mk = Ev.createLedger;
  Ev.createLedger = function () { const Lg = mk.apply(this, arguments); const sd = Lg.scanDay;
    Lg.scanDay = function (world, day) {
      try { const d = day | 0; const V = world.villages || [];
        if (d !== last && V.length > 1) { last = d; if (!EC) EC = require(path.join(ROOT, 'sim', 'economy-sim.js')); if (!names) names = V.map((v) => v.name);
          const DC = EC.DAILY_FOOD_CONSUMPTION || 1;
          D.push([d, V.map((v) => { const np = v.npcs || []; let td = 0, fa = 0, ma = 0; for (const p of np) { const j = p && p.currentJob; if (EC.JOBS[j] && EC.JOBS[j].toolDependent) td++; if (j === 'farmer') fa++; if (j === 'mason') ma++; }
            const s = v.storage || {}; const a = acc.get(v.name) || {}; const m = v._stoneToolMade || 0; const made = m - (mk0.get(v.name) || 0); mk0.set(v.name, m); a.made = made; if (process.env.T2087_ARM === '1' && ma > 0) { const ts0 = (s.tool || 0) + (s.bronze_tool || 0) + (s.iron_tool || 0); if (ts0 / Math.max(1, td) <= 2.5) { const cc = CUM.get(v.name) || [0, 0]; cc[0] += (a.madeNet || 0); cc[1] += ma; CUM.set(v.name, cc); } }
            let fe = 0; try { fe = EC.totalFoodEquivalent(v); } catch (e) {}
            const ni = Math.min(td, s.iron_tool || 0), nb = Math.min(td - ni, s.bronze_tool || 0), ns = Math.min(td - ni - nb, s.tool || 0);
            return [np.length, td, fa, ma, +(+(s.tool || 0)).toFixed(2), +(+(s.bronze_tool || 0)).toFixed(2), +(+(s.iron_tool || 0)).toFixed(2), +(+(s.stone || 0)).toFixed(1), v._toolQ != null ? +(+v._toolQ).toFixed(3) : null]
              .concat(K.map((k) => +(+(a[k] || 0)).toFixed(3)), [np.length ? +(fe / (np.length * DC)).toFixed(1) : null, td ? +((ni + nb + ns) / td).toFixed(3) : null, v._emigTot || 0, v._fdDeadTot || 0], (() => { try { const ts = (s.tool || 0) + (s.bronze_tool || 0) + (s.iron_tool || 0); const fa = (v.counts && v.counts.farmer) || 0; const fw = fa * EC.DAILY_TOOL_WEAR_PER_FARMER + Math.max(0, td - fa) * EC.DAILY_TOOL_WEAR_PER_OTHER + np.length * 0.005 + ts * 0.0006; const des = td * 1.15; const tpart = fw / 0.5 + Math.max(0, des - ts) / 25; const mt = EC.masonTarget(v); const sw = v._stoneWeaponMade || 0; const sw0 = sw0m.get(v.name) || 0; sw0m.set(v.name, sw); const NN = np.length || 1; const fg = fe > NN * EC.t1419Days(v, null, 30, 'mason') ? 1 : 0; const sg = ((s.stone || 0) >= 0.5 || (s.wood || 0) > NN * 0.5) ? 1 : 0; const po = EC.t2094Out ? EC.t2094Out(v) : 0.5; const C = v.counts || {}; const we = s.weapon || 0, ar = s.armor || 0; const ss = we * (v._swordFrac != null ? v._swordFrac : 0.5); return [mt, +tpart.toFixed(3), +fw.toFixed(3), +des.toFixed(2), +(sw - sw0).toFixed(3), fg, sg, +(ts / Math.max(1, td)).toFixed(3), +po.toFixed(4), +we.toFixed(3), +ar.toFixed(3), +ss.toFixed(3), C.warrior || 0, C.hunter || 0, +(ss * 0.0004).toFixed(5), +(ar * 0.0004).toFixed(5), C.smith || 0, C.armorsmith || 0]; } catch (e) { return new Array(18).fill(null); } })(), (() => { try { const a = J9.get(v.name) || {}; J9.delete(v.name); let arN = 0, arIdle = 0, arAway = 0, smN = 0, smIdle = 0, smAway = 0; for (const p of np) { const j = p && p.currentJob; if (j !== 'armorsmith' && j !== 'smith') continue; const away = (p._tradingUntil && p._tradingUntil > d) || p._warDraft; if (j === 'armorsmith') { arN++; if (away) arAway++; else if (!p.__t109d) arIdle++; } else { smN++; if (away) smAway++; else if (!p.__t109d) smIdle++; } p.__t109d = 0; } let arT = null, smT = null, hb = null, sm = null, beat = null; try { arT = EC.armorsmithTarget(v); smT = EC.smithTarget(v); sm = EC.smeltTarget(v); beat = EC._smithBeatsMason(v) ? 1 : 0; hb = (beat && (s.copper || 0) >= 0.3) ? 1 : 0; } catch (e) {} const ore = EC.oreTotal ? EC.oreTotal(v) : (s.ore || 0); return [{ arN, arIdle, arAway, smN, smIdle, smAway, arMade: +(a.arMade || 0).toFixed(3), smOut: a.smOut || {}, sh: a.sh || {}, smSh: a.smSh || {}, inArm: a.inArm || {}, outArm: a.outArm || {}, arT, smT, sm, beat, hb, cu: +(s.copper || 0).toFixed(2), tin: +(s.tin || 0).toFixed(2), ore: +(+ore).toFixed(2), hide: +(s.hide || 0).toFixed(2), stone: +(s.stone || 0).toFixed(2), hold: ((v.counts && v.counts.armorsmith) || 0) > (arT || 0) ? 0 : 1 }]; } catch (e) { return [{ err: String(e).slice(0, 80) }]; } })()); })]);
          acc.clear(); if (d % 25 === 0) dump(); } } catch (e) { if (!globalThis.__e84) { globalThis.__e84 = 1; try { fs.writeFileSync(OUT + '.err', String(e && e.stack)); } catch (e2) {} } }
      return sd.apply(this, arguments); };
    return Lg; };
  process.on('exit', dump);
}
