#!/usr/bin/env node
// @regress
// @bait 2
'use strict';
// === scripts/test-t2103-voc-memo.js — T2103 `T2103_VOC_MEMO` — ★[T2417] 켬 기본 · `'0'` 만 끔(길 하루 동안 `villageOfCell` 을 영토 칸 표로 · 값 무변) ===
//   아이 프로세스(모듈이 적재 때 env 를 읽는다)가 server/villages.js 를 싣고 `__t740()` 상태에 가짜 마을 51곳(영토 칸 집합 · 서로 겹침)을 얹는다.
//   ① 켬: 길 하루 안 물음이 4,096번을 넘으면 표를 짓는다(적은 하루는 종전 훑기 — 짓기 몫이 더 큼) · 표 안(begin ~ end)의 답 = 표 밖 종전 훑기의 답(무작위 칸 2만 · 겹친 칸은 먼저 든 마을)
//   ② 켬: end 뒤엔 표를 버린다 — 영토에 칸을 더하면 표 밖에서도 다음 길 하루의 새 표에서도 바로 보임 · 표 안에서 영토가 바뀌면 `drift` 에 센다
//   ③ 끔(`=0`): begin 이 false · 표를 안 짓는다(builds 0) · 영토를 바꾸면 바로 보임(종전 그대로)
//   ④ 켬이 실제로 빠르다(자명 통과 금지): 칸 20만 물음 표 ↔ 훑기 ms
//   ⑤ 글자: zone.js `dayRoads` 는 켬이면 begin · try · finally end 로 감싸고, 끔이면 종전 `() => Roads.dayTick()` 그대로
//   미끼 둘(server/villages.js · 바꾼 자리 1곳씩):
//     last   겹친 칸을 나중 마을이 이김(표 짓기 `if (!m.has(key))` 뺌)   → ① 빨강
//     keep   end 가 표를 안 버림                                          → ② 빨강
if (require.main === module) require('./lib-port').noCentral();   // [T1288] villages.js 를 싣는다 — 존 central 주소가 남의 central(3010)에 닿지 않게(린트 ⑯d)
const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..');
const BAITS = {
  last: { from: 'if (!m.has(key)) m.set(key, vil);', to: 'm.set(key, vil);' },
  keep: { from: 'if (_t2103Map && _t2103Size0 !== _t2103Sizes()) _t2103Stat.drift++; _t2103Map = null; }', to: 'if (_t2103Map && _t2103Size0 !== _t2103Sizes()) _t2103Stat.drift++; }' },
};
if (process.argv[2] === '--child') {
  const bait = process.argv[3] && process.argv[3] !== '-' ? BAITS[process.argv[3]] : null;
  if (bait) { const M = require('module'), E = M._extensions['.js']; M._extensions['.js'] = function (m, f) { if (!f.endsWith('/server/villages.js')) return E(m, f); const s = fs.readFileSync(f, 'utf8'); if (s.split(bait.from).length !== 2) throw new Error('미끼 바꾼 자리 1곳 아님'); m._compile(s.replace(bait.from, bait.to), f); }; }
  const V = require(path.join(ROOT, 'server', 'villages.js'));
  const st = V.__t740();
  let rs = 2103; const rnd = () => { rs = (Math.imul(rs, 1103515245) + 12345) >>> 0; return rs / 4294967296; };
  const vils = []; for (let i = 0; i < 51; i++) { const S = new Set(), cx = (rnd() * 400) | 0, cy = (rnd() * 400) | 0; for (let j = 0; j < 1500; j++) S.add(((cx + (rnd() - 0.5) * 80) | 0) + ',' + ((cy + (rnd() - 0.5) * 80) | 0)); vils.push({ dbId: i, _terrSet: S }); }
  vils.push({ dbId: 99 });   // 영토 집합 없는 마을(종전 훑기도 건너뜀)
  st.villages = vils;
  const Q = []; for (let i = 0; i < 20000; i++) Q.push([(rnd() * 480 - 40) | 0, (rnd() * 480 - 40) | 0]);
  const ans = () => Q.map(([x, y]) => { const v = V.villageOfCell(x, y); return v ? v.dbId : -1; });
  const A = ans();
  let overlap = 0; for (const [x, y] of Q) { const k = x + ',' + y; let n = 0; for (const v of vils) if (v._terrSet && v._terrSet.has(k)) n++; if (n > 1) overlap++; }
  const began = V.vocMemoBegin(); const B = ans();
  // 표 안에서 영토가 바뀜(표는 이미 지어짐) — 켬이면 drift 1
  const free = Q.find(([x, y], i) => A[i] === -1); const fk = free[0] + ',' + free[1];
  vils[7]._terrSet.add(fk);
  const inWin = V.villageOfCell(free[0], free[1]); V.vocMemoEnd();   // (표는 앞 2만 물음 중 4,096번째에 이미 지어짐)
  const after = V.villageOfCell(free[0], free[1]); V.vocMemoBegin(); const after2 = V.villageOfCell(free[0], free[1]); V.vocMemoEnd(); vils[7]._terrSet.delete(fk);
  const R = 200000; let t0 = Date.now(); for (let i = 0; i < R; i++) { const q = Q[i % Q.length]; V.villageOfCell(q[0], q[1]); } const scanMs = Date.now() - t0;
  V.vocMemoBegin(); t0 = Date.now(); for (let i = 0; i < R; i++) { const q = Q[i % Q.length]; V.villageOfCell(q[0], q[1]); } const memoMs = Date.now() - t0; V.vocMemoEnd();
  const b0 = V.t2103Stat().builds; V.vocMemoBegin(); for (let i = 0; i < 100; i++) V.villageOfCell(Q[i][0], Q[i][1]); V.vocMemoEnd(); const few = { builds: V.t2103Stat().builds - b0 };
  const hits = A.filter((x) => x >= 0).length;
  console.log('JSON' + JSON.stringify({ few, on: V.T2103_VOC_MEMO, began, same: A.every((x, i) => x === B[i]), diff: A.filter((x, i) => x !== B[i]).length, hits, overlap, inWin: inWin ? inWin.dbId : -1, after: after ? after.dbId : -1, after2: after2 ? after2.dbId : -1, stat: V.t2103Stat(), scanMs, memoMs }));
  process.exit(0);
}
let pass = 0, fail = 0;
const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m); };
const child = (env, bait) => { const e = Object.assign({}, process.env); delete e.T2103_VOC_MEMO; Object.assign(e, env); const r = spawnSync(process.execPath, [__filename, '--child', bait || '-'], { cwd: ROOT, env: e, encoding: 'utf8', timeout: 240000 }); const l = (r.stdout || '').split('\n').find((x) => x.startsWith('JSON')); if (!l) { console.log((r.stderr || '').slice(-1500)); return null; } return JSON.parse(l.slice(4)); };
const BAIT = (process.argv.find((a) => a.startsWith('--bait=')) || '').slice(7) || null;
console.log('① ② ④ 켬(미설정 = 켬 기본)' + (BAIT ? ' · 미끼 ' + BAIT : ''));
const on = child({}, BAIT);
ok(!!on && on.on === true && on.began === true, `켬 읽힘 · begin true`);
ok(!!on && on.stat.builds >= 1 && on.stat.gets >= 20000 - 4096, `물음 4,096번 뒤 표를 지어 그 표로 답함(짓기 ${on && on.stat.builds} · 표 물음 ${on && on.stat.gets})`);
ok(!!on && on.few.builds === 0, `물음이 적은 길 하루(100번)는 표를 안 지음(짓기 ${on && on.few.builds} — 종전 훑기)`);
ok(!!on && on.hits > 5000 && on.overlap > 100, `상황: 영토 칸에 든 물음 ${on && on.hits} · 둘 넘는 마을이 겹친 칸 ${on && on.overlap}(겹침이 있어야 차례를 잰다)`);
ok(!!on && on.same, `① 표 안 답 = 종전 훑기 답(칸 2만 · 다른 칸 ${on && on.diff})`);
ok(!!on && on.after === 7 && on.after2 === 7, `② end 뒤 더한 영토 칸이 바로 보임 — 표 밖 ${on && on.after} · 다음 길 하루 표 ${on && on.after2}(둘 다 7 이어야 · 표를 새로 지음)`);
ok(!!on && on.stat.drift === 1 && on.inWin === -1, `② 표 안에서 바뀐 영토는 drift 에 셈(drift ${on && on.stat.drift} · 표 안 답 ${on && on.inWin})`);
ok(!!on && on.memoMs * 5 < on.scanMs, `④ 칸 20만 물음 표 ${on && on.memoMs} ms ↔ 훑기 ${on && on.scanMs} ms(다섯 배 넘게 빠름)`);
if (!BAIT) {
  console.log('③ 끔(T2103_VOC_MEMO=0)');
  const off = child({ T2103_VOC_MEMO: '0' }, null);
  ok(!!off && off.on === false && off.began === false && off.stat.builds === 0 && off.stat.gets === 0, `끔: begin false · 표 짓기 0 · 표 물음 0`);
  ok(!!off && off.same && off.inWin === 7 && off.after === 7 && off.after2 === 7, `끔: 영토를 바꾸면 바로 보임(종전 훑기 · 안 ${off && off.inWin} · 뒤 ${off && off.after})`);
  console.log('⑤ 글자');
  const Z = fs.readFileSync(path.join(ROOT, 'server', 'zone.js'), 'utf8');
  ok(Z.includes('dayRoads: T990_ECON_DAY ? (SimVillages.T2103_VOC_MEMO ? () => { SimVillages.vocMemoBegin(); try { return Roads.dayTick(); } finally { SimVillages.vocMemoEnd(); } } : () => Roads.dayTick()) : null,'), 'zone.js dayRoads — 켬 = begin · try · finally end · 끔 = 종전 `() => Roads.dayTick()`');
  const VS = fs.readFileSync(path.join(ROOT, 'server', 'villages.js'), 'utf8');
  ok(VS.includes("const T2103_VOC_MEMO = process.env.T2103_VOC_MEMO !== '0';") && VS.includes('  if (_t2103Depth && (_t2103Map || ++_t2103N > 4096)) return _t2103Get(k);'), "villages.js 손잡이 '0' 만 끔(켬 기본) · 끔이면 종전 훑기 줄로 감");
}
console.log(`\n${pass} / ${fail}`);
if (!BAIT && !process.argv.includes('--no-bait')) {
  const red = (b) => spawnSync(process.execPath, [__filename, '--bait=' + b, '--no-bait'], { encoding: 'utf8', timeout: 300000, env: process.env }).status !== 0;
  const r1 = red('last');
  ok(r1, `미끼 last — 바꾼 자리 1곳(server/villages.js · 겹친 칸을 나중 마을이 이김): ${r1 ? '① 빨강' : '초록(✗ 미끼를 못 잡음)'}`);
  const r2 = red('keep');
  ok(r2, `미끼 keep — 바꾼 자리 1곳(server/villages.js · end 가 표를 안 버림): ${r2 ? '② 빨강' : '초록(✗ 미끼를 못 잡음)'}`);
  console.log(`\n${pass} / ${fail}`);
}
process.exit(fail ? 1 : 0);
