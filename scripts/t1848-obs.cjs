// @harness-only
// (@regress 없음 — 러너 밖 · T1848 다친 마을 몸 관찰기 · 제품 무변 · 읽기만)
//   ① HP 문(`deps.setHp`)을 감싸 마을 몸이 60 % 위 → 밑으로 내려간 순간을 까닭(낱말)별로 · 그때 스폰(그날 몸 걸음 `npcLifeTick` 을 거쳤나) 여부와 함께 적는다.
//   ② 날마다(장부 scanDay) 마을 몸 전수: hp < 60 % 수 · 요양(`_rest`) 수 — 스폰 ↔ 헤드리스 · 약초 쓴 양(`econ._herbUsed` 합).
//   ③ 60 % 밑으로 간 몸을 가득까지 뒤따름(날 수 · 그동안 요양 날 · 스폰이었나).  → <T577_OUT>.t1848.json
'use strict';
if (process.env.T577_OUT && /zone\.js$/.test(process.argv[1] || '')) {
  const path = require('path'), fs = require('fs'), ROOT = process.cwd(), OUT = process.env.T577_OUT + '.t1848.json';
  const out = { drops: {}, days: [], fol: [], notes: [] }, lastTick = new Map(), fol = new Map();
  const V = () => require(path.join(ROOT, 'server', 'villages')), stOf = () => { try { return V().__t1440.state(); } catch (e) { return null; } };
  const save = () => { try { fs.writeFileSync(OUT, JSON.stringify(out)); } catch (e) {} };
  let wrapped = false;
  function wrap(st) {
    if (wrapped || !st || !st.deps || !st.deps.setHp) return; const M = V(), lt = M.npcLifeTick, sh = st.deps.setHp;
    M.npcLifeTick = function (npc, now) { try { if (npc && npc.pid) lastTick.set(npc.pid, st.world && st.world.day); } catch (_) {} return lt.apply(this, arguments); };
    st.deps.setHp = function (p, v, why) { let b = null; try { b = p && p.isNpc && p.simVillageId != null ? p.hp : null; } catch (_) {} const r = sh.apply(this, arguments);
      try { if (b != null) { const mx = p.maxHp || 100; if (b >= mx * 0.6 && p.hp > 0 && p.hp < mx * 0.6) { const d = st.world && st.world.day, sp = lastTick.get(p.pid) != null && d - lastTick.get(p.pid) <= 1 ? 'sp' : 'hl', k = String(why || '?') + '|' + sp; out.drops[k] = (out.drops[k] || 0) + 1;
        if (!fol.has(p.pid)) { const o = { pid: p.pid, d0: d, why: String(why), sp, hp0: Math.round(p.hp), rest: 0, days: 0 }; fol.set(p.pid, o); out.fol.push(o); } } } } catch (_) {} return r; };
    wrapped = true; }
  function day(st) { const d = st.world && st.world.day, P = st.deps.players; const c = { d, sp: 0, hl: 0, spLo: 0, hlLo: 0, spRest: 0, hlRest: 0, herb: 0 };
    for (const p of P.values()) { if (!p.isNpc || p.simVillageId == null || !(p.hp > 0)) continue; const sp = lastTick.get(p.pid) != null && d - lastTick.get(p.pid) <= 1 ? 'sp' : 'hl', mx = p.maxHp || 100;
      c[sp]++; if (p.hp < mx * 0.6) c[sp + 'Lo']++; if (p._rest) c[sp + 'Rest']++; }
    try { for (const v of st.villages || []) c.herb += (v.econ && v.econ._herbUsed) || 0; } catch (_) {}
    out.days.push(c);
    for (const o of fol.values()) { if (o.end) continue; const p = P.get(o.pid); if (!p || !(p.hp > 0)) { o.end = 'gone'; o.endDay = d; continue; } o.days = d - o.d0; if (p._rest) o.rest++; if (p.hp >= (p.maxHp || 100)) { o.end = 'full'; o.endDay = d; } else if (o.days > 40) o.end = 'cut'; } }
  try { const Ev = require(path.join(ROOT, 'server', 'events')), mk = Ev.createLedger; Ev.createLedger = function () { const L = mk.apply(this, arguments), sd = L.scanDay; L.scanDay = function () { try { const st = stOf(); wrap(st); if (wrapped) day(st); save(); } catch (e) { if (out.notes.length < 20) out.notes.push(String(e && e.stack || e).slice(0, 200)); } return sd.apply(this, arguments); }; return L; }; } catch (e) { out.notes.push('ev ' + e); }
  process.on('exit', save);
}
