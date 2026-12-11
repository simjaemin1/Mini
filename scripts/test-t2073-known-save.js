#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh · 표 없으면 안 돈다)
// @bait 1
// === scripts/test-t2073-known-save.js — T2073: 아는 것 장부(T1625 켬)를 저장하고 다시 뜰 때 Map 으로 되살린다 ===========================
//
// ★왜: 고침 전 켬(`T1625_KNOWN_WORLD=2`) 세계는 장부(`world._t1625`)가 어느 저장에도 안 실렸고, 길 위 캐러밴의 `_t1625K` · `_t1625B`(Map)가
//   T728 메타에 `{}` 로 샜다 — 다시 뜬 판에서 그 캐러밴이 닿으면 `_t1625Merge` 가 `T is not iterable` 로 던져 econ 날이 멎었다
//   (계측/T2073_2026-12-11/고침전.md · 1020 날 60 에서 끊고 이은 판 5.5분 770번 · 날 61 못 섬).
// ★고침: T1340 econ 덩이(`_t1340EconPack` · 같은 날 메타)에 `k1625`(스냅 풀 + 장부 · 캐러밴 칸 열쇠 목록)를 싣고 `_t1340EconIn` 이 되살린다 ·
//   T728 캐러밴 복사는 세 칸을 안 싣고 · 복원은 옛 저장본의 세 칸(`{}`)을 버린다.
// 판(서버 판 자 · t1308 · 가상 시계 · 시드 1020 · 동시 둘):
//   A 켬 12날 한 마디 · B 켬 12날 날 8 에서 끊음 · C 끔 6날 날 4 에서 끊음 · D = B 의 날 8 체크포인트를 옛 꼴(k1625 없음 · 캐러밴 세 칸 `{}`)로 고쳐 켬으로 이어 12날
//   ⓐ 저장 → 다시 뜸 = 장부 줄 · 내용 같음(B 앞 마디 끝 순간 ↔ 뒷 마디 부팅 직후 · 스냅 풀 해시 · 줄 차례)
//   ⓑ 길 위 캐러밴 Map 칸 되살아남(같은 캐러밴 · 같은 열쇠 · Map 꼴 · 스냅 물체 공유 그대로 — 물체 수 = 열쇠 수)
//   ⓒ 끔 저장에는 새 칸이 없다(메타에 `k1625` · `_t1625` 글자 0 · 끔 세계엔 장부 없음) — 종전 바이트(바이트 맞댐은 보고 T2073 §2 에 한 번)
//   ⓓ 옛 저장본(장부 칸 없음 · 캐러밴 `{}`)을 켬으로 띄워도 안 던진다(econ 틱 실패 0 · 끝까지) · 빈 장부에서 다시 배운다
//   ⓔ 켬 끊어 이은 판(B) = 안 끊은 판(A) — econ 날 지문(사람 · 곳간) 12/12
//   [미끼] D(B 저장본에서 `k1625` 를 빼고 캐러밴 세 칸을 `{}` 로 바꾼 사본)의 부팅 = 장부 없음 — ⓐ 의 같음이 저장된 장부에서 온다(되살림이 지어내지 않는다)
// 실행: node scripts/test-t2073-known-save.js   (판 넷 · 동시 둘 · 약 8 ~ 10분)
'use strict';
const path = require('path');
const fs = require('fs');
const { spawn, execFileSync } = require('child_process');
const { DatabaseSync } = require('node:sqlite');
const LT = require('./lib-tmp');
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const BASE = LT.dir('t2073');
const ENV = Object.assign({}, process.env, { T400_BUILD_ACT: '0', VILLAGE_CARAVAN_MAX: '0', T745_VCLOCK: '1' });
for (const k of Object.keys(ENV)) if (/^T1625_|^T1308_|^T1340_BAIT|^T2073_/.test(k)) delete ENV[k];
const D = (n) => path.join(BASE, n);
const opts = (n) => ['t650-print.js', 't1308-bodyprint.js', 't2073-probe.cjs'].map((f) => `-r ${path.join(__dirname, f)}`).join(' ');
const run = (args, extra) => new Promise((res) => {
  const c = spawn(process.execPath, [path.join(__dirname, 't1308-long-run.js'), ...args], { env: Object.assign({}, ENV, { NODE_OPTIONS: opts() }, extra || {}), stdio: ['ignore', 'pipe', 'pipe'] });
  let out = ''; c.stdout.on('data', (d) => { out += d; }); c.stderr.on('data', (d) => { out += d; });
  c.on('exit', (code) => res({ code, out }));
});
const ON = (n) => ({ T1625_KNOWN_WORLD: '2', T2073_PROBE_OUT: path.join(D(n), 'p') });
const J = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return null; } };
const P = (n, tag) => { const d = D(n); const f = fs.existsSync(d) ? fs.readdirSync(d).filter((x) => x.startsWith(`p.${tag}-`)) : []; return f.map((x) => J(path.join(d, x))).filter(Boolean); };
const cmp = (a, b) => { const j = path.join(BASE, `cmp-${path.basename(a)}-${path.basename(b)}.json`); execFileSync(process.execPath, [path.join(__dirname, 't1308-cmp.js'), a, b, '--json', j], { stdio: 'ignore' }); return J(j); };
const metaOf = (db) => { const x = new DatabaseSync(db, { readOnly: true }); try { const r = x.prepare("select data from world_meta where zone = 'hanbando'").get(); return r ? r.data : null; } finally { x.close(); } };
const fails = (n, seg) => { try { return (fs.readFileSync(path.join(D(n), `seg-${seg}.log`), 'utf8').match(/econ 틱 실패/g) || []).length; } catch (e) { return -1; } };

(async () => {
  console.log(`\n=== T2073 아는 것 장부 저장 · 되살림 (${BASE}) ===`);
  for (const n of ['A', 'B', 'C', 'D']) fs.mkdirSync(D(n), { recursive: true });
  const [A, B] = await Promise.all([run(['12', '1020', '--every', '12', '--tag', 'A', '--dir', D('A')], ON('A')), run(['12', '1020', '--cuts', '8', '--tag', 'B', '--dir', D('B')], ON('B'))]);
  ok(A.code === 0 && B.code === 0, '[상황] 켬 A(한 마디) · B(날 8 에서 끊음) 끝까지', `코드 ${A.code} · ${B.code}`);
  const X = P('B', 'exit').find((o) => o.day === 8), Y = P('B', 'boot').find((o) => o.day === 8);
  const metaB = fs.existsSync(path.join(D('B'), 'ck', 'w.db')) ? metaOf(path.join(D('B'), 'ck', 'w.db')) : null;
  ok(!!(X && X.on && X.L && X.L.today && X.L.today.length > 0 && X.car.length > 0), '[상황] 끊는 순간 장부가 섰고 길 위 캐러밴이 장부 칸을 쥐었다', X ? `장부 오늘 ${X.L && X.L.today && X.L.today.length} · 아는 줄 ${X.L && X.L.know && X.L.know.length} · 캐러밴 ${X.car.length} · 스냅 ${X.nPool}` : '관찰 없음');

  console.log('\nⓐ 저장 → 다시 뜸 = 장부 줄 · 내용 같음');
  const LS = (o) => o && JSON.stringify(o.L);
  ok(!!(X && Y && Y.on && LS(X) === LS(Y)), '장부(today · snap0 · know 줄 차례 · R · stat · arm · day0) 같음', Y ? `부팅 아는 줄 ${Y.L && Y.L.know && Y.L.know.length}` : '부팅 관찰 없음');
  ok(!!(X && Y && X.pool === Y.pool && X.nPool === Y.nPool), '스냅 풀 내용 해시 같음', X && Y ? `${X.nPool} ↔ ${Y.nPool}` : '');

  console.log('\nⓑ 길 위 캐러밴 Map 칸 되살아남');
  ok(!!(X && Y && JSON.stringify(X.car) === JSON.stringify(Y.car)), '캐러밴마다 `_t1625S` · `_t1625K` · `_t1625B` 열쇠 같음(같은 캐러밴 id · 차례)', X && Y ? `${X.car.length} ↔ ${Y.car.length}` : '');
  ok(!!(Y && Y.nCarMap === X.nCarMap && Y.nCarMap > 0 && !JSON.stringify(Y.car).includes('꼴:')), 'Map 꼴로 섰다(보통 물체 `{}` 0)', Y ? `Map ${Y.nCarMap}` : '');
  ok(!!(Y && Y.nObj === Y.nPool && X.nObj === X.nPool), '스냅 물체 공유 그대로(물체 수 = 열쇠 수 — 장부와 캐러밴이 한 물체를 쥔다)', Y ? `물체 ${Y.nObj} · 열쇠 ${Y.nPool}` : '');
  ok(!!(metaB && metaB.includes('"k1625"') && !/"_t1625[SKB]"/.test(metaB)), '[미끼 반대] B 체크포인트 메타 — 장부는 `k1625` 에 · 캐러밴 칸 복사(`{}` 로 새던 자리)는 없음', metaB ? `메타 ${(metaB.length / 1e6).toFixed(1)} MB` : '메타 없음');

  console.log('\nⓔ 켬 끊어 이은 판 = 안 끊은 판');
  const R = A.code === 0 && B.code === 0 ? cmp(D('A'), D('B')) : null;
  ok(!!(R && R.econ && R.econ.both === 12 && R.econ.same === 12), 'econ 날 지문(사람 · 곳간 · 값) 12/12 같음', R && R.econ ? `${R.econ.same}/${R.econ.both} · 첫 갈림 ${R.econ.first}` : '견줌 없음');
  ok(fails('B', 8) === 0, '이은 마디 econ 틱 실패 0', `${fails('B', 8)}`);

  console.log('\nⓒ 끔 저장 · ⓓ 옛 저장본을 켬으로');
  //   D = B 의 날 8 체크포인트를 고침 전 꼴로: T1340 덩이 `k1625` 를 빼고 · 그 캐러밴들에 `_t1625S`(물체) · `_t1625K` · `_t1625B` = `{}` 를 단다
  let made = false, nBait = 0;
  if (metaB) {
    fs.cpSync(path.join(D('B'), 'ck'), path.join(D('D'), 'ck'), { recursive: true });
    const M = JSON.parse(metaB), K = M.t1340 && M.t1340.k1625; let n = 0;
    if (K) { const pool = new Map(K.pool.map((s) => [s.name + '\u0001' + s.day, s])); const by = new Map((M.caravans || []).map((c) => [c.id, c]));
      for (const [id, S] of K.car) { const c = by.get(id); if (!c) continue; c._t1625S = S ? pool.get(S) : null; c._t1625K = {}; c._t1625B = {}; n++; }
      nBait = n + 1; delete M.t1340.k1625; }
    const x = new DatabaseSync(path.join(D('D'), 'ck', 'w.db')); x.prepare("update world_meta set data = ? where zone = 'hanbando'").run(JSON.stringify(M)); x.close();
    const PB = J(path.join(D('B'), 'progress.json'));
    Object.assign(PB, { tag: 'D', dir: D('D'), ck: 8, segs: PB.segs.filter((s) => s.from === 0), done: false, tries: 0 }); delete PB.ended;
    PB.env = Object.assign({}, PB.env, { T2073_PROBE_OUT: path.join(D('D'), 'p') });
    fs.writeFileSync(path.join(D('D'), 'progress.json'), JSON.stringify(PB, null, 1));
    for (const f of fs.readdirSync(D('B'))) if (/^seg-0\./.test(f)) fs.copyFileSync(path.join(D('B'), f), path.join(D('D'), f));
    made = n > 0;
    ok(made, '[상황] 옛 꼴 저장본 — 장부 칸 없음 · 길 위 캐러밴 세 칸 `{}`', `캐러밴 ${n}`);
  } else ok(false, '[상황] 옛 꼴 저장본 — B 체크포인트 없음');
  const [C, Dd] = await Promise.all([run(['6', '1020', '--cuts', '4', '--tag', 'C', '--dir', D('C')], { T1625_KNOWN_WORLD: '0', T2073_PROBE_OUT: path.join(D('C'), 'p') })   /* ★[T2095] 켬 기본 — 끔 팔은 '0' */, made ? run(['--resume', D('D')]) : Promise.resolve({ code: -1 })]);
  const metaC = fs.existsSync(path.join(D('C'), 'ck', 'w.db')) ? metaOf(path.join(D('C'), 'ck', 'w.db')) : null;
  const XC = P('C', 'exit').find((o) => o.day === 4);
  ok(C.code === 0 && !!metaC && !metaC.includes('k1625') && !metaC.includes('_t1625'), 'ⓒ 끔 체크포인트 메타에 새 칸 0(`k1625` · `_t1625` 글자 없음)', metaC ? `메타 ${(metaC.length / 1e6).toFixed(1)} MB · 코드 ${C.code}` : `코드 ${C.code}`);
  ok(!!(XC && !XC.on && XC.car.length === 0), 'ⓒ 끔 세계엔 장부 · 캐러밴 장부 칸이 안 선다', XC ? `장부 ${XC.on ? '있음' : '없음'} · 캐러밴 칸 ${XC.car.length}` : '관찰 없음');
  const YD = P('D', 'boot').find((o) => o.day === 8), ZD = P('D', 'exit').find((o) => o.day === 12);
  ok(Dd.code === 0 && fails('D', 8) === 0, 'ⓓ 옛 저장본을 켬으로 띄워 끝까지 — econ 틱 실패 0', `코드 ${Dd.code} · 실패 ${fails('D', 8)}`);
  ok(!!(YD && !YD.on && YD.car.length === 0), '[미끼] 장부 칸(`k1625`)을 뺀 옛 꼴 사본으로 뜨면 부팅 장부가 없다(= ⓐ 의 같음이 저장된 장부에서 온다 · 되살림이 지어내지 않는다) · 캐러밴 `{}` 칸은 버림', YD ? `바꾼 자리 ${nBait} · 장부 ${YD.on ? '있음' : '없음'} · 캐러밴 칸 ${YD.car.length}` : '부팅 관찰 없음');
  ok(!!(ZD && ZD.on && ZD.L && ZD.L.know && ZD.L.know.length > 0 && ZD.L.day0 >= 8), 'ⓓ 빈 장부에서 다시 배운다(다시 뜬 날에 새로 섬 · 날 12 장부 줄 있음)', ZD ? `day0 ${ZD.L && ZD.L.day0} · 아는 줄 ${ZD.L && ZD.L.know && ZD.L.know.length}` : '끝 관찰 없음');

  console.log(`\n=== T2073 결과: ${pass} 통과 · ${fail} 실패 ===`);
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
