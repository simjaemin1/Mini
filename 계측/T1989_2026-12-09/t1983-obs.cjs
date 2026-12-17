'use strict';
// @harness-only T1983 관찰기(판틀 · 제품 0): 로컬 꼴 뜬 세계(live-d70b · 광산2)에 **존 안 가짜 소켓 봇**(t1603-vbots 꼴 — `wss.emit('connection')` = 종전 접속 길 ·
//   말은 `ws.emit('message')` = 클라 손짓 그대로 · 받은 것은 가짜 소켓 `send` 가 적는다)을 붙여 세 처지를 만든다.
//   T1983_MODE=K: 날 72 V0+20초 봇 셋 접속(bA 길목 · bB 주인 없는 땅 길 목 · bC 사유지 길 목) → V0+25초 짓기(벽 손짓 · 사유지 손짓 · 묻는 것은 다짐)
//                 → ㉮ 곁에 섬 → V0+300초 ㉯ 셋 다 먼 들로 텔레포트(접속은 그대로) → V0+722초 SIGKILL(T1951_KILL)
//   T1983_MODE=R: 다시 뜬 판 — ㉰ 봇 0 → V0+600초 ㉱ 봇 셋 다시 접속 · 제 자리로 텔레포트 → 지은 것이 메모리 · 봇 받은 묶음에 언제 들어오나
//   적기(T1983_OUT jsonl): 'site'(자리 · 짓기 결과 · 알림) · 'x'(벽 변을 지난 몸 — 틱마다 칸 걸음으로 셈) · 'w'(30초 창: 벽 메모리 · 청크 켬 · 둘레 몸 · 선 몸 ·
//     길 규칙 st · 존 판정 셈 · 원한 · 교역로가 벽 변을 지나나 · 몹) · 'vis'(㉱ 보이기까지)
const fs = require('fs'), path = require('path'), Module = require('module');
const OUT = process.env.T1983_OUT;
if (!OUT || !/server[\\/]zone\.js$/.test(String(process.argv[1] || ''))) return;
const MODE = process.env.T1983_MODE || 'K';
const ap = (o) => { try { fs.appendFileSync(OUT, JSON.stringify(o) + '\n'); } catch (e) {} };
const ZP = path.join('server', 'zone.js'), _c = Module.prototype._compile;
Module.prototype._compile = function (content, filename) {
  if (filename.endsWith(ZP) && content.indexOf('let _npcCursor = null;') >= 0) content += '\n;globalThis.__z83 = (s) => eval(s);\n';   // 끝에 한 줄(앞 줄 번호 무변 — T1951_LINE 그대로)
  return _c.call(this, content, filename);
};
const Z = (s) => globalThis.__z83(s);
let VS = null; const VSf = () => { if (!VS) for (const k of Object.keys(require.cache)) if (/server[\\/]villages\.js$/.test(k)) VS = require.cache[k].exports; return VS; };
const CHOKE = JSON.parse(fs.readFileSync(process.env.T1983_CHOKE, 'utf8'));
let SITE = null; try { if (process.env.T1983_SITE) SITE = JSON.parse(fs.readFileSync(process.env.T1983_SITE, 'utf8')); } catch (e) {}
const SZ = 32, ek = (x, y, s) => x + ',' + y + ',' + s;
let V0 = SITE ? SITE.V0 : null, day = null, nT = 0, done = {}, E = new Map(), prev = new Map(), still = new Map(), lastW = -1;
const X = {};   // 지난 몸 누계 — 처지|꼴 → { n, ids:Set, car, act0, act1, mem0, mem1 }
const CAR_RUN = process.env.T1983_C_AT_B === '1';   // ★[T1989 덧] C(사유지 + 닫는 벽)를 B 자리(19쌍)에 · 날 72 ~ 75 를 날별로 잰다
const phaseOf = (t) => CAR_RUN ? (day > 72 ? 'd' + day : (t < 25 ? '-' : t < 300 ? '㉮' : '㉯')) : process.env.T1983_NOLEAVE === '1' ? (t < 25 ? '-' : '㉮') : MODE === 'K' ? (t < 25 ? '-' : t < 300 ? '㉮' : '㉯') : (t < 600 ? '㉰' : '㉱');
// ── 봇(가짜 소켓 · 실제 접속 길) ──
const EE = require('events');
const B = {};
let pending = 0;
function fakeWs(b) {
  const ws = new EE(); ws.readyState = 1; ws.bufferedAmount = 0; ws.protocol = ''; ws._socket = { remoteAddress: '127.0.0.1', setNoDelay() {}, setKeepAlive() {} };
  ws.send = (data, o, cb) => {
    if (ws.readyState !== 1) return;
    const s = typeof data === 'string' ? data : Buffer.isBuffer(data) ? data.toString('latin1') : String(data);
    b.n++; b.bytes += s.length;
    const m = /^\{"type":"([^"]+)"/.exec(s); const ty = m ? m[1] : '?'; b.ty[ty] = (b.ty[ty] || 0) + 1;
    if (ty === 'notice' || ty === 't1440_ask' || ty === 't1440_peek' || /t1440|t1447|grudge|원한/.test(ty)) { try { const j = JSON.parse(s); b.notes.push([Math.round((Date.now() - V0) / 100) / 10, ty, String(j.text || j.msg || JSON.stringify(j)).slice(0, 160)]); } catch (e) {} }
    if (b.want && b.want.size) for (const id of [...b.want]) if (s.indexOf('"' + id + '"') >= 0) { b.want.delete(id); b.seen[id] = Math.round((Date.now() - b.joinV) / 100) / 10; }
    if (ty === 't1440_choose' || ty === 't1440_confirm') { try { const j = JSON.parse(s); const m2 = Object.assign({}, j.msg || {}); if (ty === 't1440_choose') m2.t1440road = (b.choice || 'avoid') + ':' + j.sig; else m2.t1440ok = j.sig; b.notes.push([Math.round((Date.now() - V0) / 100) / 10, ty + '→답', (ty === 't1440_choose' ? (b.choice || 'avoid') : 'ok') + ' ' + String(j.text || '').slice(0, 80)]); globalThis.__t745Ctl.rt.setImmediate ? setTimeout(() => say(b, m2), 0) : 0; } catch (e) {} }
    if (s.indexOf('"guestToken":"') >= 0) { const g = /"guestToken":"([0-9a-f]{64})"/.exec(s); if (g) b.tok = g[1]; }
    if (typeof o === 'function') o(); else if (typeof cb === 'function') cb();
  };
  ws.close = (code) => { if (ws.readyState >= 2) return; ws.readyState = 3; ws.emit('close', code || 1000, Buffer.from('')); };
  ws.terminate = () => ws.close(1006); ws.ping = () => {}; ws.pong = () => {};
  return ws;
}
function join(label) {
  const CT = globalThis.__t745Ctl;
  const b = B[label] || (B[label] = { label, n: 0, bytes: 0, ty: {}, notes: [], tok: null, pid: null, want: null, seen: {} });
  const ws = b.ws = fakeWs(b); b.joinV = Date.now();
  const req = { url: `/?username=&name=${encodeURIComponent(label)}&color=%23a0a0a0`, headers: { host: 'localhost', 'user-agent': 't1983' }, socket: ws._socket, method: 'GET' };
  pending++; const t0 = CT.rt.Date.now(); let fin = false;
  const end = (why) => { if (fin) return; fin = true; pending--; b.joinWhy = why; b.joinRealMs = CT.rt.Date.now() - t0; CT.resume(); };
  ws.on('close', () => end('close'));
  const poll = () => { if (fin) return; if (ws.__ready) return end('ready'); if (CT.rt.Date.now() - t0 > 15000) return end('timeout'); CT.rt.setTimeout(poll, 2); };
  Z('wss').emit('connection', ws, req); poll();
  return b;
}
const say = (b, m) => { if (b && b.ws && b.ws.readyState === 1) b.ws.emit('message', Buffer.from(JSON.stringify(m)), false); };
const me = (b) => { const P = Z('players'); for (const [pid, p] of P) if (p && p.ws === b.ws) { b.pid = p.playerId || pid; b.key = pid; return p; } return null; };
const tp = (b, x, y) => say(b, { type: 'teleport_debug', x: x * SZ + SZ / 2, y: y * SZ + SZ / 2 });
// ── 자리: 길목(A — T1981 길목) · 좁은 목(B · C — 교역로가 지나는 칸을 곧게 가로지른 걸을 수 있는 줄 · 양쪽이 막힘 · 영토 밖) ──
function routeCells(st, cellsOf) {
  const C = new Map();
  for (const [key, pts] of (st.routeCache || new Map())) {
    if (!pts || pts.length < 2) continue; const seen = new Set();
    for (let k = 1; k < pts.length; k++) cellsOf(pts[k - 1], pts[k], (x, y) => { const z = x + ',' + y; if (seen.has(z)) return false; seen.add(z); const o = C.get(z) || { x, y, n: 0, dx: pts[k].x - pts[k - 1].x, dy: pts[k].y - pts[k - 1].y, keys: [] }; o.n++; o.keys.push(String(key)); C.set(z, o); return false; });
  }
  return C;
}
function pickSites() {
  const H = Z('__testBind()'), SV = VSf(), st = SV.__t1440.state(), v = CHOKE;
  const open = (x, y) => !H.isTerrainBlockedLocal(x * SZ + 16, y * SZ + 16) && !(H.isBridgeTileLocal && H.isBridgeTileLocal(x * SZ + 16, y * SZ + 16));
  const vilOf = (x, y) => (SV.villageOfCell ? SV.villageOfCell(x, y) : null);
  const RC = routeCells(st, SV.__t1440.cells);
  const cand = [...RC.values()].filter((o) => Math.hypot(o.x - v.ccx, o.y - v.ccy) < 160 && !vilOf(o.x, o.y)).sort((a, b) => Math.hypot(a.x - v.ccx, a.y - v.ccy) - Math.hypot(b.x - v.ccx, b.y - v.ccy) || a.x - b.x || a.y - b.y);
  const necks = [], loose = [];
  for (const o of cand) {
    const vert = Math.abs(o.dx) >= Math.abs(o.dy), px = vert ? 0 : 1, py = vert ? 1 : 0, cells = [[o.x, o.y]];
    if (!open(o.x, o.y)) continue; let a = false, b = false;
    let ia = 0, ib = 0;
    for (let i = 1; i <= 12; i++) { const x = o.x + px * i, y = o.y + py * i; if (!open(x, y)) { a = true; break; } cells.push([x, y]); ia = i; }
    for (let i = 1; i <= 12; i++) { const x = o.x - px * i, y = o.y - py * i; if (!open(x, y)) { b = true; break; } cells.unshift([x, y]); ib = i; }
    if (!(a && b)) { while (ia > 6) { cells.pop(); ia--; } while (ib > 6) { cells.shift(); ib--; } }
    if (cells.some(([x, y]) => vilOf(x, y))) continue;
    const r = { at: [o.x, o.y], cells, vert, side: vert ? 'E' : 'N', n: o.n, keys: o.keys.slice(0, 8), d: +Math.hypot(o.x - v.ccx, o.y - v.ccy).toFixed(1), sealed: a && b };
    (a && b && cells.length >= 2 ? necks : loose).push(r);
  }
  const out = [], far = (r) => out.every((q) => Math.max(Math.abs(q.at[0] - r.at[0]), Math.abs(q.at[1] - r.at[1])) > 10);
  for (const r of necks) { if (out.length >= 2) break; if (far(r)) out.push(r); }
  for (const r of loose) { if (out.length >= 2) break; if (far(r)) out.push(r); }
  //   먼 들(㉯) — 길목에서 가장 먼 쪽 뭍(모든 자리에서 200칸 밖)
  let farAt = null; for (let r = 260; r <= 900 && !farAt; r += 40) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) { const x = v.ccx + dx * r, y = v.ccy + dy * r; if (x < 2 || y < 2 || x * SZ > Z('ZONE.zoneWidth') - 64 || y * SZ > Z('ZONE.zoneHeight') - 64) continue; if (open(x, y)) { farAt = [x, y]; break; } }
  if (CAR_RUN) return { B: null, C: out[0] || null, nNeck: necks.length, nLoose: loose.length, farAt };
  return { B: out[0] || null, C: out[1] || null, nNeck: necks.length, nLoose: loose.length, farAt };
}
function addEdge(kind, x, y, side, id) { E.set(ek(x, y, side), { kind, id, x, y, side }); }
function build(b, kind, x, y, side) { const P = me(b); const n0 = b.notes.length; tp(b, x, y); say(b, { type: 'build', buildType: 'wall', side, atX: x * SZ + SZ / 2, atY: y * SZ + SZ / 2, floor: 0 });
  const w = findWall(x, y, side); return { kind, x, y, side, ok: w ? 1 : 0, id: w ? w.id : null, notes: b.notes.slice(n0).map((n) => n[2]) }; }
function findWall(x, y, side) { for (const bd of Z('buildings').values()) if ((bd.type === 'wall') && Math.floor(bd.x / SZ) === x && Math.floor(bd.y / SZ) === y && ((bd.data && bd.data.side) || 'N') === side && String(bd.ownerId || '').length) return bd; return null; }
function doBuild() {
  const S = pickSites(); const rec = { k: 'site', V0, choke: CHOKE, pick: { nNeck: S.nNeck, nLoose: S.nLoose, B: S.B, C: S.C, farAt: S.farAt }, res: [] };
  const bA = B.bA, bB = B.bB, bC = B.bC;
  for (const b of [bA, bB, bC]) { const p = me(b); if (p) { p.inventory = Object.assign(p.inventory || {}, { wood: 999, stone: 999, plank: 999, fiber: 99 }); p.toolItems = (p.toolItems || []).concat([{ id: 't83h_' + b.label, type: 'hammer', d: 99999 }]); p.equipped = 't83h_' + b.label; rec[b.label] = { pid: b.pid, name: p.name }; } }
  //   A — 길목 줄(마을 가운데 ↔ 일터 곧은 줄을 가로지르는 가로 줄 아홉 · 양 끝은 열림 = 돌아갈 길)
  for (let dx = -4; dx <= 4; dx++) rec.res.push(build(bA, 'A', CHOKE.x + dx, CHOKE.y, 'N'));
  //   B — 주인 없는 땅 길 목을 가로지른 벽 줄
  if (S.B) for (const [x, y] of S.B.cells) rec.res.push(build(bB, 'B', x, y, S.B.side));
  //   C — 사유지(목 칸마다 선포) 뒤 벽 줄(묻는 것은 같은 손짓 다시 = 다짐)
  if (S.C) { bC.choice = 'keep'; rec.claimC = []; const ord = S.C.cells.slice().sort((a, b) => (Math.abs(a[0] - S.C.at[0]) + Math.abs(a[1] - S.C.at[1])) - (Math.abs(b[0] - S.C.at[0]) + Math.abs(b[1] - S.C.at[1])) || a[0] - b[0] || a[1] - b[1]); for (const [x, y] of ord) QA.push(() => { tp(bC, x, y); say(bC, { type: 'claim', kind: 'personal' }); ap({ k: 'claimC', x, y, note: bC.notes.slice(-2) }); }); }
  rec.S = S; ap(rec);
  return rec;
}
function doBuildC(S) {
  const rec = { k: 'siteC', res: [] }, bC = B.bC;
  if (S.C) for (const [x, y] of S.C.cells) QA.push(() => ap(Object.assign({ k: 'buildC' }, build(bC, 'C', x, y, S.C.side))));
  ap(rec); return rec;
}
// ── 재기 ──
let SITEO = null;
function setSite(o) { SITEO = o; E.clear(); for (const w of o.walls) if (w.id) addEdge(w.kind, w.x, w.y, w.side, w.id); }
function crossed(ax, ay, bx, by) {   // 칸 걸음 — 지난 벽 변 목록(대각은 두 L 길이 다 막혔을 때만)
  const out = []; let cx = ax, cy = ay;
  const eOf = (fx, fy, sx, sy) => sx === 1 ? ek(fx, fy, 'E') : sx === -1 ? ek(fx - 1, fy, 'E') : sy === 1 ? ek(fx, fy + 1, 'N') : ek(fx, fy, 'N');
  for (let g = 0; (cx !== bx || cy !== by) && g < 64; g++) {
    const sx = Math.sign(bx - cx), sy = Math.sign(by - cy);
    if (sx && sy) { const p1 = [eOf(cx, cy, sx, 0), eOf(cx + sx, cy, 0, sy)].filter((k) => E.has(k)), p2 = [eOf(cx, cy, 0, sy), eOf(cx, cy + sy, sx, 0)].filter((k) => E.has(k)); if (p1.length && p2.length) out.push(p1[0]); cx += sx; cy += sy; }
    else if (sx) { const k = eOf(cx, cy, sx, 0); if (E.has(k)) out.push(k); cx += sx; }
    else { const k = eOf(cx, cy, 0, sy); if (E.has(k)) out.push(k); cy += sy; }
  }
  return out;
}
let CAR = new Set();
const NC = new Map(), MV = new Map(), NR = {};
function measure(t) {
  if (!E.size) return;
  if (!NC.size) for (const w of E.values()) for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const k = (w.x + dx) + ',' + (w.y + dy); const s0 = NC.get(k) || new Set(); s0.add(w.kind); NC.set(k, s0); }
  const P = Z('players'), BL = Z('buildings'), act = Z('activeChunkKeys'), CM = Z('chunkManager'), ph = phaseOf(t);
  for (const [pid, p] of P) {
    if (!p.isNpc) continue;
    const cx = Math.floor(p.x / SZ), cy = Math.floor(p.y / SZ), o = prev.get(pid);
    prev.set(pid, [cx, cy]);
    const nk = NC.get(cx + ',' + cy);
    if (nk) { const q = Math.round(p.x) + ',' + Math.round(p.y), m = MV.get(pid); if (!m || m[0] !== q) MV.set(pid, [q, t]); const st0 = m && m[0] === q ? t - m[1] : 0;
      if (CAR_RUN && CAR.has(pid) && nk.has('C')) { const c = (globalThis.__t83cn = globalThis.__t83cn || new Map()); const q0 = c.get(pid); if (!q0 || q0.d !== day) { c.set(pid, { d: day }); ap({ k: 'cn', d: day, t: +t.toFixed(1), pid, at: [cx, cy], st: st0 }); } else if (st0 >= 20 && !q0.s) { q0.s = 1; ap({ k: 'cnStuck', d: day, t: +t.toFixed(1), pid, at: [cx, cy], st: st0 }); } }
      for (const kd of nk) { const r = NR[ph + '|' + kd] || (NR[ph + '|' + kd] = { near: new Set(), stuck: new Set(), car: new Set() }); r.near.add(pid); if (st0 >= 20) r.stuck.add(pid); if (CAR.has(pid)) r.car.add(pid); } }
    if (!o || (o[0] === cx && o[1] === cy)) continue;
    const L = crossed(o[0], o[1], cx, cy);
    for (const k of L) { const w = E.get(k), key = ph + '|' + w.kind; const r = X[key] || (X[key] = { n: 0, ids: new Set(), car: 0, act: 0, mem: 0, jobs: {}, jump: 0 });
      r.n++; r.ids.add(pid); if (CAR.has(pid)) r.car++; if (act.has(CM.keyOf(Math.floor(w.x * SZ / CM.chunkSize), Math.floor(w.y * SZ / CM.chunkSize)))) r.act++; if (BL.has(w.id)) r.mem++;
      const j = p.simJob || (CAR.has(pid) ? 'caravan' : '?'); r.jobs[j] = (r.jobs[j] || 0) + 1; if (Math.abs(o[0] - cx) + Math.abs(o[1] - cy) > 2) r.jump++;
      if (r.n <= 6) ap({ k: 'x', t: +t.toFixed(1), ph, kind: w.kind, pid, job: j, from: o, to: [cx, cy], mem: BL.has(w.id) ? 1 : 0 }); }
  }
}
function routeHits(st) {   // 교역로(메모리 routeCache)가 벽 변을 지나나 — 꼴별 쌍
  const SV = VSf(), out = {}; const cellsOf = SV.__t1440.cells;
  for (const [key, pts] of (st.routeCache || new Map())) {
    if (!pts || pts.length < 2) continue; let last = null;
    for (let k = 1; k < pts.length; k++) cellsOf(pts[k - 1], pts[k], (x, y) => { if (last) for (const e of crossed(last[0], last[1], x, y)) { const kd = E.get(e).kind; (out[kd] || (out[kd] = new Set())).add(String(key)); } last = [x, y]; return false; });
  }
  const r = {}; for (const k of Object.keys(out)) r[k] = [...out[k]].sort(); return r;
}
function routesAt(st) {   // 자리 칸을 지나는 쌍(벽을 비켜 가도 같은 쌍인지 보려고)
  const S = SITEO && SITEO.S; if (!S) return {}; const r = {};
  const SV = VSf();
  for (const kd of ['B', 'C']) { const G = S[kd]; if (!G) continue; const box = G.cells.map(([x, y]) => x + ',' + y); const ks = new Set();
    for (const [key, pts] of (st.routeCache || new Map())) { if (!pts || pts.length < 2) continue; let hit = false; for (let k = 1; k < pts.length && !hit; k++) SV.__t1440.cells(pts[k - 1], pts[k], (x, y) => { if (Math.abs(x - G.at[0]) <= 8 && Math.abs(y - G.at[1]) <= 8) hit = true; return false; }); if (hit) ks.add(String(key)); }
    r[kd] = [...ks].sort(); }
  return r;
}
function win(t, tag) {
  const H = Z('__testBind()'), BL = Z('buildings'), act = Z('activeChunkKeys'), CM = Z('chunkManager'), P = Z('players'), SV = VSf(), st = SV.__t1440.state();
  CAR = new Set(); try { for (const b of (st.caravanBodies || new Map()).values()) if (b && b.pid) CAR.add(b.pid); } catch (e) {}
  const o = { k: 'w', tag, t: +t.toFixed(1), ph: phaseOf(t), V: Date.now(), d: day };
  const per = {};
  for (const w of E.values()) { const r = per[w.kind] || (per[w.kind] = { walls: 0, mem: 0, act: 0, db: 0 }); r.walls++; if (BL.has(w.id)) r.mem++; if (act.has(CM.keyOf(Math.floor(w.x * SZ / CM.chunkSize), Math.floor(w.y * SZ / CM.chunkSize)))) r.act++; }
  try { const ids = [...E.values()].map((w) => +String(w.id).slice(1)).filter((x) => x > 0); const row = Z('db').db.prepare(`SELECT id FROM buildings WHERE id IN (${ids.join(',') || 0})`).all(); const s = new Set(row.map((r) => 'b' + r.id)); for (const w of E.values()) if (s.has(w.id)) per[w.kind].db++; } catch (e) { o.dbErr = e.message; }
  //   둘레 몸(벽 칸 2칸 안) · 선 몸(30초 동안 안 움직임) · 벽 칸 위에 선 몸
  for (const w of E.values()) { const r = per[w.kind]; r.near = r.near || new Set(); r.on = r.on || new Set(); }
  for (const [pid, p] of P) { if (!p.isNpc) continue; const cx = Math.floor(p.x / SZ), cy = Math.floor(p.y / SZ);
    for (const w of E.values()) { const dd = Math.max(Math.abs(cx - w.x), Math.abs(cy - w.y)); if (dd <= 2) per[w.kind].near.add(pid); if (dd === 0) per[w.kind].on.add(pid); } }
  for (const k of Object.keys(per)) { const r = per[k]; const nr = [...r.near]; let still0 = 0; for (const pid of nr) { const p = P.get(pid), s = still.get(pid), q = Math.round(p.x) + ',' + Math.round(p.y); if (s === q) still0++; still.set(pid, q); } r.near = nr.length; r.still = still0; r.on = r.on.size; r.car = nr.filter((x) => CAR.has(x)).length; }
  o.per = per;
  try { const RR = Z('RoadRule'); if (RR) { const s = RR._st; o.rr = s ? { judge: s.judge, free: s.free, protected: s.protected, yield: s.yield, marks: s.marks, step: s.step } : null; o.rrS = { U: RR._S.edge.U.size, P: RR._S.edge.P.size, V: RR._S.edge.V.size, marked: RR._S.marked.size }; } } catch (e) { o.rrErr = e.message; }
  try { const z = Z('_t1440Zs'); o.zs = {}; for (const k of ['ins', 'upd', 'del', 'claimSet', 'free', 'prot', 'yield', 'ask', 'confirm', 'refuse', 'pend', 'pendDone', 'roadNote', 'close', 'closeVil', 'breaks', 'breakU', 'breakMark', 'breakPass', 'vilJob', 'vilSkip', 'grudge', 'vpOn', 'vpOff']) if (z[k] != null) o.zs[k] = z[k]; o.zs.gate = z.gate; } catch (e) { o.zsErr = e.message; }
  //   원한 — 봇 셋(이 판의 손님 id · K 판 id 도)
  try { const ids = new Set(); for (const b of Object.values(B)) if (b.pid) ids.add(b.pid); if (SITE) for (const k of ['bA', 'bB', 'bC']) if (SITE[k] && SITE[k].pid) ids.add(SITE[k].pid); if (SITEO) for (const k of ['bA', 'bB', 'bC']) if (SITEO[k] && SITEO[k].pid) ids.add(SITEO[k].pid);
    const G = []; for (const v of (st.villages || [])) { const e = v && v.econ; if (!e) continue; for (const pid of ids) { const g = {}; for (const f of ['_grudge', '_grudgeLand', '_grudgeNote']) { const m = e[f]; if (!m) continue; for (const kk of Object.keys(m)) if (kk.indexOf(pid) >= 0) g[f + ':' + kk] = typeof m[kk] === 'number' ? +m[kk].toFixed(4) : JSON.stringify(m[kk]).slice(0, 120); } if (Object.keys(g).length) G.push([v.name, pid, g]); } }
    o.grudge = G; o.owe = []; const ow = Z('_t1447Owe'); for (const pid of ids) if (ow.has(pid)) o.owe.push([pid, JSON.stringify(ow.get(pid)).slice(0, 300)]); } catch (e) { o.grErr = e.message; }
  try { o.routeHit = routeHits(st); o.routeAt = routesAt(st); o.nRoutes = st.routeCache ? st.routeCache.size : null; } catch (e) { o.rtErr = e.message; }
  //   몹 — 봇 곁 · 자리 곁(20칸)
  try { const M = Z('mobs'); const at = []; for (const b of Object.values(B)) { const p = me(b); if (p) at.push([b.label, p.x, p.y]); } if (SITEO) at.push(['A@', CHOKE.x * SZ + 16, CHOKE.y * SZ + 16]);
    o.mobs = {}; for (const [lb, x, y] of at) o.mobs[lb] = [...M.values()].filter((m) => Math.hypot(m.x - x, m.y - y) < 20 * SZ).map((m) => { const r = [m.id, m.type, Math.round(m.x), Math.round(m.y), m.hp]; const tg = Object.keys(m).filter((k) => /target|aggro|chase/i.test(k) && m[k] != null && typeof m[k] !== 'object').map((k) => k + '=' + m[k]); if (tg.length) r.push(tg.join(' ')); return r; }).sort((a, b) => String(a[0]).localeCompare(String(b[0]))).slice(0, 30);
    o.mobN = M.size; } catch (e) { o.mobErr = e.message; }
  o.bots = {}; for (const b of Object.values(B)) { const p = me(b); o.bots[b.label] = { on: b.ws && b.ws.readyState === 1, pid: b.pid, at: p ? [Math.floor(p.x / SZ), Math.floor(p.y / SZ)] : null, n: b.n, notes: b.notes.length, seen: b.seen, want: b.want ? b.want.size : null }; }
  o.NR = {}; for (const k of Object.keys(NR)) o.NR[k] = { near: NR[k].near.size, stuck: NR[k].stuck.size, car: NR[k].car.size };
  try { const T = Z('_t1989'); o.t1989 = Object.assign({ n: T.byId.size, e: T.byEdge.size }, T.st); } catch (e) {}
  o.nCar = CAR.size; o.X = {}; for (const k of Object.keys(X)) { const r = X[k]; o.X[k] = { n: r.n, ids: r.ids.size, car: r.car, act: r.act, mem: r.mem, jump: r.jump, jobs: r.jobs }; }
  ap(o);
}
// ── 틱 ──
let pingT = 0; const QA = [];
function tick() {
  nT++; const SV = VSf(); const st = SV && SV.__t1440 && SV.__t1440.state(); const d = st && st.world ? st.world.day : null; if (d == null) return;
  if (day !== d) { if (day != null && E.size) win(V0 != null ? (Date.now() - V0) / 1000 : -1, 'd' + d); day = d; }
  if (d !== 72 && !(CAR_RUN && d > 72 && V0 != null)) return;
  if (V0 == null) V0 = Date.now();
  if (!done.gate && globalThis.__t745Ctl) { done.gate = true; globalThis.__t745Ctl.setGate(() => pending === 0); }
  const t = (Date.now() - V0) / 1000;
  if (MODE === 'K') {
    if (!done.join && t >= 20) { done.join = true; for (const l of ['bA', 'bB', 'bC']) join(l); ap({ k: 'join', t, bots: Object.values(B).map((b) => [b.label, b.joinWhy, b.joinRealMs]) }); }
    if (!done.b1 && t >= 25) { done.b1 = true; const r = doBuild(); SITEO = { V0, S: r.S, walls: r.res.slice(), bA: r.bA, bB: r.bB, bC: r.bC, pick: r.pick }; }
    if (!done.b2 && t >= 40) { done.b2 = true; doBuildC(SITEO.S); }
    if (!done.b3 && t >= 55) { done.b3 = true; for (const b of Object.values(B)) me(b); SITEO.bA = { pid: B.bA.pid }; SITEO.bB = { pid: B.bB.pid }; SITEO.bC = { pid: B.bC.pid }; const kOf = { [B.bA.pid]: 'A', [B.bB.pid]: 'B', [B.bC.pid]: 'C' }; SITEO.walls = []; for (const bd of Z('buildings').values()) if (bd.type === 'wall' && kOf[bd.ownerId]) SITEO.walls.push({ kind: kOf[bd.ownerId], x: Math.floor(bd.x / SZ), y: Math.floor(bd.y / SZ), side: (bd.data && bd.data.side) || 'N', id: bd.id, mark: bd.data && bd.data.t1440c ? JSON.stringify(bd.data.t1440c) : null }); SITEO.walls.sort((a, b) => a.kind.localeCompare(b.kind) || a.x - b.x || a.y - b.y); setSite(SITEO);
      try { SITEO.claims = [...Z('claims').values()].filter((c) => kOf[c.ownerPid]).map((c) => ({ k: kOf[c.ownerPid], x: c.x / SZ, y: c.y / SZ, w: c.w / SZ, h: c.h / SZ, pass: c.t1440pass || null, kind: c.kind })); } catch (e) { SITEO.claimErr = e.message; } SITEO.notes = {}; for (const b of Object.values(B)) SITEO.notes[b.label] = b.notes.slice(); fs.writeFileSync(OUT + '.site.json', JSON.stringify(SITEO)); for (const b of Object.values(B)) standAt(b); win(t, 'built'); }
    if (!done.leave && t >= 300 && process.env.T1983_NOLEAVE !== '1') { done.leave = true; win(t, 'pre-leave'); const f = SITEO.S.farAt; for (const b of Object.values(B)) tp(b, f[0], f[1]); ap({ k: 'leave', t, far: f }); }
  } else {
    if (!done.site) { done.site = true; setSite(SITE); SITEO = SITE; win(t, 'boot'); }
    if (!done.join && t >= 600) { done.join = true; win(t, 'pre-join'); for (const l of ['bA', 'bB', 'bC']) { const b = join(l); b.want = new Set(SITE.walls.filter((w) => w.id && w.kind === (l === 'bA' ? 'A' : l === 'bB' ? 'B' : 'C')).map((w) => w.id)); } ap({ k: 'join', t }); done.vis = true; }
    if (done.join && !done.go && t >= 605) { done.go = true; for (const b of Object.values(B)) { b.joinV = Date.now(); standAt(b); } ap({ k: 'go', t, bots: Object.values(B).map((b) => [b.label, b.joinWhy, b.joinRealMs, b.want.size, b.notes.slice(-1)]) }); done.vis = false; win(t, 'go'); }
    if (done.join && !done.vis) { const BL = Z('buildings'); const all = SITE.walls.filter((w) => w.id); const inMem = all.filter((w) => BL.has(w.id)).length; if (!done.mem && inMem === all.length) { done.mem = true; ap({ k: 'vis', what: 'mem', t, dt: +(t - 605).toFixed(2), n: inMem }); } if (Object.values(B).every((b) => b.want && !b.want.size)) { done.vis = true; ap({ k: 'vis', what: 'bot', t, dt: +(t - 605).toFixed(2), seen: Object.fromEntries(Object.values(B).map((b) => [b.label, b.seen])) }); } if (t > 900 && !done.vis) { done.vis = true; ap({ k: 'vis', what: 'bot-timeout', t, inMem, left: Object.fromEntries(Object.values(B).map((b) => [b.label, [...(b.want || [])]])) }); } }
  }
  if (QA.length) QA.shift()();
  if (t - pingT >= 5) { pingT = t; for (const b of Object.values(B)) { say(b, { type: 'ping', t: Date.now() }); say(b, { type: 'input', seq: nT, vx: 0, vy: 0 }); } }
  if (E.size && (nT % 2) === 0) measure(t);
  if (E.size && (nT % 30) === 0 && t >= 280 && t <= 1440) { const P = Z('players'), A = []; for (const [pid, p] of P) { if (!p.isNpc) continue; const cx = Math.floor(p.x / SZ), cy = Math.floor(p.y / SZ); if (Math.abs(cx - CHOKE.x) <= 8 && Math.abs(cy - CHOKE.y) <= 4) A.push(pid + ':' + cx + ',' + cy); } A.sort(); ap({ k: 'tr', t: Math.round(t), a: A }); }
  const w = Math.floor(t / 30); if (E.size && w !== lastW && t > 0) { lastW = w; win(t, 'w' + w * 30); }
}
function standAt(b) { const S = SITEO.S; const at = b.label === 'bA' ? [CHOKE.x - 6, CHOKE.y + 1] : b.label === 'bB' ? (S.B && S.B.cells[0]) : (S.C && S.C.cells[0]); if (at) tp(b, at[0], at[1]); }
process.on('exit', () => { try { win(V0 != null ? (Date.now() - V0) / 1000 : -1, 'exit'); ap({ k: 'notes', bots: Object.fromEntries(Object.values(B).map((b) => [b.label, { pid: b.pid, ty: b.ty, notes: b.notes.slice(-40), seen: b.seen }])) }); } catch (e) {} });
if (globalThis.__t1951) { const si0 = globalThis.__t1951.si;
  globalThis.__t1951.si = function (f, ...rest) { return si0.call(this, function () { try { return f.apply(this, arguments); } finally { try { tick(); } catch (e) { ap({ err: e.message, st: String(e.stack).slice(0, 400) }); } } }, ...rest); }; }
else ap({ err: 'no __t1951' });
