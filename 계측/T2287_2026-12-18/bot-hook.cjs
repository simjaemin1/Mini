// T2287 — 손님 봇 훅(판틀 · 제품 아님 · NODE_OPTIONS `--require`): 200 ms 마다 사람 손님마다 "가장 가까운 적 몸"(다른 마을의 전쟁 몸 · 살아 있음)을 적어 둔다.
//   driver(live-guest.js)는 이 파일을 읽어 「함께 싸우기」 누를 자리 · 칠 방향(`attack` 메시지 aimX/aimY)을 정한다 — 치기는 화면 손님의 메시지 길 그대로.
//   T2287_BOT=fight : 싸움에 든(`p._t2287`) 손님은 가장 가까운 적이 손 닿는 거리(48 px) 밖이면 걸음 빠르기(64 px/초)로 곧게 한 걸음 다가선다(봇의 발 · 물 · 바위 안 봄).
//   T2287_WALK_VIL=<마을 이름> : 그 마을 가입 손님은 제 마을 전쟁 몸 무게중심까지 걸음 빠르기로 곧게 걷는다(봇의 발 · 따라 걸어감 — 순간 이동 0).
//   결과: T2287_BOT_OUT(JSON 한 덩이 · 덮어씀) · T2287_BOT_LOG(JSONL · 걸음 · 다가섬 줄)
'use strict';
if (!require('worker_threads').isMainThread) return;
const fs = require('fs');
const OUT = process.env.T2287_BOT_OUT; if (!OUT) return;
const LOG = process.env.T2287_BOT_LOG || (OUT + '.jsonl');
const FIGHT = process.env.T2287_BOT === 'fight', WALK = process.env.T2287_WALK_VIL || '';
const SPEED = 64, DT = 0.2, REACH = 48;
let N = null, VK = null;
function bind() {
  if (!N) for (const k of Object.keys(require.cache)) if (/server[\\/]zone\.js$/.test(k) && require.cache[k].exports && typeof require.cache[k].exports.__t1861Bind === 'function') { N = require.cache[k].exports.__t1861Bind(); break; }
  if (!VK) for (const k of Object.keys(require.cache)) if (/server[\\/]village-kin\.js$/.test(k)) { VK = require.cache[k].exports; break; }
  return N && VK;
}
const step = (p, tx, ty) => { const dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy); if (d < 1) return 0; const s = Math.min(d, SPEED * DT); p.x += dx / d * s; p.y += dy / d * s; return s; };
let walked = {};
setInterval(() => {
  try {
    if (!bind()) return;
    const P = N.players, o = {};
    const war = []; for (const q of P.values()) if (q.simWar && q.hp > 0) war.push(q);
    for (const p of P.values()) {
      if (p.isNpc) continue;
      const v = VK.memberVil ? VK.memberVil(p) : null; if (!v) continue;
      let ne = null, nd = Infinity, cx = 0, cy = 0, cn = 0;
      for (const q of war) { if (q.simVillageId === v.dbId) { cx += q.x; cy += q.y; cn++; continue; } const d = Math.hypot(q.x - p.x, q.y - p.y); if (d < nd) { nd = d; ne = q; } }
      o[v.name] = { pid: p.pid, x: Math.round(p.x), y: Math.round(p.y), hp: p.hp, down: !!p.isDown, joined: p._t2287 || null, ne: ne ? { x: Math.round(ne.x), y: Math.round(ne.y), d: Math.round(nd), side: ne._bside } : null, own: cn ? { x: Math.round(cx / cn), y: Math.round(cy / cn), n: cn } : null };
      if (FIGHT && p._t2287 && !p.isDown && ne && nd > REACH) { const s = step(p, ne.x, ne.y); if (s) fs.appendFileSync(LOG, JSON.stringify({ t: Date.now(), k: 'close', v: v.name, d: Math.round(nd) }) + '\n'); }
      if (WALK && v.name === WALK && cn && !p.isDown) { const d = Math.hypot(cx / cn - p.x, cy / cn - p.y); if (d > 160) { const s = step(p, cx / cn, cy / cn); walked[v.name] = (walked[v.name] || 0) + s; if (Math.round(walked[v.name]) % 640 < SPEED * DT) fs.appendFileSync(LOG, JSON.stringify({ t: Date.now(), k: 'walk', v: v.name, d: Math.round(d), walked: Math.round(walked[v.name]) }) + '\n'); } }
    }
    fs.writeFileSync(OUT, JSON.stringify({ t: Date.now(), g: o, stat: N.SimVillages.t2287Stat ? N.SimVillages.t2287Stat() : null }));
  } catch (e) { try { fs.appendFileSync(LOG, JSON.stringify({ t: Date.now(), err: String(e && e.message) }) + '\n'); } catch (_) {} }
}, DT * 1000).unref();
