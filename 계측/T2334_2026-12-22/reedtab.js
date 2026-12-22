#!/usr/bin/env node
// @harness-only  T2334 ② — 마을 가운데(그리고 쉼터 문 앞 = 손님이 서는 자리)에서 가장 가까운 갈대 물가까지 걸음 · 걷는 분. 서버 칸 물음 `reed` 를 제품 그대로 부른다(새 세계 · 3월).
//   걸음 = 길 찾기(땅 + 벽) 칸 수 · 분 = 걸음 × 32 px ÷ MOVE_SPEED 64 px/초(짐 없는 몸 · 뛰기 없음). near = 155걸음 안(`T2190_FAR_STEPS`) · far = 650걸음까지.
//   끝 칸에서 다시 물어 같은 칸이 나올 때까지(먼 청크가 켜짐 · T2317 하네스와 같은 걸음) 따른 뒤 맨손 E 로 풀이 드는지도 본다(got).
'use strict';
const path = require('path'), fs = require('fs'); const ROOT = path.join(__dirname, '..', '..');
const TMP = path.join(require('os').tmpdir(), `reed34-${process.pid}.db`);
Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: '39871', DB_PATH: TMP, CENTRAL_URL: 'http://127.0.0.1:9', ENABLE_VILLAGES: '1', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0' });
const _l = console.log; console.log = console.warn = console.error = () => {};
const H = require(path.join(ROOT, 'server/zone.js')).__testBind(), SV = H.SimVillages; console.log = _l;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  for (let k = 0; k < 12; k++) { const r = H._shelterBackfill(); if (!(r.left > 0)) break; await sleep(600); }
  const got = [], g = { playerId: 'r34', id: 'r34', name: 'r34', x: 0, y: 0, isNpc: false, hunger: 100, thirst: 100, hp: 100, maxHp: 100, inventory: {}, toolItems: [], ws: { readyState: 1, send: (s) => got.push(JSON.parse(s)) } };
  H.players.set('s-r34', g);
  const at = (x, y) => { g.x = x; g.y = y; H._t2182Wake(x, y); };
  const ask = () => { H._t2262Last.delete('r34|reed'); const n = got.length; H._t2262Ask(g, { kind: 'reed' }); for (let i = 0; i < 400000 && H._t2262Q.length; i++) H._t2262Tick(5); return got.slice(n).filter((m) => m.type === 'reach_hint').pop() || null; };
  const VS = SV.clientVillages() || [], out = [];
  for (const v of VS) {
    let sh = null; try { sh = SV.shelterOf(v.id); } catch (e) {}
    const row = { id: v.id, name: v.name };
    for (const [nm, p] of [['c', { x: v.cx * 32 + 16, y: v.cy * 32 + 16 }], ['s', sh]]) {
      if (!p) continue; at(p.x, p.y); g.inventory = {}; H._t2315Hold.delete('r34|reed');
      const A = ask(); row[nm] = A && A.ok ? A.steps : null; row[nm + 'far'] = !!(A && A.far);
      if (nm === 'c' && A && A.ok) { let B = A; for (let k = 0; k < 6; k++) { at(B.ex, B.ey); const N = ask(); if (!(N && N.ok)) { B = null; break; } const same = N.here; B = N; if (same) break; } if (B) { g._forageAt = 0; g.thirst = 100; H.tryGather(g); row.got = g.inventory.fiber || 0; } }
    }
    out.push(row);
  }
  for (const s of ['', '-wal', '-shm']) try { fs.unlinkSync(TMP + s); } catch (e) {}
  fs.writeFileSync(process.argv[2], JSON.stringify(out)); process.exit(0);
})();
