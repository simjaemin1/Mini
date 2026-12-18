#!/usr/bin/env node
// @regress
// @bait 3
// === scripts/test-t2161-wake-water.js — 깨어난 알림에 "마실 물은 <방위>으로 n걸음쯤에 있습니다." 한 줄(★T2175 방위 = 정본 낱말 · 화면에서 보는 쪽) (T2161 · 손잡이 없음 · 글만) ==========
// ★왜 [지시 T2161 · T2155 봇 실측] 깬 손님에게 물이 어디 있는지 아무도 말하지 않았다 — 쉼터 → 민물 9 ~ 19 m 인데 밤 화면엔 넷 중 셋이 안 보이고,
//   「지금 할 일」 칸 · 서버 깸 알림 둘 다 물 말 0. 깨어난 알림(서버 글 · 들 죽음 길 · 마을 안 T88 ② 길)에 길 걸음 · 방위 한 줄을 붙인다.
// 판(운영 함수 그대로 — 존 아이가 마을 켜고 뜬다):
//   ⓐ 네 마을(농촌22 · 어촌1 · 광산4 · 임업2 — 없으면 쉼터 선 앞 넷) 쉼터 문 앞에서 줄이 가리킨 쪽 · 걸음 = 하네스 따로 짠 길 찾기(8방 · 120걸음)와 맞음(±3걸음 · 방위 여덟 갈래)
//   ⓑ 60걸음 안에 바다뿐인 자리 — 가까운 줄 없음(바다는 안 가리킴 · ★[T2190] 먼 민물이 있으면 "멀리" 줄은 선다)
//   ⓒ 60걸음 안에 민물이 없는 자리(첫 민물 64걸음 넘게) — ★[T2190 PM 결정] "마실 물은 멀리 …" 줄(종전 = 줄 없음)
//   ⓓ 들에서 굶어 쓰러져(죽음 길) 깬 알림 · 마을 안에서 쓰러져(T88 ②) 깬 알림 · 추위로 쓰러져(죽 없음) 깬 알림 — 셋 다 끝에 그 자리의 줄
// 미끼: ㉠ 알림에 안 붙임 → ⓓ 빨강 · ㉡ 바다도 물로 침 → ⓑ 빨강 · ㉢ 60걸음 상한을 200 으로 → ⓒ 빨강
'use strict';
if (require.main === module) require('./lib-port').noCentral();
const path = require('path');
const fs = require('fs');
const { spawnSync } = require('child_process');
const LB = require('./lib-bait');
const ROOT = path.join(__dirname, '..');
const ZFILE = path.join(ROOT, 'server', 'zone.js');
const BAITS = {
  b1: [["(_w2161 ? ' ' + _w2161.text : '')", "''"]],
  b2: [['if (isWaterTileLocal(px, py)) return !isSeaTileLocal(px, py);', 'if (isWaterTileLocal(px, py)) return true;']],
  b3: [['const T2161_MAX_STEPS = 60;', 'const T2161_MAX_STEPS = 200;']],
};
const NAMES = ['농촌22', '어촌1', '광산4', '임업2'];

async function child(arm) {
  const TMP = path.join(require('./lib-tmp').dir('t2161'), `w-${arm}-${process.pid}.db`);
  Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(require('./lib-port').port(39980)), DB_PATH: TMP, ENABLE_VILLAGES: '1', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0',
    DOWN_RESCUE_WINDOW_MS: '2000', DOWN_WAKE_GAMEMIN: '1', T88_WAKE_DIST: '0' });
  const pairs = BAITS[arm];
  if (pairs) {
    const Module = require('module'), _c = Module.prototype._compile;
    Module.prototype._compile = function (content, filename) {
      if (filename === ZFILE) for (const [a, b] of pairs) { if (LB.count(content, a) !== 1) { process.stdout.write('@@' + JSON.stringify({ err: 'bait ' + a.slice(0, 40) }) + '\n'); process.exit(3); } content = content.split(a).join(b); }
      return _c.call(this, content, filename);
    };
  }
  const _l = console.log; console.log = () => {}; console.warn = () => {}; console.error = () => {};
  const Zone = require(ZFILE); console.log = _l;
  const H = Zone.__testBind(), Bd = H.Body, SV = H.SimVillages, BB = Zone.__t2023Bind();
  const Streams = require(path.join(ROOT, 'server', 'streams'));
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const out = {};
  let n = 0;
  const mk = (name, x, y) => { const msgs = []; const p = { pid: 'p_' + (++n) + name, playerId: 't2161_' + name, name, persistent: false, ws: { readyState: 1, send: (s) => { try { msgs.push(JSON.parse(s)); } catch (e) {} } },
    x, y, vx: 0, vy: 0, floor: 0, hp: 100, maxHp: 100, hunger: 100, thirst: 100, vp: 0, inventory: {}, toolItems: [], equipment: [], equipSlots: {}, craftSkill: {}, craftLog: {}, oreLedger: {}, oreCarry: {}, dishes: [], lots: {},
    isNpc: false, isDown: false, tribeId: null, tribeName: null, _homeZone: null, lastDamagedAt: 0, lastSeen: Date.now() };
    p.notes = () => msgs.filter((m) => m.type === 'notice').map((m) => m.text); Bd.ensure(p); H.players.set(p.pid, p); return p; };
  for (let k = 0; k < 12; k++) { const r = H._shelterBackfill(); if (!(r.left > 0)) break; await sleep(600); }
  const all = (SV.clientVillages() || []).filter((v) => { try { return !!SV.shelterOf(v.id); } catch (e) { return false; } });
  const pick = NAMES.map((nm) => all.find((v) => v.name === nm)).filter(Boolean);
  for (const v of all) if (pick.length < 4 && !pick.includes(v)) pick.push(v);
  out.vils = all.length; out.names = pick.map((v) => v.name);
  // ── 하네스 따로 짠 길 찾기(제품 함수를 안 부름) — 8방 · 대각 √2 · 모서리 자르기 금지 · 민물 = 큰 물 민물 · 우물 칸 · 개울 칸 / 바다 따로 ──
  const blk = (tx, ty) => H.isTerrainBlockedLocal(tx * 32 + 16, ty * 32 + 16);
  const wells = []; for (const b of BB.buildings.values()) if (b && b.type === 'well' && b.data) wells.push([b.data.x0, b.data.y0]);
  const stream = (tx, ty) => { try { return !!(Streams.ON && Streams.load('hanbando') && Streams.isStreamLocal('hanbando', tx * 32 + 16, ty * 32 + 16)); } catch (e) { return false; } };
  const kind = (tx, ty) => { const px = tx * 32 + 16, py = ty * 32 + 16; if (H.isWaterTileLocal(px, py)) return H.isSeaTileLocal(px, py) ? 'sea' : 'fresh'; if (wells.some(([a, b]) => tx >= a && tx <= a + 1 && ty >= b && ty <= b + 1)) return 'fresh'; return stream(tx, ty) ? 'fresh' : null; };
  // ★[T2175] 방위 = 화면에서 보는 쪽 — 하네스가 따로 돌림(화면 x = 세계 x − 세계 y · 화면 y = (세계 x + 세계 y) / 2 · 제품 함수 안 부름) 뒤 화면 여덟 쪽
  const SCR = ['해 뜨는 쪽', '해 뜨는 남쪽', '남쪽', '해 지는 남쪽', '해 지는 쪽', '해 지는 북쪽', '북쪽', '해 뜨는 북쪽'];
  const octDir = (ax, ay) => { const o = ((Math.round(Math.atan2((ax + ay) / 2, ax - ay) / (Math.PI / 4)) % 8) + 8) % 8; return SCR[o]; };
  function ref(x, y, cap) {
    const sx = Math.floor(x / 32), sy = Math.floor(y / 32); const D = new Map([[sx * 131072 + sy, 0]]); const open = [[0, sx, sy]]; const pu = (e) => { open.push(e); let i = open.length - 1; while (i > 0) { const j = (i - 1) >> 1; if (open[j][0] <= open[i][0]) break; [open[i], open[j]] = [open[j], open[i]]; i = j; } }; const po = () => { const t = open[0], l = open.pop(); if (open.length) { open[0] = l; let i = 0; for (;;) { const a = 2 * i + 1, b = a + 1; let m = i; if (a < open.length && open[a][0] < open[m][0]) m = a; if (b < open.length && open[b][0] < open[m][0]) m = b; if (m === i) break; [open[i], open[m]] = [open[m], open[i]]; i = m; } } return t; };
    let fresh = null, sea = null; const goals = [];
    while (open.length) { const [d, tx, ty] = po(); if (d > D.get(tx * 131072 + ty)) continue; if (d > cap) break;
      if (fresh != null && d > fresh + 1.01) break;
      const ws = []; if (stream(tx, ty)) ws.push([tx, ty, 'fresh']); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = kind(tx + dx, ty + dy); if (k) ws.push([tx + dx, ty + dy, k]); }
      for (const [wx, wy, k] of ws) { if (k === 'sea') { if (sea == null) sea = d; continue; } if (fresh == null) fresh = d; goals.push({ d, dir: (wx === sx && wy === sy) ? null : octDir(wx - sx, wy - sy) }); }
      for (const [dx, dy, c] of [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, Math.SQRT2], [1, -1, Math.SQRT2], [-1, 1, Math.SQRT2], [-1, -1, Math.SQRT2]]) {
        const nx = tx + dx, ny = ty + dy; if (blk(nx, ny) || (dx && dy && (blk(tx + dx, ty) || blk(tx, ty + dy)))) continue;
        const k = nx * 131072 + ny, nd = d + c; if (nd < (D.has(k) ? D.get(k) : Infinity)) { D.set(k, nd); pu([nd, nx, ny]); } } }
    return { fresh, sea, dirs: [...new Set(goals.map((g) => g.dir))] };
  }
  try {
    // ⓐ 네 마을 쉼터 문 앞
    out.a = pick.map((v) => { const sh = SV.shelterOf(v.id); const L = H._t2161WaterLine(sh.x, sh.y); const R = ref(sh.x, sh.y, 120);
      return { name: v.name, line: L && L.text, steps: L && L.steps, dir: L && L.dir, legs: L && L.legs, refSteps: R.fresh == null ? null : Math.max(1, Math.round(R.fresh)), refDirs: R.dirs }; });
    // ⓑ 바다뿐인 자리 · ⓒ 민물 먼 자리 — 마을 둘레 고리에서 찾음
    const ring = (pred) => { for (const v of all) { const sh = SV.shelterOf(v.id); const cx = Math.floor(sh.x / 32), cy = Math.floor(sh.y / 32);
      for (let r = 20; r <= 320; r += 6) for (let a = 0; a < 32; a++) { const tx = Math.round(cx + r * Math.cos(a / 32 * 2 * Math.PI)), ty = Math.round(cy + r * Math.sin(a / 32 * 2 * Math.PI));
        if (blk(tx, ty)) continue; const got = pred(tx, ty); if (got) return Object.assign({ tx, ty, vil: v.name }, got); } } return null; };
    const seaSpot = ring((tx, ty) => { if (![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => kind(tx + dx, ty + dy) === 'sea')) return null; const R = ref(tx * 32 + 16, ty * 32 + 16, 62); return (R.fresh == null && R.sea != null) ? { sea: R.sea } : null; });
    out.b = seaSpot ? Object.assign(seaSpot, { line: (H._t2161WaterLine(seaSpot.tx * 32 + 16, seaSpot.ty * 32 + 16) || {}).text || null }) : null;
    let tries = 0;
    const farSpot = ring((tx, ty) => { if (++tries % 5) return null; const R = ref(tx * 32 + 16, ty * 32 + 16, 120); return (R.fresh != null && R.fresh > 64 && R.sea == null) ? { fresh: Math.round(R.fresh) } : null; });
    out.c = farSpot ? Object.assign(farSpot, { line: (H._t2161WaterLine(farSpot.tx * 32 + 16, farSpot.ty * 32 + 16) || {}).text || null }) : null;
    // ⓓ 깨어난 알림 셋
    const wildNear = (v) => { const sh = SV.shelterOf(v.id); for (let d = 400; d < 8000; d += 64) for (const [ux, uy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = sh.x + ux * d, y = sh.y + uy * d; if (H.isTerrainBlockedLocal(x, y)) continue; if ((SV.shelterAt(x, y) || 0) > 0) continue;
      const w = H.nearestVillageWake(x, y); if (w && w.vid === v.id) return { x, y }; } return null; };
    async function fall(tag, v, where, cold) {
      const at = where === 'in' ? SV.shelterOf(v.id) : wildNear(v); if (!at) return { err: 'no spot ' + v.id };
      const p = mk(tag, at.x, at.y); if (!cold) { p.hunger = 0; p.thirst = 0; }
      H.damagePlayer(p, 200, cold ? 'extreme:cold' : 'extreme:hunger+thirst'); const down = !!p.isDown;
      H.resolveDowned(p); const wild = p._diedInWild === true;
      for (let i = 0; i < 60 && p.isDown; i++) { await sleep(150); H.tickDowned(Date.now()); }
      const note = p.notes().filter((t) => /깨어났습니다/.test(t)).pop() || '';
      const L = H._t2161WaterLine(p.x, p.y);
      H.players.delete(p.pid);
      return { down, wild, up: !p.isDown, hunger: Math.round(p.hunger), note, want: L ? L.text : null };
    }
    out.d = { wild: await fall('wild', pick[0], 'wild'), inv: await fall('inv', pick[1], 'in'), cold: await fall('cold', pick[2], 'wild', true) };
  } catch (e) { out.err = String(e && e.stack || e).slice(0, 400); }
  for (const s of ['', '-wal', '-shm']) { try { fs.unlinkSync(TMP + s); } catch (e) {} }
  process.stdout.write('@@' + JSON.stringify(out) + '\n'); process.exit(0);
}

if (process.argv[2] === '--child') { child(process.argv[3]); return; }

let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
function run(arm) {
  const r = spawnSync(process.execPath, ['--experimental-sqlite', __filename, '--child', arm], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 26, timeout: 900000 });
  const line = String(r.stdout || '').split('\n').filter((l) => l.startsWith('@@')).pop();
  try { return JSON.parse(line.slice(2)); } catch (e) { return { err: `rc=${r.status} ${String(r.stderr || '').slice(-300)}` }; }
}
console.log('\n=== 깨어난 알림에 마실 물 한 줄 (T2161) ===');
const R = run('real'), M1 = run('b1'), M2 = run('b2'), M3 = run('b3');
ok(!R.err && !M1.err && !M2.err && !M3.err, '[전제] 아이 넷이 다 돌았다', [R.err, M1.err, M2.err, M3.err].filter(Boolean).join(' | '));
ok(R.vils >= 4 && R.a && R.a.length === 4, '[전제] 쉼터 선 마을 넷 넘음', `${R.vils} · ${JSON.stringify(R.names)}`);
// ★[T2182] 글대로 곧게 걸어 못 닿는 마을은 벽을 센 키 쪽 마디 글 — 그때는 걸음이 땅만 센 길 이상 · 꼴만 본다(마디 · 닿음은 test-t2182-water-legs)
const A_ = (o) => o && o.line && o.refSteps != null && ((o.legs === 1 && Math.abs(o.steps - o.refSteps) <= 3 && o.refDirs.includes(o.dir) && new RegExp(`^마실 물은 ${o.dir}으로 ${o.steps}걸음쯤에 있습니다\\.$`).test(o.line))
  || (o.steps >= o.refSteps - 1 && /^마실 물은 (먼저 \S.*?으로 \d+걸음, 거기서 \S.*?(으로 \d+걸음쯤에 있습니다|에 있습니다\(모두 \d+걸음쯤\))|\S.*?으로 \d+걸음쯤에 있습니다)\.$/.test(o.line)));
for (const o of (R.a || [])) ok(A_(o), `ⓐ ${o.name} 쉼터 문 앞 — 곧게 닿는 줄이면 쪽 · 걸음이 따로 짠 길 찾기와 맞음(±3 · 여덟 갈래) · 마디 글이면 걸음 ≥ 땅 길`, JSON.stringify(o));
const B_ = (o) => o && o.sea != null && (o.line === null || /^마실 물은 멀리 /.test(o.line));
ok(B_(R.b), 'ⓑ ★60걸음 안에 바다뿐인 자리 — 가까운 줄 없음(없거나 먼 민물 "멀리" 줄)', JSON.stringify(R.b));
const C_ = (o) => o && o.fresh > 64 && typeof o.line === 'string' && /^마실 물은 멀리 /.test(o.line);
ok(C_(R.c), 'ⓒ ★첫 민물이 64걸음 넘는 자리 — "마실 물은 멀리 …" 줄(T2190)', JSON.stringify(R.c));
const D_ = (o, wild) => o && o.down && o.up && o.wild === wild && o.want && o.note.endsWith(' ' + o.want);
ok(D_(R.d && R.d.wild, true), 'ⓓ ★들에서 굶어 쓰러져(죽음 길) 깬 알림 끝에 그 자리 물 줄', JSON.stringify(R.d && R.d.wild));
ok(D_(R.d && R.d.inv, false), 'ⓓ ★마을 안에서 쓰러져(T88 ②) 깬 알림 끝에 물 줄', JSON.stringify(R.d && R.d.inv));
ok(D_(R.d && R.d.cold, true) && !/죽 한 그릇/.test(R.d.cold.note), 'ⓓ ★추위로 쓰러져 죽 없이 깬 알림에도 물 줄', JSON.stringify(R.d && R.d.cold));
console.log('\n미끼');
const SRC = fs.readFileSync(ZFILE, 'utf8');
const k1 = LB.count(SRC, BAITS.b1[0][0]), k2 = LB.count(SRC, BAITS.b2[0][0]), k3 = LB.count(SRC, BAITS.b3[0][0]);
ok(k1 === 1 && !M1.err && M1.d && !D_(M1.d.wild, true), '미끼 ㉠ — 바꾼 자리 1곳(알림에 안 붙임) → ⓓ 빨강', `${k1} · ${JSON.stringify(M1.d && M1.d.wild)}`);
ok(k2 === 1 && !M2.err && !B_(M2.b), '미끼 ㉡ — 바꾼 자리 1곳(바다도 물로 침) → ⓑ 빨강', `${k2} · ${JSON.stringify(M2.b)}`);
ok(k3 === 1 && !M3.err && !C_(M3.c), '미끼 ㉢ — 바꾼 자리 1곳(상한 60 → 200) → ⓒ 빨강', `${k3} · ${JSON.stringify(M3.c)}`);
console.log(`\n${fail ? '✗' : '✓'} ${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
// [T2266 탐침] 긴 판 전부 만짐 — 조각 분 재기(되돌림)
