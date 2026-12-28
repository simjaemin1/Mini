#!/usr/bin/env node
// T2425 — 「곧은 쪽만 말하는 안내」 앞에서 선 분.  node straight.js [-v] <철>=<판 폴더> …
//   자료 = guest92 가 2.5초마다 적은 자리 · 칸 목표 · 칸 글(R.pos). 땅 · 벽 = 그 판이 끝난 세계(after.db)를 존 코드로 열어 제품 술어 그대로 물음(읽기만 · 사본).
//   곧은 안내 = 칸에 목표가 있고 글이 서버 길 답("걸어서 닿는" · "길을 따라" · "돌아가는 길은")이 아닌 줄.
//   막힘 = 선 자리에서 목표까지 곧은 줄(8 px 마다)에 땅 · 물 · 벽이 있음(목표 곁 1.5칸은 뺌 — 물가 · 바위 자체).
//   선 분 = 막힘 + 목표까지 3칸 넘게 남음 + 앞뒤 15초(같은 목표 동안) 사이 목표에 5걸음도 못 가까워짐. 빈틈은 한 줄 20초까지만 셈.
'use strict';
const path = require('path'), fs = require('fs'), os = require('os'), cp = require('child_process'), ROOT = path.join(__dirname, '..', '..');
const argv = process.argv.slice(2), V = argv.includes('-v'), M = (s) => (s / 60).toFixed(1);
if (argv[0] !== '--one') {   // 철마다 제 프로세스(존 모듈은 한 세계만)
  const A = argv.filter((a) => a !== '-v'), rows = [], eps = [];
  for (const a of A) { const [s, d] = a.split('='), r = cp.spawnSync(process.execPath, [__filename, '--one', s, d], { maxBuffer: 1 << 28, encoding: 'utf8' }); const j = r.stdout.split('\n').find((x) => x.startsWith('@@')); if (!j) { console.log('실패', a, (r.stderr || '').slice(-600), r.stdout.slice(-600)); continue; } const o = JSON.parse(j.slice(2)); rows.push(...o.rows); eps.push(...o.eps); }
  const row = (a) => console.log('| ' + a.join(' | ') + ' |'), head = (a) => { row(a); row(a.map(() => '---')); }, C = {};
  for (const q of rows) { const c = C[q.c] = C[q.c] || { say: 0, blk: 0, st: 0, g: new Set(), by: {} }; c.say += q.say; c.blk += q.blk; c.st += q.st; if (q.st >= 30) c.g.add(q.s + ' ' + q.v); if (q.st >= 30) c.by[q.s + ' ' + q.v] = q.st; }
  console.log('## 갈래마다\n'); head(['목표 갈래', '곧은 쪽을 말한 분', '그 줄이 막힌 분', '막힌 줄 앞에서 선 분', '30초 넘게 선 판 ÷ ' + A.length * 3, '판마다 선 분']);
  const t = [0, 0, 0]; for (const [k, c] of Object.entries(C).sort((a, b) => b[1].st - a[1].st)) { t[0] += c.say; t[1] += c.blk; t[2] += c.st; row([k, M(c.say), M(c.blk), M(c.st), c.g.size, Object.entries(c.by).sort((a, b) => b[1] - a[1]).map(([x, y]) => x + ' ' + M(y)).join(' · ') || '—']); }
  row(['**합**', ...t.map(M), '', '']);
  console.log('\n## 자리마다(1분 넘게 선 것)\n'); head(['철 · 마을', '분(판 시각)', '목표 갈래', '선 자리 → 목표(칸)', '선 분', '곧은 걸음', '막히는 칸까지', '걸어서 가는 걸음', '칸 글']);
  for (const e of eps.filter((e) => e.st >= (V ? 20 : 60)).sort((a, b) => b.st - a.st)) row([e.s + ' ' + e.v, M(e.t0) + ' ~ ' + M(e.t1), e.c, `(${e.at}) → (${e.to})`, M(e.st), e.D, e.hit, e.walk == null ? '600걸음 안에 없음' : e.walk, e.g.slice(0, 90)]);
  process.exit(0);
}
const [, SN, DIR] = argv, CF = require(path.join(ROOT, 'server', 'zone-config')), TMP = path.join(os.tmpdir(), `t2425s-${process.pid}.db`); fs.copyFileSync(path.join(DIR, 'after.db'), TMP);
const run = JSON.parse(fs.readFileSync(path.join(DIR, 'run.json')));
if (run.epoch) CF.WORLD.worldEpoch = run.epoch;
Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(39000 + process.pid % 900), DB_PATH: TMP, ENABLE_VILLAGES: '1', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0', VILLAGE_DAY_MS: '1440000', T1517_WAR_SNAP: '0' });
const log = console.log; console.log = console.warn = console.error = () => {};
const H = require(path.join(ROOT, 'server/zone.js')).__testBind();
const cat = (g) => { const i = g.split(' | ')[0], t = g.split(' | ')[1] || '';
  const n = (t.match(/(?:^|[.] )([^.]{1,24}?)(?:[은는이가]) (?:바로 앞|[^.]{0,14}으로 \d+걸음입니다)/) || [])[1] || '';
  if (/빈터/.test(n) || /사유지 터 잡기/.test(i)) return '빈터'; if (/들어가기/.test(i)) return '마을로 들어가기(처음)'; if (/마을$/.test(n)) return / 내기$|보태기$/.test(i) ? '마을로 돌아오기(내기 · 보태기)' : '마을로 돌아오기(그 밖)';
  if (/쉼터/.test(n + i)) return '쉼터'; if (/움집|집터|내 터/.test(n + i)) return '내 터 · 움집'; if (/받으러|불 |모닥불|화덕/.test(n + i)) return '불'; if (/마실|개울|우물/.test(n) || /^물 /.test(i)) return '마실 물'; if (/물가$/.test(n) && !/갈대/.test(n)) return '낚을 물가'; if (/광맥/.test(n + i)) return '광맥';
  if (/나무|바위|덤불|갈대|자갈|버섯|나물|벌통|돌$/.test(n)) return '둘레 자연물(' + (n.match(/나무|바위|덤불|갈대|자갈|버섯|나물|벌통|돌/) || [''])[0] + ')'; if (/돌아가/.test(i)) return '돌아가 줍기'; return '그 밖(' + i.replace(/\d+/g, '#') + ')'; };
setTimeout(() => { const rows = [], eps = []; try {
  const memo = new Map(), bt = (x, y) => { const a = Math.floor(x / 32), b = Math.floor(y / 32), k = a * 1e5 + b; let v = memo.get(k); if (v === undefined) memo.set(k, v = !!H.isTerrainBlockedLocal(a * 32 + 16, b * 32 + 16)); return v; };
  const line = (x, y, tx, ty) => { const D = Math.hypot(tx - x, ty - y); for (let t = 0.25; t < D - 1.5; t += 0.25) { const X = (x + (tx - x) * t / D) * 32, Y = (y + (ty - y) * t / D) * 32, u = t - 0.25; if (bt(X, Y) || H.isBlockedByWall(X, Y, (x + (tx - x) * u / D) * 32, (y + (ty - y) * u / D) * 32, 0)) return t; } return null; };
  for (const r of run.guests) { const P = r.pos || [], by = {}; let g = '', ep = null; const G = P.map((p) => (g = p[5] === '' ? '' : (p[5] || g)));
    const end = (P[P.length - 1] || [0])[0], near = (i, s) => { let j = i; const T = P[i]; while (j + s >= 0 && j + s < P.length && Math.abs(P[j + s][0] - T[0]) <= 15 && P[j + s][3] === T[3] && P[j + s][4] === T[4]) j += s; return j; };
    for (let i = 0; i < P.length; i++) { const [t, x, y, tx, ty] = P[i], dt = Math.min(20, (i + 1 < P.length ? P[i + 1][0] : end) - t); if (tx == null || !G[i] || /걸어서 닿는|길을 따라|돌아가는 길은/.test(G[i])) continue;
      const c = cat(G[i]), q = by[c] = by[c] || { s: SN, v: r.vname, c, say: 0, blk: 0, st: 0 }, D = Math.hypot(tx - x, ty - y); q.say += dt; if (D <= 3) continue;
      const h = line(x, y, tx, ty); if (h == null) continue; q.blk += dt;
      const a = P[near(i, -1)], b = P[near(i, 1)]; if (b[0] - a[0] < 8) continue; const gain = Math.hypot(tx - a[1], ty - a[2]) - Math.hypot(tx - b[1], ty - b[2]); if (gain >= 5 * (b[0] - a[0]) / 30) continue;
      q.st += dt; if (ep && ep.c === c && Math.hypot(ep.tx - tx, ep.ty - ty) < 6 && t - ep.t1 < 240) { ep.st += dt; ep.t1 = t + dt; } else { ep = { s: SN, v: r.vname, c, t0: t, t1: t + dt, st: dt, x, y, tx, ty, D: Math.round(D), hit: Math.round(h), at: [x, y].join(', '), to: [tx, ty].join(', '), g: G[i].replace(/\|/g, '·') }; eps.push(ep); } }
    rows.push(...Object.values(by)); }
  for (const e of eps) if (e.st >= 20) { const S = H._t2262Open(e.x * 32, e.y * 32, true, 600, (a, b) => (Math.hypot(a + 0.5 - e.tx, b + 0.5 - e.ty) <= 2.5 ? [a, b] : null)); H._t2262Run(S, Infinity); e.walk = S.res ? Math.round(S.res.d) : null; }
  log('@@' + JSON.stringify({ rows, eps }));
} catch (e) { log(e.stack); } for (const x of ['', '-wal', '-shm']) fs.rmSync(TMP + x, { force: true }); process.exit(0); }, 2500);
