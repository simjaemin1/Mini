// [T2477] 존 관찰기(제품 글자 0 · 메모리 안에서 zone.js 끝에 덧붙임) — 손님 자리 세우기 + 칸 물음 줄 적기
//   T77_OUT=<jsonl 앞이름> · 손님 이름 끝 번호 i 의 단계 = T77_STAGE 글자의 i 번째: n 새 손님 그대로 · l 빈터 문이 열렸고 먼 데(터 재료를 짐) · s 제 집터가 있고 먼 데 · q 배부르고 마을 한복판(부탁 고르기)
//   적는 것: 물음 a · 답 h · 지도 만들기 m · 1초마다 줄 길이 · 틱 ms(q). 초는 서버 시계.
'use strict';
const path = require('path'), M = require('module'), ZF = path.join(__dirname, '..', '..', 'server', 'zone.js');
if (process.argv[1] && path.resolve(process.argv[1]) === ZF) {
  try { require('child_process').execSync(`taskset -a -pc 0 ${process.pid}`); } catch (e) {}
  const add = `
;(() => { const fs = require('fs'), OUT = process.env.T77_OUT, ST = process.env.T77_STAGE || '', L = [], W = new Map(), T0 = Date.now(), C = (t) => t * 32 + 16; const put = (o) => { o.t = Date.now() - T0; L.push(JSON.stringify(o)); };
  const pn = (p) => String(p.name || '').replace(/^\\D*\\d*\\D/, '');
  const a0 = _t2262Ask; _t2262Ask = function (p, m) { if (p && p.ws && !p.isNpc) { W.set(p.ws, pn(p)); const g0 = _t2262Stat.gated; put({ k: 'a', p: pn(p), kind: m && m.kind, item: m && m.item, x: Math.floor(p.x / 32), y: Math.floor(p.y / 32) }); } return a0.apply(this, arguments); };
  const s0 = send; send = function (ws, o) { if (o && o.type === 'reach_hint') put({ k: 'h', p: W.get(ws), kind: o.kind, item: o.item, ok: o.ok ? 1 : 0, out: o.out ? 1 : 0, here: o.here ? 1 : 0, st: o.steps }); return s0.apply(this, arguments); };
  const f0 = _t2426Open; const seen = new Map(); _t2426Open = function (kind, key) { const r = f0.apply(this, arguments); seen.set(key, (seen.get(key) | 0) + 1); put({ k: 'm', kind, key: String(key), n: seen.get(key) }); return r; };
  const n0 = _t2433Next; _t2433Next = function (q) { const h = process.hrtime(), r = n0.apply(this, arguments), e = process.hrtime(h); const ms = e[0] * 1e3 + e[1] / 1e6; if (ms > 1) put({ k: 'nx', ms: +ms.toFixed(1) }); return r; };
  const CP = {}, GP = []; let gl = 0; const ms9 = (h) => { const e = process.hrtime(h); return e[0] * 1e3 + e[1] / 1e6; }, cp = (k, ms) => { CP[k] = (CP[k] || 0) + ms; };   // 갈래마다 쓴 셈 ms · 틱 사이 ms
  const r0 = _t2262Run; _t2262Run = function (S) { const h = process.hrtime(), r = r0.apply(this, arguments), e = ms9(h), q = _t2262Q.find((q) => q.S === S); cp(q ? q.kind + (q.pocket ? ':갇힘' : q.lot && q.lot.kind === 'far' ? ':이음' : q.far ? ':먼' : '') : '딴것', e); return r; };
  const m0 = _t2426Step; _t2426Step = function (F) { const h = process.hrtime(), r = m0.apply(this, arguments); cp(F.kind + ':만들기', ms9(h)); return r; };
  const g0 = _t2444Tick; _t2444Tick = function () { const h = process.hrtime(), t = h[0] * 1e3 + h[1] / 1e6; if (gl) GP.push(+(t - gl).toFixed(1)); gl = t; return g0.apply(this, arguments); };
  let li = 0, cu = process.cpuUsage(); setInterval(() => { const R = _tickMs, n = R.ring.length, a = []; for (let i = Math.max(li, R.i - n); i < R.i; i++) a.push(+(+R.ring[i % n]).toFixed(2)); li = R.i; const kc = {}; for (const q of _t2262Q) { const k = q.kind + (q.lot && q.lot.kind === 'far' ? '+' : ''); kc[k] = (kc[k] | 0) + 1; }
    const c9 = process.cpuUsage(cu); cu = process.cpuUsage(); put({ k: 'q', cpu: Math.round((c9.user + c9.system) / 1000), idle: Math.round(_t2262Stat.idleMs || 0), late: _t2262Stat.idleLate | 0, n: _t2262Q.length, kc, tick: a, gap: GP.splice(0), cp: Object.fromEntries(Object.entries(CP).map(([k, v]) => [k, Math.round(v)])), rss: Math.round(process.memoryUsage().rss / 1048576), on: [...players.values()].filter((p) => p && !p.isNpc && p.ws).length }); if (OUT) { fs.appendFileSync(OUT, L.join('\\n') + '\\n'); L.length = 0; } }, 1000);
  //   T77_GC=<초>: 첫 손님 뒤 그 초에 가비지 정리를 강제로 두 번 부르고 힙(MB)을 적는다(한 번)
  if (process.env.T77_GC) { let t1 = 0, did = false; setInterval(() => { if (did) return; if (!t1) { if ([...players.values()].some((p) => p && !p.isNpc && p.ws)) t1 = Date.now(); return; } if (Date.now() - t1 < +process.env.T77_GC * 1000) return; did = true; require('v8').setFlagsFromString('--expose_gc'); const gc = require('vm').runInNewContext('gc'), u0 = process.memoryUsage(); gc(); gc(); const u = process.memoryUsage(), mb = (x) => +(x / 1048576).toFixed(1); put({ k: 'gc', before: mb(u0.heapUsed), heap: mb(u.heapUsed), ext: mb(u.external), ab: mb(u.arrayBuffers), rss: mb(u.rss), q: _t2262Q.length, idle: Math.round(_t2262Stat.idleMs || 0) }); }, 500); }
  const done = new Set(), at = [];
  const free = (x, y) => { for (let r = 0; r < 12; r++) for (const [a, b] of [[r, 0], [-r, 0], [0, r], [0, -r], [r, r], [-r, -r]]) if (x + a > 1 && y + b > 1 && !isTerrainBlockedLocal(C(x + a), C(y + b))) return [x + a, y + b]; return null; };
  setInterval(() => { for (const p of players.values()) { if (!p || p.isNpc || !p.ws || !p.playerId || done.has(p.playerId)) continue; const m = /(\\d+)$/.exec(p.name || ''); if (!m) continue; const i = +pn(p), g = ST[i % ST.length] || 'n', s = Onboarding.stateOf(p.playerId); if (s.start_vid == null) continue;
    p._w77 = p._w77 || Date.now(); if (Date.now() - p._w77 < 3000) continue; done.add(p.playerId); const v = SimVillages.clientVillages().find((q) => q.id === s.start_vid); let to = null, note = '';
    try { if (g !== 'n') { const b = Body.ensure(p); p.hunger = 100; p.thirst = 100; for (const k of ['cold', 'fatigue']) b[k] = 0; }
      if (g === 'l' || g === 's') { const z = Onboarding.vacantZoneOf(v.id), it = _t2424Sites(z); let r; do r = it.next(); while (!r.done); const S = r.value || []; let site = null; for (const c of S) if (at.every((o) => Math.max(Math.abs(o[0] - c[0]), Math.abs(o[1] - c[1])) > 4)) { site = c; break; } site = site || S[0] || [Math.floor(z.x / 32), Math.floor(z.y / 32)]; at.push(site);
        Object.assign(s, { lot_ok: 1, first_done: 1, contrib: 1 }); Object.assign(p.inventory, g === 'l' ? { wood: 12, stone: 8 } : { wood: 6 });
        if (g === 's') { p.toolItems = p.toolItems || []; p.toolItems.push({ id: genToolId(), type: 'pickaxe', d: 60, max: 60 }); const id = 'c' + nextClaimId++, c = { id, ownerPid: p.playerId, ownerName: p.name, x: (site[0] - 1) * 32, y: (site[1] - 1) * 32, w: 96, h: 96, kind: 'personal', state: 'active', createdAt: Date.now() }; claims.set(id, c); broadcast({ type: 'claim_added', claim: c }); }
        const D = +(process.env.T77_D || 150); for (let k = 0; k < 16 && !to; k++) { const a = (i * 0.618 + v.id * 0.37 + k / 16) * Math.PI * 2, x = Math.round(site[0] + Math.cos(a) * D), y = Math.round(site[1] + Math.sin(a) * D); if (x > 5 && y > 5 && x * 32 < ZONE.zoneWidth - 200 && y * 32 < ZONE.zoneHeight - 200) to = free(x, y); }
        note = JSON.stringify({ site, to, S: S.length }); sendInventory(p); }
      if (to) { p.x = C(to[0]); p.y = C(to[1]); p.vx = p.vy = 0; p.dirty = true; _t1582Jump(p); }
      Onboarding.pushState(p); send(p.ws, { type: 'gauges', hunger: Math.round(p.hunger), thirst: Math.round(p.thirst), vp: Math.round(p.vp || 0), cold: !!p._cold, body: Body.selfPayload(p) });
    } catch (e) { note = 'ERR ' + e.stack; } put({ k: 's', p: pn(p), g, v: v && v.name, note }); } }, 500);
})();`;
  const c0 = M.prototype._compile; M.prototype._compile = function (s, f) { return c0.call(this, f === ZF ? s + add : s, f); };
}
