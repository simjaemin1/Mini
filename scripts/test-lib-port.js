#!/usr/bin/env node
// @regress   ← 서버 0 · 자식 node 몇 개 · 수 초
// @harness-only
// @bait 2
// === scripts/test-lib-port.js — 하네스 포트 할당기 `lib-port` [T1281] ==========
//   ① 열여섯이 **동시에** 잡아도 범위가 안 겹친다 · 띠 안 · 나가면 장부가 빈다
//   ② 같은 key = 같은 포트 · 다른 key = 다른 포트(옛 식 "프로세스마다 상수" 그대로)
//   ③ 장부에 남이 쥔 범위는 피한다 · OS 에 이미 묶인 포트도 피한다
//   ④ 주인이 죽은 범위 · 주인이 죽은 잠금은 치우고 간다(죽은 판이 띠를 영영 막지 않는다)
//   ⑦ 죽은 주인의 잠금을 치우는 사이 남이 새로 잡아도 둘이 함께 들어가지 않는다 [T2363]
//   ★[T2361] ① · ⑥ 은 모두가 받을 때까지 아무도 안 놓는다 — 놓은 뒤 다시 쓴 자리는 겹침이 아니다
//   장부는 판마다 새 디렉터리(`LIB_PORT_DIR`) — 공용 장부(`/tmp/mini-lib-port`)를 건드리지 않는다.
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const net = require('net');
const { spawn, spawnSync } = require('child_process');

let pass = 0, fail = 0;
const ok = (c, m, extra) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (extra ? `  ${extra}` : '')); };
const LIB = path.join(__dirname, 'lib-port.js');
const L = require(LIB);
const DIRS = [];
const fresh = () => { const d = fs.mkdtempSync(path.join(os.tmpdir(), 'lib-port-t-')); DIRS.push(d); return d; };
process.on('exit', () => { for (const d of DIRS) try { fs.rmSync(d, { recursive: true, force: true }); } catch (e) { /* 이미 없음 */ } });
// 자식 하나: env 로 장부를 받아 `js` 를 돌리고 JSON 한 줄을 찍는다
const kid = (dir, js, hold) => new Promise((res) => {
  const c = spawn(process.execPath, ['-e', `const L=require(${JSON.stringify(LIB)});const out=(${js})(L);console.log(JSON.stringify(out));setTimeout(()=>{}, ${hold || 0});`],
    { env: Object.assign({}, process.env, { LIB_PORT_DIR: dir }), stdio: ['ignore', 'pipe', 'pipe'] });
  let o = '', e = ''; c.stdout.on('data', (d) => { o += d; }); c.stderr.on('data', (d) => { e += d; });
  c.on('exit', (code) => { let v = null; try { v = JSON.parse(o.trim().split('\n').pop()); } catch (x) { /* 아래가 빨강 */ } res({ code, v, e }); });
});
// ★[T2361] 자식 여럿이 **같은 때** 쥔다 — 먼저 받은 자식은 마지막 자식이 받을 때까지 안 놓는다(부모가 stdin 을 닫아 한꺼번에 놓게 한다).
//   옛 꼴은 자식마다 400ms 만 쥐었다: 느린 러너에서 앞 자식이 나간 **뒤** 뒤 자식이 그 자리를 다시 쓴 것(맞는 일)도 겹침으로 셌다(CI "겹침 1").
//   gap = i 번째 자식을 i × gap ms 늦게 띄운다(느린 러너 흉내 · `T2361_GAP_MS`) · hold 를 주면 옛 꼴(그만큼만 쥐고 나간다 — 흉내 `T2361_OLD=1`).
const GAP = +(process.env.T2361_GAP_MS || 0), OLD = process.env.T2361_OLD === '1';
const together = async (dir, jss, { gap = GAP, hold = null, lib = LIB } = {}) => {
  const kids = jss.map((js, i) => new Promise((res) => setTimeout(() => {
    const tail = hold === null ? "process.stdin.on('end',()=>process.exit(0)).resume();" : `setTimeout(()=>process.exit(0),${hold});`;
    const c = spawn(process.execPath, ['-e', `const L=require(${JSON.stringify(lib)});const out=(${js})(L);console.log(JSON.stringify(out));${tail}`],
      { env: Object.assign({}, process.env, { LIB_PORT_DIR: dir }), stdio: ['pipe', 'pipe', 'pipe'] });
    c.stdin.on('error', () => { /* 먼저 죽은 자식 — 아래 code 가 빨강 */ });
    const k = { c, v: null, e: '', code: null };
    c.stderr.on('data', (d) => { k.e += d; });
    k.gone = new Promise((r) => c.on('close', (code) => { k.code = code; r(); }));
    let o = '';
    const got = new Promise((r) => c.stdout.on('data', (d) => { o += d; if (k.v === null && o.includes('\n')) { try { k.v = JSON.parse(o.split('\n')[0]); } catch (x) { /* 아래가 빨강 */ } r(); } }));
    Promise.race([got, k.gone]).then(() => res(k));   // 받았거나 · 못 받고 죽었거나
  }, i * gap)));
  const K = await Promise.all(kids);
  const atOnce = K.filter((k) => k.code === null).length;   // 모두 받은 이 순간 아직 쥐고 있는 자식 수
  for (const k of K) k.c.stdin.end();
  await Promise.all(K.map((k) => k.gone));
  return { K, atOnce };
};
const clashes = (spans) => { let n = 0; for (let i = 0; i < spans.length; i++) for (let j = i + 1; j < spans.length; j++) { const [a, w] = spans[i], [b, m] = spans[j]; if (a < b + m && b < a + w) n++; } return n; };
const files = (dir) => fs.readdirSync(dir).filter((f) => f.startsWith('r-'));
const deadPid = () => { const r = spawnSync(process.execPath, ['-e', 'console.log(process.pid)'], { encoding: 'utf8' }); return +r.stdout.trim(); };

(async () => {
  console.log('\n① 동시 열여섯 — 겹침 0 · 띠 안 · 나가면 장부가 빈다');
  {
    const dir = fresh();
    const JS = Array.from({ length: 16 }, (_, i) => `(L) => ({ a: L.ports(${3 + (i % 5)}, 'blk'), n: ${3 + (i % 5)}, p: L.port('one') })`);
    const spansOf = (K) => K.filter((k) => k.v).flatMap((k) => [[k.v.a, k.v.n], [k.v.p, 1]]);
    const { K: R, atOnce } = await together(dir, JS, OLD ? { hold: 400 } : {});
    const spans = spansOf(R), clash = clashes(spans);
    const inBand = spans.every(([a, n]) => a >= L.LO && a + n - 1 <= L.HI);
    ok(R.every((r) => r.code === 0 && r.v), '①ⓐ 자식 열여섯이 다 포트를 받았다', R.filter((r) => r.code !== 0).map((r) => r.e.slice(0, 120)).join(' ; ') || `범위 ${spans.length}`);
    ok(clash === 0, '★★①ⓑ 동시에 잡은 범위 서른둘이 **하나도 안 겹친다**', `겹침 ${clash} · 같은 때 쥔 자식 ${atOnce}`);
    ok(OLD || atOnce === 16, '①ⓑ′ 겹침을 센 자식 열여섯이 정말 **같은 때** 쥐고 있었다(놓은 뒤 다시 쓴 것은 안 센다)', `${atOnce}`);
    ok(inBand, '①ⓒ 전부 띠 안(' + L.LO + ' ~ ' + L.HI + ')');
    ok(files(dir).length === 0 && !fs.existsSync(path.join(dir, '.mutex')), '①ⓓ 다 나간 뒤 장부 0 · 잠금 0(나갈 때 지운다)', `남은 ${files(dir).length}`);
    // ★자명 통과 금지 — 같은 자(겹침 셈)가 일부러 겹친 쌍은 잡는다
ok(clashes([[30000, 5], [30004, 1]]) === 1 && clashes([[30000, 5], [30005, 1]]) === 0, '①ⓔ 자명 통과 금지 — 겹침 셈은 겹친 미끼 쌍을 잡는다(맞닿은 쌍은 안 잡는다)');
    // ★[T2361] 좁은 띠 — 위 300 자리만 남기면 모두 **같은 첫 빈자리**로 몰린다(운 0): 같은 때 쥐면 0 · 차례로 놓으면 다시 쓴다 · 남의 장부를 못 보는 lib 는 겹친다
    const narrow = () => { const d = fresh(); fs.writeFileSync(path.join(d, `r-${L.LO}-${L.HI - 299 - L.LO}-${process.pid}-0`), ''); return d; };
    const src = fs.readFileSync(LIB, 'utf8'), from = 'const held = ledger();\n    const span', badLib = path.join(fresh(), 'lib-port-bait.js');
    fs.writeFileSync(badLib, src.replace(from, 'const held = ledger().filter((r) => r.n > 1000 || r.pid === process.pid);\n    const span'));
    const [good, blind] = await Promise.all([together(narrow(), JS), together(narrow(), JS.slice(0, 6), { lib: badLib })]);
    const dirR = narrow(), turn = []; for (const js of JS.slice(0, 4)) turn.push(await kid(dirR, js));   // 앞 자식이 나간 뒤에 다음 자식(시계 안 봄)
    const cl = (x) => clashes(spansOf(x.K));
    ok(good.atOnce === 16 && spansOf(good.K).length === 32 && cl(good) === 0, '★①ⓕ 좁은 띠에 몰려도 같은 때 쥔 서른둘이 하나도 안 겹친다', `겹침 ${cl(good)}`);
    ok(spansOf(turn).length === 8 && clashes(spansOf(turn)) > 0, '①ⓖ 놓은 자리는 다시 쓴다(옛 하네스가 겹침으로 세던 것 — 맞는 일)', `다시 씀 ${clashes(spansOf(turn))}쌍`);
    ok(src.split(from).length === 2 && blind.atOnce === 6 && spansOf(blind.K).length === 12 && cl(blind) > 0, '★①ⓗ 미끼 — 남의 장부를 못 보는 lib 사본(바꾼 자리 1곳)은 ①ⓕ 자에 겹침으로 잡힌다', `겹침 ${cl(blind)}`);
  }
  console.log('\n② 같은 key = 같은 포트(옛 식은 프로세스마다 상수였다)');
  {
    const dir = fresh();
    const r = await kid(dir, "(L) => ({ a: L.port(37200), b: L.port(37200), c: L.port(37300), d: L.ports(3, 37200), e: L.ports(3, 37200) })");
    ok(r.v && r.v.a === r.v.b && r.v.d === r.v.e, '②ⓐ 같은 (자리 수, key) 를 다시 부르면 같은 값', JSON.stringify(r.v));
    ok(r.v && r.v.a !== r.v.c && (r.v.d + 2 < r.v.a || r.v.d > r.v.a) && (r.v.d + 2 < r.v.c || r.v.d > r.v.c), '②ⓑ 다른 key · 다른 자리 수는 다른 범위(서로 안 겹친다)');
  }
  console.log('\n③ 남이 쥔 범위 · OS 에 묶인 포트는 피한다');
  {
    const dir = fresh();
    // 띠를 위 열 자리만 남기고 장부로 막는다(주인 = 이 프로세스 — 살아 있다)
    const top = L.HI - 9;
    fs.writeFileSync(path.join(dir, `r-${L.LO}-${top - L.LO}-${process.pid}-0`), '');
    const r1 = await kid(dir, '(L) => L.ports(3, 1)');
    ok(r1.v >= top && r1.v + 2 <= L.HI, '③ⓐ 장부에 쥔 범위를 피해 남은 열 자리 안에서 잡는다', `${r1.v}`);
    // 남은 자리 첫 넷을 OS 에 묶어 둔다 → 그 뒤에서 잡아야 한다
    const srv = [];
    for (let p = top; p < top + 4; p++) srv.push(await new Promise((res) => { const s = net.createServer(); s.once('error', () => res(null)); s.listen(p, () => res(s)); }));
    const r2 = await kid(dir, '(L) => L.ports(3, 2)');
    ok(srv.every(Boolean) && r2.v >= top + 4 && r2.v + 2 <= L.HI, '★③ⓑ OS 에 이미 묶인 포트(장부 밖 서버)는 건너뛴다', `묶음 ${top}~${top + 3} · 잡음 ${r2.v}`);
    ok(JSON.stringify(L._busy([top, top + 5])) === JSON.stringify([top]), '③ⓒ 묶어 보기 자는 묶인 포트만 돌려준다(자명 통과 금지)');
    for (const s of srv) if (s) s.close();
    const r3 = await kid(dir, '(L) => L.ports(20, 3)');
    ok(r3.code !== 0 && /이어진 20 자리/.test(r3.e), '③ⓓ 자리가 모자라면 **크게 실패한다**(조용히 겹치지 않는다)', r3.code === 0 ? `받음 ${r3.v}` : r3.e.trim().split('\n').find((x) => /lib-port/.test(x)) || '');
  }
  console.log('\n④ 죽은 판의 범위 · 잠금은 치운다');
  {
    const dir = fresh(), dead = deadPid();
    fs.writeFileSync(path.join(dir, `r-${L.LO}-${L.HI - L.LO + 1}-${dead}-0`), '');   // 띠 전체를 죽은 pid 가 쥐었다
    fs.mkdirSync(path.join(dir, '.mutex')); fs.writeFileSync(path.join(dir, '.mutex', 'pid'), String(dead));   // 잠금도 죽은 pid
    const t0 = Date.now(); const r = await kid(dir, '(L) => L.port(1)');
    ok(r.code === 0 && r.v >= L.LO, '★④ⓐ 죽은 주인의 잠금 · 띠 전체 범위를 치우고 잡는다', `${r.v} · ${Date.now() - t0}ms`);
    ok(!files(dir).some((f) => f.includes(`-${dead}-`)), '④ⓑ 죽은 주인의 범위 파일이 장부에서 사라졌다');
  }
  console.log('\n⑤ 고정 포트 쥐기 `hold` [T1288] — 제품이 박은 포트는 혼자 쥐고 줄 선다');
  {
    const dir = fresh();
    // 띠 밖 고정 수 하나를 고른다(이 판에서만 쓰는 빈 포트 — 실제 3010 은 남의 판이 쓸 수 있어 건드리지 않는다)
    const P = await new Promise((res) => { const s = net.createServer(); s.listen(0, () => { const p = s.address().port; s.close(() => res(p)); }); });
    const holder = spawn(process.execPath, ['-e', `const L=require(${JSON.stringify(LIB)});L.hold(${P});console.log('held',process.env.LIB_PORT_HELD);` +
      `const {spawnSync}=require('child_process');const r=spawnSync(process.execPath,['-e',"const L=require(${JSON.stringify(LIB).replace(/"/g, '\\"')});const t=Date.now();L.hold(${P});console.log('kid',Date.now()-t)"],{encoding:'utf8'});console.log(r.stdout.trim());setTimeout(()=>{},2500);`],
      { env: Object.assign({}, process.env, { LIB_PORT_DIR: dir }), stdio: ['ignore', 'pipe', 'pipe'] });
    let ho = ''; holder.stdout.on('data', (d) => { ho += d; });
    for (let i = 0; i < 100 && !/kid \d+/.test(ho); i++) await new Promise((r) => setTimeout(r, 50));
    const kidMs = +((/kid (\d+)/.exec(ho) || [])[1]);
    ok(/held .*\b/.test(ho) && kidMs < 1000, '⑤ⓐ 쥔 판의 자식(env 물려받음)은 **기다리지 않는다**(자기 부모를 기다리는 교착 0)', `자식 ${kidMs}ms · ${ho.trim().split('\n')[0]}`);
    const t0 = Date.now();
    const r1 = await kid(dir, `(L) => { process.env.LIB_PORT_HOLD_MS = '600'; try { L.hold(${P}); return 'got'; } catch (e) { return String(e.message).slice(0, 80); } }`);
    ok(r1.v && /기다려도 못 쥐었다/.test(r1.v) && /장부 pid/.test(r1.v), '★⑤ⓑ 남(env 안 물려받은 판)이 쥔 고정 포트는 **기다리다 크게 실패**한다(조용히 남의 central 에 붙지 않는다)', `${r1.v} · ${Date.now() - t0}ms`);
    const r2 = await kid(dir, `(L) => { const t = Date.now(); L.hold(${P}); return Date.now() - t; }`);
    ok(r2.code === 0 && r2.v >= 200, '★⑤ⓒ 쥔 판이 나가면 기다리던 판이 쥔다(줄 서기)', `기다림 ${r2.v}ms`);
    try { holder.kill('SIGKILL'); } catch (e) { /* 이미 끝 */ }
    // 장부 밖 서버가 묶은 고정 포트 — 닫힐 때까지 기다렸다 쥔다
    const srv = await new Promise((res) => { const s = net.createServer(); s.listen(P, () => res(s)); });
    setTimeout(() => srv.close(), 1200);
    const r3 = await kid(dir, `(L) => { const t = Date.now(); L.hold(${P}); return Date.now() - t; }`);
    ok(r3.code === 0 && r3.v >= 800, '⑤ⓓ 장부 밖 서버(OS)가 묶은 고정 포트는 닫힐 때까지 기다렸다 쥔다', `기다림 ${r3.v}ms`);
    ok(files(dir).length === 0, '⑤ⓔ 다 나간 뒤 쥔 기록 0');
  }
  console.log('\n⑥ X 화면 번호 `displays` [T1288] — 포트와 다른 머리 · 잠금 파일 있는 번호는 건너뛴다');
  {
    const dir = fresh();
    const { K: R, atOnce } = await together(dir, Array(8).fill("(L) => ({ d: L.displays(4, 'x'), p: L.port('x') })"), OLD ? { hold: 300 } : {});
    const sp = R.filter((r) => r.v).map((r) => r.v.d), clash = clashes(sp.map((d) => [d, 4]));
    ok(sp.length === 8 && (OLD || atOnce === 8) && clash === 0 && sp.every((d) => d >= L.DLO && d + 3 <= L.DHI), '★⑥ⓐ 동시 여덟이 화면 넷씩 — 겹침 0 · 화면 띠 안', `겹침 ${clash} · ${sp.join(',')}`);
    ok(R.every((r) => r.v && r.v.p >= L.LO), '⑥ⓑ 같은 판의 포트는 포트 띠에서(화면 번호와 섞이지 않는다)');
    // 잠금 파일이 있는 번호는 건너뛴다 — 띠를 장부로 한 칸만 남기고 그 칸에 가짜 잠금을 둔다
    const dir2 = fresh(), free1 = L.DHI - 1;
    fs.writeFileSync(path.join(dir2, `d-${L.DLO}-${free1 - L.DLO}-${process.pid}-0`), '');
    const lockF = `/tmp/.X${free1}-lock`; let made = false;
    if (!fs.existsSync(lockF)) { fs.writeFileSync(lockF, 'lib-port-test'); made = true; }
    const r = await kid(dir2, '(L) => L.displays(1, 1)');
    if (made) fs.unlinkSync(lockF);
    ok(made && r.v === L.DHI, '★⑥ⓒ `/tmp/.X<n>-lock` 이 있는 번호는 건너뛴다', `잠금 ${free1} · 받음 ${r.v}`);
  }
  console.log('\n⑦ 잠금 — 죽은 주인을 치우는 사이 새로 잡은 잠금을 안 지운다 [T2363]');
  {
    // 옛 `lock()` · `unlock()`(T1281 ~ T2361) 그대로 + 멈춤 자리 둘. 지금 lib 의 두 함수 자리만 이것으로 바꾼 사본이 미끼다.
    const OLD_LOCK = `function lock() {
  fs.mkdirSync(DIR, { recursive: true });
  for (;;) {
    try { fs.mkdirSync(MUTEX); fs.writeFileSync(path.join(MUTEX, 'pid'), String(process.pid)); return; } catch (e) { if (e.code !== 'EEXIST') throw e; }
    let owner = 0, age = 0;
    try { owner = parseInt(fs.readFileSync(path.join(MUTEX, 'pid'), 'utf8'), 10) || 0; } catch (e) { /* 아직 안 적었다 */ }
    try { age = Date.now() - fs.statSync(MUTEX).mtimeMs; } catch (e) { continue; }
    pauseAt('read');
    if ((owner && !alive(owner)) || (!owner && age > 2000) || age > 15000) { pauseAt('break'); sleepMs(30); try { fs.rmSync(MUTEX, { recursive: true, force: true }); } catch (e) { /* 남이 먼저 */ } continue; }
    sleepMs(5 + (process.pid & 7));
  }
}
function unlock() { try { fs.rmSync(MUTEX, { recursive: true, force: true }); } catch (e) { /* 이미 없음 */ } }

`;
    const src = fs.readFileSync(LIB, 'utf8'), a = src.indexOf('function lock() {'), b = src.indexOf('function ledger(kind)');
    const oldLib = path.join(fresh(), 'lib-port-oldlock.js');
    fs.writeFileSync(oldLib, src.slice(0, a) + OLD_LOCK + src.slice(b));
    const until = async (f, what) => { for (let i = 0; i < 2000; i++) { if (f()) return; await new Promise((r) => setTimeout(r, 10)); } throw new Error('⑦ 20초 기다려도 안 옴 — ' + what); };
    // ★[T2501] "나 가 다시 줄 섰다" = 잠금 주인을 **한 번 더 읽었다**('read' 자리). 옛 꼴은 아무 자리나 세어, 옛 `lock()` 이 지우러 가는 길의 'break' 줄을
    //   "줄 섰다"로 읽고 들어가기 바로 앞에서 답을 냈다(느린 러너에서 가끔 미끼 빨강 · CI 8562). 미끼는 그 사이를 30 ms 벌려 둔다 — 옛 꼴(`T2501_OLD=1`)은 늘 빨강이다.
    const OLD7 = process.env.T2501_OLD === '1';
    // 차례(시계 안 봄): 가 쥠 → 나 가 가의 pid 를 읽고 `at` 자리에서 섬 → 가 나감(read) · 죽음(break) → 다 가 쥠 → 나 를 다시 보냄 → 나 가 들어갔나 · 다시 줄 섰나
    const race = async (lib, at) => {
      const dir = fresh(), P = path.join(dir, 'pause'), log = path.join(dir, 'inout');
      const go = (name, env) => {
        const c = spawn(process.execPath, ['-e', `const L=require(${JSON.stringify(lib)}),fs=require('fs'),say=(s)=>fs.appendFileSync(${JSON.stringify(log)},s+'${name}\\n');L._lock();say('+');process.stdin.on('end',()=>{say('-');L._unlock();}).resume();`],
          { env: Object.assign({}, process.env, { LIB_PORT_DIR: dir }, env), stdio: ['pipe', 'ignore', 'inherit'] });
        c.stdin.on('error', () => { /* 죽인 자식 */ });
        c.gone = new Promise((r) => c.on('close', r)); return c;
      };
      const lines = (f) => { try { return fs.readFileSync(f, 'utf8').trim().split('\n'); } catch (e) { return []; } };
      const seen = (s) => lines(log).includes(s), reads = () => lines(P + '.log').filter((x) => OLD7 || x === 'read').length;
      const K = [];
      try {
        const A = go('A'); K.push(A); await until(() => seen('+A'), '가 쥠');
        if (at === 'break') { A.kill('SIGKILL'); await A.gone; }
        const B = go('B', { T2363_PAUSE: P, T2363_AT: at }); K.push(B); await until(() => lines(P + '.log').includes(at), '나 섬');
        if (at === 'read') { A.stdin.end(); await A.gone; }
        const C = go('C'); K.push(C); await until(() => seen('+C'), '다 쥠');
        const n = reads(); fs.writeFileSync(P + '.go', '');
        await until(() => seen('+B') || reads() > n, '나 다시 감');
        const both = seen('+B');   // 다 가 아직 쥐고 있다
        C.stdin.end(); await C.gone; await until(() => seen('+B'), '나 쥠');
        B.stdin.end(); await B.gone;
        return { both, order: lines(log).join(' '), left: fs.existsSync(path.join(dir, '.mutex')) };
      } finally { for (const c of K) c.kill('SIGKILL'); }
    };
    for (const [at, how] of [['read', '주인을 읽은 뒤 그 주인이 풀고 나감'], ['break', '주인이 죽은 것을 안 뒤 남이 먼저 치우고 잡음']]) {
      const now = await race(LIB, at), old = await race(oldLib, at);
      ok(!now.both && !now.left, `★⑦ ${how} — 같은 때 잠금 안은 하나뿐 · 다 풀면 잠금 0`, now.order);
      ok(old.both, `★⑦ 미끼 — 옛 \`lock()\` 사본은 같은 차례에서 **둘이 함께** 들어간다`, old.order);
    }
    ok(a > 0 && b > a && src.split('function lock() {').length === 2, '⑦ 미끼가 바꾼 자리 1곳');
  }
  console.log(`\n=== ${pass + fail}건 중 PASS ${pass} · FAIL ${fail} ===\n`);
  process.exit(fail ? 1 : 0);
})();
