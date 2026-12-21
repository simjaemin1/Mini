#!/usr/bin/env node
// @regress
// @bait 2
// (CI 자리 · T2326: 분류표 `ci-class.json` 긴 판(다 · 60초 넘음) — CI 잡 `long` 이 제품을 만진 가지에서만 돈다)
// === scripts/test-t2320-cook-hold.js — 켠 겨울: 붙든 화덕 길로 바로 답(칸 물음 줄을 안 기다림) (T2320 · 켬만 `T2261_BERRY_SEASON`) ====
// ★왜 [지시 T2320] T2317 판 임업1 은 붕어를 낚은 뒤 굽는 불까지 6.1분 마을 안을 돌았다 — 칸 글 「걸어서 닿는 화덕은 해 지는 남쪽으로 돌아 33걸음」이 약 20초씩 그대로였고
//   그사이 손님은 40칸을 걸어 화덕 곁(6걸음)을 지나쳤다. 같은 세계(날 319)에서 그 걸음 자리마다 다시 물으면 서버 답은 늘 같은 화덕 · 걸음 29 → 24 → 18 → 14 → 10 → 6
//   (`계측/T2320_2026-12-21/cookprobe.js`). 답이 늦은 까닭 = 칸 물음 줄이 한 물음씩 틱마다 2 ms(0.5 ms) 몫으로 돌고 같은 칸이 먼저 묻는 먹을 것 "없음" 찾기가 물음마다 120 ~ 250 조각.
// 가. 서버(존 아이 · 새 세계 · 쉼터 문 앞 손님마다):
//   ① 켬: 고른 화덕 A 의 길 가운데 칸에서 다시 물으면 줄에 안 넣고(`_t2262Q` 0) 그 자리에서 답 — 같은 화덕 · 남은 걸음(앞 걸음 − 지나온 길 ± 3)
//   ② 켬: A 의 걸음 끝 칸에서 물으면 바로 "여기"(here) 답 · 붙듦을 놓음
//   ③ 켬: 길에서 멀리(붙듦 폭 밖) 선 칸은 종전대로 줄에서 찾음
//   ④ 끔(손잡이 없음): 길 가운데 칸도 줄에서 찾음 · 바로 낸 답 0(종전 그대로)
//   ⑤ 켬: 그 끝 칸이 더는 붙든 불을 안 잡으면(붙든 불 자리가 다름) 줄에서 다시 찾음
// 미끼: ㉠ 바로 답 부름을 뺌 → ① 빨강 · ㉡ 불 확인 줄을 뺌 → ⑤ 빨강
'use strict';
if (require.main === module) require('./lib-port').noCentral();
const path = require('path');
const fs = require('fs');
const { spawnSync } = require('child_process');
const LB = require('./lib-bait');
const ROOT = path.join(__dirname, '..');
const ZFILE = path.join(ROOT, 'server', 'zone.js');
const BAITS = {
  b1: [['    const ch = _t2320CookFromHold(p, key);\n', '    const ch = null;\n']],
  b2: [['  if (!e || e[2] !== h.bx || e[3] !== h.by) return null;', '']],
};

async function child(arm) {
  const TMP = path.join(require('./lib-tmp').dir('t2320'), `w-${arm}-${process.pid}.db`);
  Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(require('./lib-port').port(39993)), DB_PATH: TMP, ENABLE_VILLAGES: '1', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0' });
  if (arm === 'off') delete process.env.T2261_BERRY_SEASON; else process.env.T2261_BERRY_SEASON = '1';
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
  const H = Zone.__testBind(), SV = H.SimVillages;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const out = { rows: [] };
  const got = [];
  const g = { playerId: 't2320-g', id: 't2320-g', name: 't2320-g', x: 0, y: 0, isNpc: false, hunger: 30, thirst: 100, hp: 100, maxHp: 100, inventory: { crucian: 1 }, toolItems: [], ws: { readyState: 1, send: (s) => got.push(JSON.parse(s)) } };
  const C = (t) => t * 32 + 16, KEY = g.playerId + '|cook';
  try {
    for (let k = 0; k < 12; k++) { const r = H._shelterBackfill(); if (!(r.left > 0)) break; await sleep(600); }
    const all = (SV.clientVillages() || []).filter((v) => { try { return !!SV.shelterOf(v.id); } catch (e) { return false; } });
    for (const v of all) { const sh = SV.shelterOf(v.id); H._t2182Wake(sh.x, sh.y); }
    H.players.set('sess-' + g.playerId, g);
    const at = (x, y) => { g.x = x; g.y = y; H._t2182Wake(x, y); };
    //   한 번 물음 — 줄에 들어갔나(queued) · 답
    function ask() {
      H._t2262Last.delete(KEY);
      const n0 = got.length; H._t2262Ask(g, { kind: 'cook' });
      const queued = H._t2262Q.length > 0, sync = got.length > n0;
      for (let i = 0; i < 400000 && H._t2262Q.length; i++) H._t2262Tick(5);
      const a = got.slice(n0).filter((m) => m.type === 'reach_hint'); return { A: a.length ? a[a.length - 1] : null, queued, sync };
    }
    for (const v of all) {
      if (out.rows.length >= 12) break;
      //   선 자리 = 쉼터에서 20 ~ 30칸 떨어진 걸을 수 있는 칸(쉼터 곁은 화덕 곁이라 "여기" 답) — 답이 서고 길이 6칸 넘는 첫 자리
      const sh0 = SV.shelterOf(v.id), cx0 = Math.floor(sh0.x / 32), cy0 = Math.floor(sh0.y / 32); let sh = null, f = null;
      for (let r = 20; r <= 30 && !sh; r += 5) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
        const x = C(cx0 + dx * r), y = C(cy0 + dy * r); if (H.isTerrainBlockedLocal(x, y) || H._t2262Known(x, y) == null) continue;
        at(x, y); H._t2315Hold.delete(KEY); const t = ask();
        if (t.A && t.A.ok && !t.A.here && t.A.steps >= 8) { sh = { x, y }; f = t; break; }
      }
      if (!sh) { (out.skip = out.skip || []).push(v.name); continue; }
      at(sh.x, sh.y);
      const A = f.A;
      const h = H._t2315Hold.get(KEY);
      const row = { name: v.name, first: { queued: f.queued }, hold: !!h, path: h && h.path ? h.path.length : 0 };
      if (!h || !h.path) {   // 끔 — 붙듦 없음: 선 자리와 끝 칸 사이 가운데 칸에서 다시 물음(줄에서 찾나만 봄)
        const mx = C(Math.floor((Math.floor(sh.x / 32) + Math.floor(A.ex / 32)) / 2)), my = C(Math.floor((Math.floor(sh.y / 32) + Math.floor(A.ey / 32)) / 2));
        at(mx, my); const M = ask(); row.mid = { queued: M.queued, sync: M.sync }; out.rows.push(row); continue;
      }
      const P = h.path.slice(), cum = h.cum.slice(), mi = Math.floor(P.length / 2);
      // ① 가운데 칸
      at(C(P[mi][0]), C(P[mi][1])); const M = ask();
      row.mid = { queued: M.queued, sync: M.sync, ok: !!(M.A && M.A.ok), same: !!(M.A && M.A.gx === A.gx && M.A.gy === A.gy), steps: M.A && M.A.steps, want: Math.round(A.steps - (cum[mi] - cum[0])) };
      // ⑤ 붙든 불 자리가 다름 → 줄(켬) — 붙듦을 다시 세운 뒤 불 자리만 바꿈
      at(sh.x, sh.y); H._t2315Hold.delete(KEY); ask();
      const h2 = H._t2315Hold.get(KEY);
      if (h2 && h2.path) { h2.bx += 7; at(C(P[mi][0]), C(P[mi][1])); const W = ask(); row.wrong = { queued: W.queued, sync: W.sync }; }
      // ③ 길에서 멀리(붙듦 폭 밖) — 가운데 칸에서 길과 먼 걸을 수 있는 칸
      at(sh.x, sh.y); H._t2315Hold.delete(KEY); ask();
      const h3 = H._t2315Hold.get(KEY);
      if (h3 && h3.path) {
        const [mx, my] = P[mi]; let far = null;
        for (let r = 16; r <= 24 && !far; r += 2) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
          const tx = mx + dx * r, ty = my + dy * r; if (H.isTerrainBlockedLocal(C(tx), C(ty)) || H._t2262Known(C(tx), C(ty)) == null) continue;
          const dmin = Math.min(...h3.path.map((c) => Math.max(Math.abs(c[0] - tx), Math.abs(c[1] - ty)))); if (dmin > 14) { far = [tx, ty]; break; }
        }
        if (far) { at(C(far[0]), C(far[1])); const F = ask(); row.far = { queued: F.queued, sync: F.sync }; }
      }
      // ② 끝 칸
      at(sh.x, sh.y); H._t2315Hold.delete(KEY); ask();
      const h4 = H._t2315Hold.get(KEY);
      if (h4 && h4.path) { at(C(h4.ex), C(h4.ey)); const E = ask(); row.end = { queued: E.queued, sync: E.sync, here: !!(E.A && E.A.here), held: H._t2315Hold.has(KEY) }; }
      out.rows.push(row);
    }
    out.stat = Object.assign({}, H._t2315Stat);
  } catch (e) { out.err = String(e && e.stack || e).slice(0, 600); }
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
console.log('\n=== 켠 겨울 — 붙든 화덕 길로 바로 답 (T2320) ===');
const SRC = fs.readFileSync(ZFILE, 'utf8');
const ARMS = process.env.T2320_ARMS ? process.env.T2320_ARMS.split(',') : ['on', 'off', 'b1', 'b2'];
const O = {}; for (const a of ARMS) O[a] = run(a);
if (process.env.T2320_DUMP) fs.writeFileSync(process.env.T2320_DUMP, JSON.stringify(O, null, 1));
ok(ARMS.every((a) => O[a] && !O[a].err), '[전제] 아이가 다 돌았다', ARMS.filter((a) => O[a] && O[a].err).map((a) => a + ': ' + O[a].err).join(' | '));
const rows = (o) => ((o && o.rows) || []).filter((r) => r.mid);
const s1 = (o) => { const r = rows(o); return { n: r.length, good: r.filter((x) => !x.mid.queued && x.mid.sync && x.mid.ok && x.mid.same && Math.abs(x.mid.steps - x.mid.want) <= 3).length, bad: r.filter((x) => !(!x.mid.queued && x.mid.sync && x.mid.same)).slice(0, 2).map((x) => [x.name, x.mid]) }; };
const R = O.on || {}, F = O.off || {};
ok(rows(R).length >= 5 && rows(R).every((x) => x.first.queued), '[전제] 켬: 선 자리(쉼터에서 20 ~ 30칸) 첫 물음은 줄에서 찾음 · 길 붙듦 다섯 마을 넘게', `${rows(R).length}`);
ok(s1(R).n >= 5 && s1(R).good === s1(R).n, '① 켬: 길 가운데 칸 — 줄 0 · 그 자리 답 · 같은 화덕 · 남은 걸음(±3)', JSON.stringify(s1(R)));
const s2 = (o) => { const r = rows(o).filter((x) => x.end); return { n: r.length, good: r.filter((x) => x.end.sync && !x.end.queued && x.end.here && !x.end.held).length }; };
ok(s2(R).n >= 5 && s2(R).good === s2(R).n, '② 켬: 끝 칸 — 바로 "여기" 답 · 붙듦 놓음', JSON.stringify(s2(R)));
const s3 = (o) => { const r = rows(o).filter((x) => x.far); return { n: r.length, good: r.filter((x) => x.far.queued && !x.far.sync).length }; };
ok(s3(R).n >= 3 && s3(R).good === s3(R).n, '③ 켬: 길에서 멀리 선 칸 — 종전대로 줄에서 찾음', JSON.stringify(s3(R)));
const s4 = rows(F).filter((x) => x.mid.queued && !x.mid.sync).length;
ok(rows(F).length >= 5 && s4 === rows(F).length && !(F.stat && F.stat.cookHeld), '④ 끔: 길 가운데 칸도 줄에서 찾음 · 바로 낸 답 0(종전 그대로)', `${s4}/${rows(F).length} · ${JSON.stringify(F.stat)}`);
const s5 = (o) => { const r = rows(o).filter((x) => x.wrong); return { n: r.length, good: r.filter((x) => x.wrong.queued && !x.wrong.sync).length }; };
ok(s5(R).n >= 5 && s5(R).good === s5(R).n, '⑤ 켬: 끝 칸이 붙든 불을 안 잡으면 줄에서 다시 찾음', JSON.stringify(s5(R)));
console.log('\n미끼');
if (O.b1) ok(LB.count(SRC, BAITS.b1[0][0]) === 1 && !O.b1.err && s1(O.b1).good < s1(O.b1).n, '미끼 ㉠ 바로 답 부름을 뺌 → ① 빨강 — 바꾼 자리 1곳', `${LB.count(SRC, BAITS.b1[0][0])} · ${JSON.stringify(s1(O.b1)).slice(0, 160)}`);
if (O.b2) ok(LB.count(SRC, BAITS.b2[0][0]) === 1 && !O.b2.err && s5(O.b2).good < s5(O.b2).n, '미끼 ㉡ 불 확인 줄을 뺌 → ⑤ 빨강 — 바꾼 자리 1곳', `${LB.count(SRC, BAITS.b2[0][0])} · ${JSON.stringify(s5(O.b2))}`);
console.log(`\n${fail ? '✗' : '✓'} ${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
