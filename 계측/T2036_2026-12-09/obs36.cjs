// T2036 관찰기(읽기만 · 제품 무변): 존 프로세스에 프리로드 — 10초마다 사람(봇) 둘레 반경 200 m(6,400 px) 몹 수 · 순한 몹 · 사나운 몹 · 존 전체 몹 수를 jsonl 로
'use strict';
if (!process.env.T2036_OBS || !/server[\\/]zone\.js$/.test(process.argv[1] || '')) return;
const fs = require('fs');
const OUT = process.env.T2036_OBS;
setInterval(() => {
  try {
    const Zm = Object.values(require.cache).find((m) => /server[\\/]zone\.js$/.test(m.filename)); const Z0 = Zm && Zm.exports; const Z = Z0 && Z0.__testBind ? Z0.__testBind() : null; if (!Z) { fs.appendFileSync(OUT, JSON.stringify({ t: Date.now(), wait: 1 }) + '\n'); return; }   // 프리로드의 require.main 은 비어 있다 — 실린 zone 모듈을 캐시에서 찾는다
    const A = require(require('path').join(__dirname, '../../server/animals.js')).ANIMALS;
    let all = 0, wild = 0; for (const m of Z.mobs.values()) { if (m.isWild) { wild++; continue; } all++; }
    const rows = [];
    for (const p of Z.players.values()) {
      if (p.isNpc) continue;
      let n = 0, calm = 0, mean = 0; const by = {};
      for (const m of Z.mobs.values()) { if (m.isWild || m.hp <= 0) continue; if (Math.hypot(m.x - p.x, m.y - p.y) > 6400) continue; n++; by[m.type] = (by[m.type] | 0) + 1; if (A[m.type] && A[m.type].aggressive) mean++; else calm++; }
      rows.push({ pid: p.pid, name: p.name, x: Math.round(p.x), y: Math.round(p.y), hp: p.hp, n, calm, mean, by });
    }
    let anchors = null;
    try { const V = require(require('path').join(__dirname, '../../server/villages.js')); const st = V.__t740(); anchors = {}; for (const v of st.villages || []) if (v.dbId != null) anchors[v.dbId] = [v.ccx * 32 + 16, v.ccy * 32 + 16, v.name, (v.econ && v.econ.counts && v.econ.counts.hunter) || 0, (v.econ && v.econ.npcs || []).length, v.econ && v.econ.land ? v.econ.land.game : null]; } catch (e) { anchors = { err: e.message }; }
    fs.appendFileSync(OUT, JSON.stringify({ t: Date.now(), all, wild, rows, anchors }) + '\n');
  } catch (e) { try { fs.appendFileSync(OUT, JSON.stringify({ t: Date.now(), err: String(e.message) }) + '\n'); } catch (x) {} }
}, 10000).unref();
