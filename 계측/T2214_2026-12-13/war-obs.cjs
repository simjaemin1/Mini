// T2214 — 서버 판 실체 교전 관찰기(값 무변 · 읽기만). NODE_OPTIONS --require 로 존 아이에.
//   1초(실제 프로세스 시간 process.uptime)마다: 날 · 열린 전쟁 · 실체 몸(편마다 산 수 · 움직인 거리 · 교전 여부) → T2214_OUT.<pid>.jsonl
'use strict';
if (!require('worker_threads').isMainThread) return;
const fs = require('fs'), path = require('path');
const OUT = process.env.T2214_OUT; if (!OUT) return;
const ROOT = process.env.T2214_ROOT || path.join(__dirname, 'wt');
let V = null, lastS = -1, lastDay = null, dayAt = process.uptime(), cpuAt = process.cpuUsage();
const prevPos = new Map();
const put = (o) => { try { fs.appendFileSync(OUT + '.' + process.pid + '.jsonl', JSON.stringify(o) + '\n'); } catch (_) { } };
const r1 = (x) => Math.round((+x || 0) * 10) / 10;
function step() {
  try {
    if (!V) { const k = path.join(ROOT, 'server', 'villages.js'); if (require.cache[k]) V = require.cache[k].exports; }
    if (!V || !V.__t740) return;
    const st = V.__t740(); if (!st || !st.world) return;
    const day = st.world.day | 0, up = process.uptime();
    if (lastDay !== day) {
      const c = process.cpuUsage(cpuAt);
      if (lastDay != null) put({ k: 'day', day: lastDay, sec: r1(up - dayAt), cpu: r1((c.user + c.system) / 1e6) });
      lastDay = day; dayAt = up; cpuAt = process.cpuUsage();
    }
    if (up - lastS < 1) return; lastS = up;   // 몸 표본은 실제 1초에 한 번
    const wars = [];
    for (const w of ((st.war && st.war.WARS) || [])) wars.push([w.id, w.atk && w.atk.name, w.def && w.def.name, w.op, w.phase, w._arriveDay, w.declDay != null ? w.declDay : w.startDay]);
    const bodies = [];
    if (st.warBodies) for (const b of st.warBodies.values()) {
      const f = b.fight, w = b.w || {};
      const o = { id: w.id, atk: w.atk && w.atk.name, def: w.def && w.def.name, ph: w.phase, op: w.op, fight: !!f, eng: !!(f && f.engagedOnce), ended: !!b.ended };
      if (f && f.ctx && f.ctx.units) {
        let aA = 0, aB = 0, mvA = 0, mvB = 0, n = 0; const ys = [];
        for (const u of f.ctx.units) { if (u.hp <= 0) continue; n++;
          if (u.side === 'A') aA++; else aB++;
          const key = w.id + ':' + (u.agent != null ? u.agent : u.id), p = prevPos.get(key);
          if (p) { const d = Math.hypot(u.x - p[0], u.y - p[1]); if (u.side === 'A') mvA += d; else mvB += d; }
          prevPos.set(key, [u.x, u.y]);
          if (ys.length < 400) ys.push([u.side, r1(u.x), r1(u.y), u.type, u.routing ? 1 : 0, u.tgt ? 1 : 0]);
        }
        o.aA = aA; o.aB = aB; o.mvA = r1(mvA); o.mvB = r1(mvB); o.t = f.t;
        if (f.ctx._cen) o.cen = [r1(f.ctx._cen.A.x), r1(f.ctx._cen.A.y), r1(f.ctx._cen.B.x), r1(f.ctx._cen.B.y)];
        if (!step._u || up - step._u >= 30) { o.u = ys; step._uMark = 1; }   // 30초마다 몸 자리
      }
      bodies.push(o);
    }
    if (step._uMark) { step._u = up; step._uMark = 0; }
    if (wars.length || bodies.length) put({ k: 's', up: r1(up), day, wars, bodies });
  } catch (e) { put({ k: 'err', m: String(e && e.message) }); }
}
setInterval(step, 50).unref();   // 가상 시계 판: 타이머는 가상 ms(하루 250) — 하루 다섯 번 보고, 날 바뀜은 그때마다 · 몸 표본은 실제 1초 걸러
process.on('exit', () => { try { const up = process.uptime(), c = process.cpuUsage(cpuAt); put({ k: 'exit', day: lastDay, sec: r1(up - dayAt), cpu: r1((c.user + c.system) / 1e6) }); } catch (_) { } });
