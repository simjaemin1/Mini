#!/usr/bin/env node
// @regress
// @bait 2
// === scripts/test-t2182-water-legs.js — 깨어난 알림의 물 줄을 글대로 걸으면 물에 닿는다 (T2182 · PM 결정 · 손잡이 없음 · 글만) ==========
// ★왜 [지시 T2182 · T2175 실제 길 1/4] 물 줄은 땅만 센 길 걸음 + 곧게 본 쪽 하나였다 — 물이 쉼터 뒤인 마을은 문 앞에서 글대로 곧게 가면
//   4걸음에 쉼터 뒷벽에 멎었다(51 마을 중 물 있는 45곳의 19곳). 고침: 종전 글로 닿으면 그대로 · 못 닿으면 벽을 센 키 쪽 곧은 마디 글.
// 판(존 아이 하나 · 마을 켬 · 새 세계):
//   ① 쉼터 뒤 물 마을(농촌22) — 두 마디 글("마실 물은 먼저 ○으로 n걸음, 거기서 △으로 m걸음쯤에 있습니다.")
//   ② 물 있는 마을 전부 — 하네스 따로 짠 "글만 읽는 손님"(낱말 → 키 → 세계 쪽: 키 벡터는 클라 `31-m-move.js` 글자에서 · 낱말은 정본 ·
//      걷기 술어 땅 + 벽 · 물은 하네스 따로 짠 민물 술어)이 글대로 걸어 물 이웃 칸에 닿는다(전부)
//   ③ 곧게 닿는 마을(임업2) — 종전 글 꼴 바이트("마실 물은 ○으로 n걸음쯤에 있습니다." · n = 하네스 따로 짠 땅 길 걸음 · ○ ∈ 그 길이 닿는 물 쪽)
//   ④ 마디 글 걸음 합 ≥ 땅만 센 길 걸음(벽을 세면 길어질 뿐)
// 미끼: ㉠ 마디 길 찾기가 벽을 안 셈 → ② 빨강 · ㉡ 마디를 안 폄(늘 종전 글) → ① ② 빨강
'use strict';
if (require.main === module) require('./lib-port').noCentral();
const path = require('path');
const fs = require('fs');
const { spawnSync } = require('child_process');
const LB = require('./lib-bait');
const ROOT = path.join(__dirname, '..');
const ZFILE = path.join(ROOT, 'server', 'zone.js');
const BAITS = {
  b1: [['const ok = (tx, ty, nx, ny) => !isTerrainBlockedLocal(C(nx), C(ny)) && !isBlockedByWall(C(nx), C(ny), C(tx), C(ty), 0);', 'const ok = (tx, ty, nx, ny) => !isTerrainBlockedLocal(C(nx), C(ny));']],
  b2: [['if (_t2182Read(x, y, [{ dir, n: steps }])) return old;', 'return old;']],
};
// 키 벡터 — 클라 글자에서(화면대로 읽은 키: 북쪽 = W · 해 뜨는 쪽 = D · 남쪽 = S · 해 지는 쪽 = A · 사이 = 두 키)
const MV = fs.readFileSync(path.join(ROOT, 'public', 'client', '31-m-move.js'), 'utf8');
const KV = {}; for (const k of ['w', 'd', 's', 'a']) { const m = new RegExp(`if \\(${k}\\) \\{ wx \\+= +(-?1); wy \\+= +(-?1); \\}`).exec(MV); if (m) KV[k] = [+m[1], +m[2]]; }
const KS = { '북쪽': 'w', '남쪽': 's', '해 뜨는 쪽': 'd', '해 지는 쪽': 'a', '해 뜨는 북쪽': 'wd', '해 지는 북쪽': 'wa', '해 뜨는 남쪽': 'sd', '해 지는 남쪽': 'sa' };

async function child(arm) {
  const TMP = path.join(require('./lib-tmp').dir('t2182'), `w-${arm}-${process.pid}.db`);
  Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(require('./lib-port').port(39940)), DB_PATH: TMP, ENABLE_VILLAGES: '1', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0' });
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
  const H = Zone.__testBind(), SV = H.SimVillages, BB = Zone.__t2023Bind();
  const Streams = require(path.join(ROOT, 'server', 'streams'));
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const out = {};
  try {
    for (let k = 0; k < 12; k++) { const r = H._shelterBackfill(); if (!(r.left > 0)) break; await sleep(600); }
    const all = (SV.clientVillages() || []).filter((v) => { try { return !!SV.shelterOf(v.id); } catch (e) { return false; } });
    // ── 하네스 따로: 민물 술어 · 땅 길 찾기(T2161 하네스 꼴) · 글만 읽는 손님 ──
    const wells = []; for (const b of BB.buildings.values()) if (b && b.type === 'well' && b.data) wells.push([b.data.x0, b.data.y0]);
    const stream = (px, py) => { try { return !!(Streams.ON && Streams.load('hanbando') && Streams.isStreamLocal('hanbando', px, py)); } catch (e) { return false; } };
    const freshPx = (px, py) => { if (H.isWaterTileLocal(px, py)) return !H.isSeaTileLocal(px, py); const tx = Math.floor(px / 32), ty = Math.floor(py / 32); if (wells.some(([a, b]) => tx >= a && tx <= a + 1 && ty >= b && ty <= b + 1)) return true; return stream(px, py); };
    const nearFresh = (x, y) => stream(x, y) || [[32, 0], [-32, 0], [0, 32], [0, -32]].some(([a, b]) => freshPx(x + a, y + b));
    function ref(x, y, cap) {
      const sx = Math.floor(x / 32), sy = Math.floor(y / 32); const blk = (tx, ty) => H.isTerrainBlockedLocal(tx * 32 + 16, ty * 32 + 16);
      const D = new Map([[sx * 131072 + sy, 0]]); const open = [[0, sx, sy]]; let fresh = null; const dirs = new Set();
      while (open.length) { open.sort((a, b) => a[0] - b[0]); const [d, tx, ty] = open.shift(); if (d > D.get(tx * 131072 + ty)) continue; if (d > cap) break; if (fresh != null && d > fresh + 1.01) break;
        const c = tx * 32 + 16, e = ty * 32 + 16; const ws = []; if (stream(c, e)) ws.push([tx, ty]); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (freshPx(c + dx * 32, e + dy * 32)) ws.push([tx + dx, ty + dy]);
        for (const [wx, wy] of ws) { if (fresh == null) fresh = d; if (Math.abs(d - fresh) < 1e-9 && (wx !== sx || wy !== sy)) dirs.add(require(path.join(ROOT, 'public', 'dir-word.js')).dirWord(wx - sx, wy - sy)); }
        for (const [dx, dy, cst] of [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, Math.SQRT2], [1, -1, Math.SQRT2], [-1, 1, Math.SQRT2], [-1, -1, Math.SQRT2]]) {
          const nx = tx + dx, ny = ty + dy; if (blk(nx, ny) || (dx && dy && (blk(tx + dx, ty) || blk(tx, ty + dy)))) continue;
          const k = nx * 131072 + ny, nd = d + cst; if (nd < (D.has(k) ? D.get(k) : Infinity)) { D.set(k, nd); open.push([nd, nx, ny]); } } }
      return { fresh, dirs: [...dirs] };
    }
    const legsOf = (t) => { let m = /^마실 물은 먼저 (.+?)으로 (\d+)걸음, 거기서 (.+?)으로 (\d+)걸음쯤에 있습니다\.$/.exec(t); if (m) return [[m[1], +m[2]], [m[3], +m[4]]];
      m = /^마실 물은 먼저 (.+?)으로 (\d+)걸음, 거기서 (.+?)에 있습니다\(모두 (\d+)걸음쯤\)\.$/.exec(t); if (m) return [[m[1], +m[2]], [m[3], +m[4] - +m[2]]];
      m = /^마실 물은 (.+?)으로 (\d+)걸음쯤에 있습니다\.$/.exec(t); return m ? [[m[1], +m[2]]] : null; };
    const reader = (x, y, legs) => {   // 마디마다 키를 쥐고 n걸음(끝 마디 +3) · 걷는 동안 물 이웃이면 닿음
      let px = x, py = y; if (nearFresh(px, py)) return { ok: true, walked: 0 }; let walked = 0;
      for (let i = 0; i < legs.length; i++) { const ks = KS[legs[i][0]]; if (!ks) return { ok: false, why: 'word ' + legs[i][0] };
        let vx = 0, vy = 0; for (const k of ks) { vx += KV[k][0]; vy += KV[k][1]; } const L = Math.hypot(vx, vy); vx = vx / L * 4; vy = vy / L * 4;
        const n = Math.ceil((legs[i][1] + (i === legs.length - 1 ? 3 : 0)) * 8);
        for (let s = 0; s < n; s++) { const nx = px + vx, ny = py + vy; if (H.isTerrainBlockedLocal(nx, ny) || H.isBlockedByWall(nx, ny, px, py, 0)) return { ok: false, why: `leg${i + 1} ${Math.round(s / 8 * 10) / 10}걸음에 막힘` }; px = nx; py = ny; walked++; if (nearFresh(px, py)) return { ok: true, walked: Math.round(walked / 8) }; } }
      return { ok: false, why: '다 걸었는데 물 이웃 아님' };
    };
    out.rows = all.map((v) => { const sh = SV.shelterOf(v.id); H._t2182Wake(sh.x, sh.y); const L = H._t2161WaterLine(sh.x, sh.y); if (!L) return { name: v.name, line: null };
      const R = ref(sh.x, sh.y, 70); const lg = legsOf(L.text); const rd = lg ? reader(sh.x, sh.y, lg) : { ok: false, why: 'parse' };
      return { name: v.name, line: L.text, legs: lg ? lg.length : null, sum: lg ? lg.reduce((a, b) => a + b[1], 0) : null, refSteps: R.fresh == null ? null : Math.max(1, Math.round(R.fresh)), refDirs: R.dirs, read: rd }; });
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
console.log('\n=== 물 줄을 글대로 걸으면 물에 닿는다 (T2182) ===');
ok(Object.keys(KV).length === 4, '[전제] 클라 키 벡터 넷을 글자에서 읽음', JSON.stringify(KV));
const R = run('real'), M1 = run('b1'), M2 = run('b2');
ok(!R.err && !M1.err && !M2.err, '[전제] 아이 셋이 다 돌았다', [R.err, M1.err, M2.err].filter(Boolean).join(' | '));
const W = (o) => ((o && o.rows) || []).filter((r) => r.line);
ok(W(R).length >= 40, '[전제] 물 줄이 서는 마을 40곳 넘음', `${W(R).length}/${(R.rows || []).length}`);
const by = (o, n) => ((o && o.rows) || []).find((r) => r.name === n);
const one = (o) => { const a = by(o, '농촌22'); return !!(a && a.legs === 2 && a.read && a.read.ok); };
ok(one(R), '① ★쉼터 뒤 물(농촌22) — 두 마디 글 · 글대로 걸어 닿음', JSON.stringify(by(R, '농촌22')));
const all = (o) => W(o).length >= 40 && W(o).every((r) => r.read && r.read.ok);
ok(all(R), `② ★물 있는 마을 전부 — 글만 읽는 손님이 글대로 걸어 물 이웃에 닿음`, `${W(R).filter((r) => r.read && r.read.ok).length}/${W(R).length} · 못 닿음 ${JSON.stringify(W(R).filter((r) => !(r.read && r.read.ok)).map((r) => [r.name, r.line, r.read]).slice(0, 3))}`);
{ const a = by(R, '임업2'); ok(!!(a && a.legs === 1 && a.refSteps != null && new RegExp(`^마실 물은 (${a.refDirs.join('|')})으로 ${a.refSteps}걸음쯤에 있습니다\\.$`).test(a.line)), '③ 곧게 닿는 마을(임업2) — 종전 글 꼴 · 쪽 · 걸음(하네스 땅 길)', JSON.stringify(a)); }
{ const L = W(R).filter((r) => r.legs >= 2); ok(L.length >= 5 && L.every((r) => r.refSteps != null && r.sum >= r.refSteps - 1), '④ 마디 글 걸음 합 ≥ 땅만 센 길 걸음', `${L.length}곳 · ${JSON.stringify(L.slice(0, 3).map((r) => [r.name, r.sum, r.refSteps]))}`); }
console.log('\n미끼');
const SRC = fs.readFileSync(ZFILE, 'utf8');
const k1 = LB.count(SRC, BAITS.b1[0][0]), k2 = LB.count(SRC, BAITS.b2[0][0]);
ok(k1 === 1 && !M1.err && !all(M1), '미끼 ㉠ — 바꾼 자리 1곳(마디 길 찾기가 벽을 안 셈) → ② 빨강', `${k1} · 닿음 ${W(M1).filter((r) => r.read && r.read.ok).length}/${W(M1).length}`);
ok(k2 === 1 && !M2.err && !one(M2) && !all(M2), '미끼 ㉡ — 바꾼 자리 1곳(마디 안 폄 · 늘 종전 글) → ① ② 빨강', `${k2} · ${JSON.stringify(by(M2, '농촌22'))}`);
console.log(`\n${fail ? '✗' : '✓'} ${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
