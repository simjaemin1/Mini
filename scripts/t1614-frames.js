#!/usr/bin/env node
// (@regress 없음 — 러너 밖 · T1614 할 일 3 프레임 · 할 일 5 코너 ⑦ 사람 20명 · ⑧ 저사양 잰 자)
// === scripts/t1614-frames.js — 겨울 화면 손잡이 셋(끔 ↔ 켬)이 프레임에 더하는 ms [T1614 2026-12-04] ====================
//
// 하네스가 아니다(러너 밖 · 판정 문턱 0 — 수를 JSON 에 적고 사람이 읽는다). 이미 떠 있는 존(포트 3010 · `FLAGS=on|off` 로 띄운 `serve2.js` 류 ·
// 하루 위상 파일 `/tmp/t1614-phase.txt` — "날 + 하루 안 위상" 실수 · 존이 200ms 마다 읽어 `worldEpoch` 를 옮긴다)에 **붙어** 잰다. 제품 코드 0줄 수정.
// ★재는 법 = 9-28(`보고/T500_2026-09-28.md` · `e2e-blizzard` ⓖ)과 같다: 제품이 이미 갖고 있는 프레임 계기(`_gAcc`·`_gN` — 31-m-move 의 `render()` CPU ms)
//   + 프레임마다 `getImageData` 로 래스터까지 강제한 시간 → 한 프레임 CPU ms = 기록 + 래스터. rAF 간격(수직 동기 16.7ms)으로 재지 않는다.
// ★브라우저 둘: 크롬 headless(Playwright) · WebKitGTK(MiniBrowser + WebKitWebDriver + Xvfb — `browser-driver.js` 의 그 길). 식 하나(`ev`)만 쓴다.
//
// 쓰는 법:
//   node scripts/t1614-frames.js <chromium|webkit> <on|off> frames [장면,…]     장면 표(아래 SCENES) · 칸마다 RUNS 회 · 회마다 FRAMES 프레임
//   node scripts/t1614-frames.js chromium <on|off> lowspec                       코너 ⑧ — 1024×768(0.79 M 화소) · 장면 가
//   node scripts/t1614-frames.js <chromium|webkit> <on|off> crowd                코너 ⑦ — 재는 브라우저 1 + 봇 19(웹소켓만) · 추운 아침 한자리
//   node scripts/t1614-frames.js table                                           모은 칸 → 프레임.json · 표-프레임.md
// 결과: 계측/T1614_2026-12-04/프레임-raw/<브라우저>-<끔|켬>-<종류>.json
'use strict';
process.env.WEATHER_SEED = '1020';
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const ROOT = path.join(__dirname, '..');
const FX = require('./fixture-clock');
const BD = require('./browser-driver');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const OUT = path.join(ROOT, '계측', 'T1614_2026-12-04');
const RAW = path.join(OUT, '프레임-raw'); fs.mkdirSync(RAW, { recursive: true });
const PHF = '/tmp/t1614-phase.txt';
const CPORT = 3010, ZPORT = 3020;
const RUNS = +process.env.RUNS || 3, FRAMES = +process.env.FRAMES || 300;
const SPOT = [142 * 32 + 16, 141 * 32 + 16];   // 9-28 이 재던 그 자리(존 로컬 셀 142,141 — 빈 땅 · 숲이 가득한 스폰 둘레는 한 장이 380ms 대)
// 장면 — 시계는 `FX.setClock`(`__e2e_clock` — 날 · 밤낮을 서버가 얼린다 · 이 레포 그림 · 맞물림 계측과 같은 길) + 하늘 위상 파일(해 · 어둠).
//   ★실측이 가른 것(보고에 적는다): 이 기후엔 **낮 기온이 영하인 날이 한 해 1095 날 가운데 0** 이고(얼린 시계 한낮), 진짜 시계로 새벽에 두어도 `weather.tempC` 가
//   하루 안에서 안 움직인다(날 655 위상 0~.95 내내 5.6~5.7) ⇒ **입김(영하 < 0℃)은 밤에만 선다** — 아침 장면에는 입김이 원리적으로 없다.
//   bliz  = (가) 눈보라 밤: 날 310 밤 — 강수 .083 · 땅 눈 .077 · 영하(입김)  ← 자연 값 그대로
//   blizW = (가) 최악 강제: 같은 판에 `__rainForce({precip:1,tempC:-5,wind:1})` — 9-28 ⓖ 와 같은 최악 판(획 상한까지 · 가장 누운 획)
//   snowAm= (나) 눈 쌓인 아침: 날 655 낮 — 적설 .25(해 뜬 뒤 첫 낮 · 위상 .1)
//   frostAm = (나) 서리 아침: 날 357 낮 — 서리 .27(위상 .017) — ★눈과 서리는 서버 규칙상 같은 땅에 안 선다(`snow.js frostAt` 밤 S=0 일 때만) → 따로 잰다
//   cold  = 코너 ⑦ 한자리: 날 314 밤 — 땅 눈 .069 · 강수 0 · 영하 −6.6(입김 · 눈보라 없는 깨끗한 추운 판)
const SCENES = {
  bliz: { clk: { day: 310, night: true }, ph: 0.85, force: null, need: { snow: true, rain: true, blizzard: true, breath: true } },
  blizW: { clk: { day: 310, night: true }, ph: 0.85, force: { precip: 1, tempC: -5, wind: 1 }, need: { snow: true, rain: true, blizzard: true, breath: true } },
  snowAm: { clk: { day: 655, night: false }, ph: 0.1, force: null, need: { snow: true } },
  frostAm: { clk: { day: 357, night: false }, ph: 0.017, force: null, need: { frost: true } },
  cold: { clk: { day: 314, night: true }, ph: 0.8, force: null, need: { snow: true, breath: true } },
};
const SCENE_KO = { cold: '코너 ⑦ 장면(땅 눈 추운 밤)', bliz: '(가) 눈보라 밤', blizW: '(가) 눈보라 밤 · 최악 강제(9-28 판)', snowAm: '(나) 눈 쌓인 아침', frostAm: '(나) 서리 아침' };
const MODE_KO = { on: '켬', off: '끔' };
const med = (a) => { const b = a.slice().sort((x, y) => x - y); return b.length ? b[b.length >> 1] : null; };
const p90 = (a) => { const b = a.slice().sort((x, y) => x - y); return b.length ? b[Math.min(b.length - 1, Math.floor(b.length * 0.9))] : null; };
const load = () => fs.readFileSync('/proc/loadavg', 'utf8').split(' ').slice(0, 3).map(Number);
const psOthers = () => { const r = require('child_process').spawnSync('sh', ['-c', "ps -eo pid,pcpu,comm,args --sort=-pcpu | awk 'NR>1 && $2>5.0' | cut -c1-120"]).stdout.toString().trim(); return r ? r.split('\n') : []; };

const procs = [];
function boot(cmd, args, env) { const p = spawn(cmd, args, { stdio: 'ignore', env: { ...process.env, ...(env || {}) } }); procs.push(p); return p; }
const killAll = () => { for (const p of procs) { try { p.kill('SIGKILL'); } catch (e) { } } };
process.on('exit', killAll);

// ── 쪽 어댑터 — Playwright · WebDriver 둘 다 식 하나(`ev`)만 쓴다 ──
function adapt(P) {
  return { evaluate: (fn, arg) => P.ev(`(${fn.toString()})(${JSON.stringify(arg === undefined ? null : arg)})`), raw: P };
}
async function enter(pg) {
  await pg.raw.goto(`http://localhost:${CPORT}/`);
  for (let i = 0; i < 180; i++) { if (await pg.evaluate(() => { const b = document.getElementById('enter'); return !!(b && b.onclick && !b.disabled); })) break; await sleep(500); }
  await pg.evaluate(() => { const b = document.getElementById('enter'); if (b) b.click(); return true; });
  return (await FX.waitInWorld(pg)).ok;
}
const tele = (pg, x, y) => pg.evaluate(([a, b]) => { window.__sendPrimary({ type: 'teleport_debug', x: a, y: b }); return true; }, [x, y]);
async function setPhase(day, ph) { fs.writeFileSync(PHF, String(ph)); await sleep(900); }   // 하늘 위상만(날은 `FX.setClock` 이 얼린다)

// 프레임 계기를 쪽에 심는다 — 제품 계기(`_gAcc`·`_gN`)를 읽고 프레임마다 래스터를 강제한다(e2e-blizzard ⓖ 와 같은 표본). 결과는 `window.__fr` 로(웹드라이버는 async 를 못 기다린다)
const INSTALL = () => {
  window.__fsStart = (n) => {
    window.__fr = null;
    const rec = [], ras = []; let pa = window._gAcc || 0, pn = window._gN || 0, guard = 0;
    const step = () => {
      const a = window._gAcc || 0, nn = window._gN || 0;
      const f0 = performance.now(); ctx.getImageData(0, 0, 1, 1); const fl = performance.now() - f0;
      if (nn === pn + 1 && a >= pa) { rec.push(+(a - pa).toFixed(3)); ras.push(+fl.toFixed(3)); }
      pa = window._gAcc || 0; pn = window._gN || 0;
      if (rec.length < n && ++guard < n * 6) requestAnimationFrame(step); else window.__fr = { rec, ras, guard };
    };
    requestAnimationFrame(step);
    return true;
  };
  return true;
};
async function sampleFrames(pg, n) {
  await pg.evaluate((k) => window.__fsStart(k), n);
  const t0 = Date.now();
  for (;;) { const r = await pg.evaluate(() => window.__fr); if (r) return r; if (Date.now() - t0 > 240000) throw new Error('프레임 표본 시간 초과'); await sleep(400); }
}
// 장면에서 효과가 실제로 켜져 있나 — 수로 먼저(입김은 숨 한 주기 4.44초 안에서 반만 그려진다 → 5.5초 동안 훑는다)
async function probeFx(pg) {
  const base = await pg.evaluate(() => {
    const w = window.__wx ? window.__wx() : null, r = window.__rainDbg ? window.__rainDbg() : null;
    return { wx: w && { tempC: w.tempC, snow: w.snow, frost: w.frost, precip: w.precip, wind: w.wind, night: w.night, indoor: w.indoor }, rain: r && { on: r.on, kind: r.kind, n: r.n, blizzard: r.blizzard, tilt: r.tilt } };
  });
  await pg.evaluate(() => { window.__bpAcc = { max: 0, pids: {}, samples: 0, nonzero: 0 }; if (window.__bpT) clearInterval(window.__bpT);
    window.__bpT = setInterval(() => { const b = window.__breathDbg ? window.__breathDbg() : null; const a = window.__bpAcc; a.samples++; if (b && b.n > 0) { a.nonzero++; a.max = Math.max(a.max, b.n); for (const s of b.strokes) a.pids[s.pid] = 1; } }, 60); return true; });
  await sleep(+process.env.PROBE_MS || 5500);
  const b = await pg.evaluate(() => { clearInterval(window.__bpT); const a = window.__bpAcc; return { max: a.max, distinct: Object.keys(a.pids).length, nonzeroOf: `${a.nonzero}/${a.samples}`, on: window.__breathDbg ? window.__breathDbg().on : null }; });
  return { ...base, breath: b };
}
function fxOk(scene, mode, f) {   // 켬 판에서 효과가 꺼져 있으면 그 수는 버린다
  if (mode !== 'on') return { ok: true, why: '끔 판 — 효과 켜짐 요건 없음' };
  const N = SCENES[scene] && SCENES[scene].need; if (!N) return { ok: true };
  const w = f.wx || {}, r = f.rain || {}, why = [];
  if (N.snow && !(w.snow > 0)) why.push('적설 0');
  if (N.frost && !(w.frost > 0)) why.push('서리 0');
  if (N.rain && !(r.n > 0)) why.push('강수 획 0');
  if (N.blizzard && !r.blizzard) why.push('눈보라 0');
  if (N.breath && !(f.breath && f.breath.max > 0)) why.push('입김 0');
  return { ok: !why.length, why: why.join(' · ') };
}

async function runFrames(kind, mode, sceneKeys, W, H, tag) {
  const D = kind === 'webkit' ? await BD.webkitGtkDriver(boot) : await BD.playwrightDriver('chromium');
  const P = await D.page(W, H);
  const pg = adapt(P);
  const out = { kind, version: D.version, mode, W, H, tag: tag || 'frames', runsPer: RUNS, framesPer: FRAMES, at: new Date().toISOString(), others: psOthers(), cells: [] };
  if (!(await enter(pg))) throw new Error('입장 실패');
  for (const key of sceneKeys) {
    const S = SCENES[key];
    await setPhase(S.clk.day, S.ph);
    if (!(await enter(pg))) throw new Error('재입장 실패');
    const c1 = await FX.setClock(pg, S.clk);
    if (!(await enter(pg))) throw new Error('재입장 실패 2');
    const c2 = await FX.setClock(pg, S.clk);
    if (!(c1.ok && c2.ok)) console.log('★시계 못 얼림', c1.ok, c2.ok);
    await pg.evaluate(INSTALL);
    await tele(pg, SPOT[0], SPOT[1]);
    await sleep(7000);
    await pg.evaluate(() => { if (window.__terrain19) window.__terrain19.windOff = true; return true; });
    if (S.force) await pg.evaluate((f) => { window.__rainForce(f); return true; }, S.force); else await pg.evaluate(() => { window.__rainForce(null); return true; });
    await sleep(1500);
    const abs = await pg.evaluate(() => (window.__getSrvAbs ? window.__getSrvAbs() : null));
    const fx = await probeFx(pg);
    const chk = fxOk(key, mode, fx);
    const cell = { scene: key, sceneKo: SCENE_KO[key], clk: S.clk, ph: S.ph, abs, fx, fxOk: chk, runs: [] };
    console.log(`[${kind} ${MODE_KO[mode]}] ${SCENE_KO[key]} · 효과 ${JSON.stringify(fx.wx)} 강수 ${JSON.stringify(fx.rain)} 입김 ${JSON.stringify(fx.breath)} → ${chk.ok ? '켜짐 확인' : '★효과 꺼짐: ' + chk.why}`);
    for (let r = 0; r < RUNS; r++) {
      const l0 = load();
      const t0 = Date.now();
      const s = await sampleFrames(pg, FRAMES);
      const all = s.rec.map((v, i) => +(v + s.ras[i]).toFixed(3));
      const run = { n: all.length, wallMs: Date.now() - t0, load0: l0, load1: load(), recMed: med(s.rec), rasMed: med(s.ras), allMed: med(all), allP90: p90(all), allMax: Math.max(...all), all };
      cell.runs.push(run);
      console.log(`   회 ${r + 1}: ${run.n} 프레임 · 가운데 ${run.allMed.toFixed(2)}ms (기록 ${run.recMed.toFixed(2)} + 래스터 ${run.rasMed.toFixed(2)}) · p90 ${run.allP90.toFixed(2)}ms · 부하 ${run.load0.join('/')}→${run.load1.join('/')}`);
    }
    out.cells.push(cell);
    if (S.force) await pg.evaluate(() => { window.__rainForce(null); return true; });
  }
  await P.close(); await D.close();
  const f = path.join(RAW, `${kind}-${MODE_KO[mode]}-${tag || 'frames'}${W === 1280 ? '' : '-' + W}-p${process.env.PASS || 1}.json`);
  fs.writeFileSync(f, JSON.stringify(out));
  console.log('쓴 곳', f);
}

// ── 코너 ⑦ — 사람 20명 ──
async function runCrowd(kind, mode, NB) {
  const WebSocket = require('ws');
  const D = kind === 'webkit' ? await BD.webkitGtkDriver(boot) : await BD.playwrightDriver('chromium');
  const P = await D.page(1280, 720);
  const pg = adapt(P);
  const S = SCENES.cold;
  const out = { kind, version: D.version, mode, bots: NB, scene: '땅 눈 추운 밤(날 314) 한자리', ring: +process.env.RING || 1, at: new Date().toISOString(), others: psOthers(), runs: [] };
  await setPhase(S.clk.day, S.ph);
  if (!(await enter(pg))) throw new Error('입장 실패');
  await FX.setClock(pg, S.clk);
  if (!(await enter(pg))) throw new Error('재입장 실패');
  await FX.setClock(pg, S.clk);
  await pg.evaluate(INSTALL);
  await tele(pg, SPOT[0], SPOT[1]); await sleep(5000);
  await pg.evaluate(() => { if (window.__terrain19) window.__terrain19.windOff = true; return true; });
  const bots = [];
  for (let i = 0; i < NB; i++) {
    await new Promise((res) => {
      const ws = new WebSocket(`ws://localhost:${ZPORT}/?username=&name=fbot${i}&color=%23a0a0a0`);
      const B = { i, ws, ok: false };
      ws.on('message', (d) => { let m; try { m = JSON.parse(d); } catch (e) { return; }
        if (m.type === 'welcome' && !B.ok) { B.ok = true; B.seq = 0;
          const a = (i / NB) * Math.PI * 2, R = (70 + (i % 3) * 45) * (+process.env.RING || 1);   // 한 화면 안 세 고리
          ws.send(JSON.stringify({ type: 'teleport_debug', x: SPOT[0] + Math.cos(a) * R, y: SPOT[1] + Math.sin(a) * R * 0.6 }));
          B.keep = setInterval(() => { try { ws.send(JSON.stringify({ type: 'input', seq: ++B.seq, vx: 0, vy: 0 })); } catch (e) { } }, 500);
          res(B); } });
      ws.on('error', () => res(B)); setTimeout(() => res(B), 20000); bots.push(B);
    });
    await sleep(120);
  }
  out.botsIn = bots.filter((b) => b.ok).length;
  await sleep(6000);
  const fx = await probeFx(pg);
  out.fx = fx;
  console.log(`[${kind} ${MODE_KO[mode]}] 봇 ${out.botsIn}/${NB} · 화면 입김 최대 동시 ${fx.breath.max} · 5.5초 동안 서로 다른 몸 ${fx.breath.distinct} · 기온 ${fx.wx && fx.wx.tempC} 적설 ${fx.wx && fx.wx.snow}`);
  for (let r = 0; r < RUNS; r++) {
    const l0 = load(); const s = await sampleFrames(pg, FRAMES);
    const all = s.rec.map((v, i) => +(v + s.ras[i]).toFixed(3));
    const run = { n: all.length, load0: l0, load1: load(), recMed: med(s.rec), rasMed: med(s.ras), allMed: med(all), allP90: p90(all), all };
    run.breathNow = await pg.evaluate(() => (window.__breathDbg ? window.__breathDbg().n : null));
    out.runs.push(run);
    console.log(`   회 ${r + 1}: 가운데 ${run.allMed.toFixed(2)}ms · p90 ${run.allP90.toFixed(2)}ms · 부하 ${run.load0.join('/')}→${run.load1.join('/')}`);
  }
  for (const b of bots) { try { clearInterval(b.keep); b.ws.close(); } catch (e) { } }
  await P.close(); await D.close();
  const f = path.join(RAW, `${kind}-${MODE_KO[mode]}-crowd-p${process.env.PASS || 1}.json`);
  fs.writeFileSync(f, JSON.stringify(out));
  console.log('쓴 곳', f);
}

// ── 9-28 견줌 짝 — 같은 판에서 맑음 / 눈보라(최악 강제) / 맑음' 을 붙여 잰다(`e2e-blizzard` ⓖ 와 같은 문법 · 5 판 × 판마다 60 프레임) ──
async function runPair(kind, mode) {
  const D = kind === 'webkit' ? await BD.webkitGtkDriver(boot) : await BD.playwrightDriver('chromium');
  const P = await D.page(1280, 720); const pg = adapt(P);
  const S = SCENES.blizW;
  await setPhase(S.clk.day, S.ph);
  if (!(await enter(pg))) throw new Error('입장 실패');
  await FX.setClock(pg, S.clk); if (!(await enter(pg))) throw new Error('재입장 실패'); await FX.setClock(pg, S.clk);
  await pg.evaluate(INSTALL); await tele(pg, SPOT[0], SPOT[1]); await sleep(7000);
  await pg.evaluate(() => { if (window.__terrain19) window.__terrain19.windOff = true; return true; });
  const frame = async (f) => { await pg.evaluate((o) => { window.__rainForce(o); return true; }, f); await sleep(250); const s = await sampleFrames(pg, +process.env.PF || 60); return med(s.rec) + med(s.ras); };
  const rows = [];
  for (let i = 0; i < (+process.env.PAIRS || 5); i++) { const a = await frame({ precip: 0 }), n = await frame(S.force), b = await frame({ precip: 0 }); rows.push({ a, n, b, rW: n / a, rN: b / a }); console.log(`   R${i + 1}: 맑음 ${a.toFixed(2)} · 눈보라 ${n.toFixed(2)} · 맑음' ${b.toFixed(2)} → ${(n / a).toFixed(3)} · 잡음 ${(b / a).toFixed(3)}`); }
  const rW = med(rows.map((x) => x.rW)), frameMs = med(rows.map((x) => x.a)), addMs = (rW - 1) * frameMs, noiseMs = Math.max(...rows.map((x) => Math.abs(x.rN - 1))) * frameMs;
  const out = { kind, version: D.version, mode, rows, frameMs, addMs, noiseMs, load: load(), at: new Date().toISOString() };
  console.log(`[${kind} ${MODE_KO[mode]}] 9-28 짝: 한 장 ${frameMs.toFixed(1)}ms · 눈보라가 더한 값 ${addMs.toFixed(2)}ms · 잡음 폭 ±${noiseMs.toFixed(2)}ms · 프레임 몫 ${(addMs / frameMs * 100).toFixed(0)}%`);
  fs.writeFileSync(path.join(OUT, `프레임-pair-${kind}-${MODE_KO[mode]}.json`), JSON.stringify(out));
  await P.close(); await D.close();
}

// ── 표 ──
function table() {
  const files = fs.readdirSync(RAW).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(fs.readFileSync(path.join(RAW, f), 'utf8')));
  const J = { made: new Date().toISOString(), note: '한 프레임 CPU ms = 제품 render() 기록 + 래스터 강제. 칸 가운데/p90 = 3 회의 회별 값의 가운데값(풀링 값도 적는다)', frames: [], crowd: [], lowspec: [] };
  const agg = (runs) => ({ med: med(runs.map((r) => r.allMed)), p90: med(runs.map((r) => r.allP90)), pooledMed: med([].concat(...runs.map((r) => r.all))), pooledP90: p90([].concat(...runs.map((r) => r.all))), runsMed: runs.map((r) => r.allMed), runsP90: runs.map((r) => r.allP90), loadMax: Math.max(...runs.map((r) => Math.max(...r.load0, ...r.load1))), loadStart: runs[0].load0, loadEnd: runs[runs.length - 1].load1 });
  // 두 판(PASS 1 = 끔 먼저 · PASS 2 = 켬 먼저 — 순서·부하 흐름이 칸 값에 얹히는 것을 뺀다)을 한 칸에 모은다: 칸 값 = 6 회(판 둘 × 3)의 회별 값의 가운데 · 판별 값도 적는다
  const cellsMap = new Map();
  for (const o of files) {
    if (o.bots !== undefined) { const k = `crowd|${o.kind}|${o.mode}|${o.ring || 1}`; const c = cellsMap.get(k) || { crowd: true, o, runs: [], pass: [] }; c.runs.push(...o.runs); c.pass.push(agg(o.runs)); cellsMap.set(k, c); continue; }
    for (const cc of o.cells) { const k = `${o.W}|${o.kind}|${o.mode}|${cc.scene}`; const c = cellsMap.get(k) || { o, cc, runs: [], pass: [], others: [] }; c.runs.push(...cc.runs); c.pass.push(agg(cc.runs)); c.others.push(...o.others); cellsMap.set(k, c); }
  }
  for (const c of cellsMap.values()) {
    const o = c.o;
    if (c.crowd) { J.crowd.push({ kind: o.kind, version: o.version, mode: o.mode, ring: o.ring || 1, bots: o.bots, botsIn: o.botsIn, fx: o.fx, ...agg(c.runs), perPass: c.pass.map((a) => ({ med: a.med, p90: a.p90, loadMax: a.loadMax })), others: o.others }); continue; }
    const row = { kind: o.kind, version: o.version, mode: o.mode, W: o.W, H: o.H, scene: c.cc.scene, sceneKo: c.cc.sceneKo, fx: c.cc.fx, fxOk: c.cc.fxOk, ...agg(c.runs), perPass: c.pass.map((a) => ({ med: a.med, p90: a.p90, loadMax: a.loadMax })), others: [...new Set(c.others)] };
    (o.W === 1280 ? J.frames : J.lowspec).push(row);
  }
  J.pair = fs.readdirSync(OUT).filter((f) => /^프레임-pair-.*\.json$/.test(f)).map((f) => JSON.parse(fs.readFileSync(path.join(OUT, f), 'utf8')));
  fs.writeFileSync(path.join(OUT, '프레임.json'), JSON.stringify(J, null, 1));
  const f2 = (v) => (v == null ? '-' : v.toFixed(2));
  const sg = (v) => (v >= 0 ? '+' : '') + v.toFixed(2);
  const find = (arr, k, m, s) => arr.find((r) => r.kind === k && r.mode === m && (s == null || r.scene === s));
  const fxs = (b) => `적설 ${b.fx.wx && b.fx.wx.snow} · 서리 ${b.fx.wx && b.fx.wx.frost} · 강수 획 ${b.fx.rain && b.fx.rain.n} · 눈보라 ${b.fx.rain && b.fx.rain.blizzard} · 입김 최대 ${b.fx.breath.max}${b.fxOk.ok ? '' : ' ★꺼짐: ' + b.fxOk.why}`;
  const L = [];
  L.push('# T1614 프레임 — 끔 ↔ 켬 (2026-12-04 · 가지 batch/winter-on-1204)', '');
  L.push('한 프레임 CPU ms = 제품 `render()` 기록(`_gAcc`) + 프레임마다 `getImageData` 로 강제한 래스터 — 9-28(`보고/T500_2026-09-28.md` · `e2e-blizzard` ⓖ)과 같은 자. 1280×720 · 칸마다 3 회 × 300 프레임. 칸 값 = 회별 값의 가운데.', '');
  L.push('| 브라우저 | 장면 | 끔 가운데 | 끔 p90 | 켬 가운데 | 켬 p90 | 켬−끔(가운데) | 켬−끔(p90) | 부하(끔/켬 최대) | 켬 효과 켜짐 |', '|---|---|---:|---:|---:|---:|---:|---:|---|---|');
  for (const k of ['chromium', 'webkit']) for (const s of Object.keys(SCENES)) {
    const a = find(J.frames, k, 'off', s), b = find(J.frames, k, 'on', s); if (!a && !b) continue;
    L.push(`| ${k === 'webkit' ? 'WebKitGTK' : '크롬 headless'} | ${SCENE_KO[s]} | ${f2(a && a.med)} | ${f2(a && a.p90)} | ${f2(b && b.med)} | ${f2(b && b.p90)} | ${a && b ? sg(b.med - a.med) : '-'} | ${a && b ? sg(b.p90 - a.p90) : '-'} | ${a ? a.loadMax.toFixed(2) : '-'} / ${b ? b.loadMax.toFixed(2) : '-'} | ${b ? fxs(b) : '-'} |`);
  }
  L.push('', '## 코너 ⑧ 저사양 — 1024×768(0.79 M 화소) · 크롬 · 장면 (가)', '', '| 장면 | 끔 가운데 | 끔 p90 | 켬 가운데 | 켬 p90 | 켬−끔(가운데) | 켬−끔(p90) | 부하 | 켬 효과 |', '|---|---:|---:|---:|---:|---:|---:|---|---|');
  for (const s of ['bliz', 'blizW']) { const a = find(J.lowspec, 'chromium', 'off', s), b = find(J.lowspec, 'chromium', 'on', s); if (!a && !b) continue;
    L.push(`| ${SCENE_KO[s]} | ${f2(a && a.med)} | ${f2(a && a.p90)} | ${f2(b && b.med)} | ${f2(b && b.p90)} | ${a && b ? sg(b.med - a.med) : '-'} | ${a && b ? sg(b.p90 - a.p90) : '-'} | ${a ? a.loadMax.toFixed(2) : '-'} / ${b ? b.loadMax.toFixed(2) : '-'} | ${b ? fxs(b) : '-'} |`); }
  L.push('', '## 코너 ⑦ 사람 20명 — 재는 브라우저 1 + 봇 19(웹소켓) · 땅 눈 추운 밤(날 314) 한자리', '', '| 브라우저 | 모드 | 봇 배치 | 봇 들어옴 | 입김 최대 동시 | 5.5초 동안 서로 다른 몸 | 가운데 ms | p90 ms | 부하 최대 |', '|---|---|---|---:|---:|---:|---:|---:|---:|');
  for (const c of J.crowd.sort((x, y) => (x.kind + x.ring + x.mode).localeCompare(y.kind + y.ring + y.mode))) L.push(`| ${c.kind === 'webkit' ? 'WebKitGTK' : '크롬 headless'} | ${MODE_KO[c.mode]} | ${c.ring === 1 ? '넓게(반경 70~160px)' : '촘촘(반경 ' + Math.round(70 * c.ring) + '~' + Math.round(160 * c.ring) + 'px)'} | ${c.botsIn}/${c.bots} | ${c.fx.breath.max} | ${c.fx.breath.distinct} | ${f2(c.med)} | ${f2(c.p90)} | ${c.loadMax.toFixed(2)} |`);
  L.push('', '## 9-28 견줌 짝 — 켬 서버 한 판에서 맑음 / 눈보라(최악 강제) / 맑음\' (`e2e-blizzard` ⓖ 문법 · 크롬)', '', '| 판 수 × 프레임 | 한 장 | 눈보라가 더한 값 | 같은 조건 잡음 폭 | 프레임 몫 | 9-28 |', '|---|---:|---:|---:|---:|---|');
  for (const q of J.pair) L.push(`| ${q.rows.length} × 150 | ${q.frameMs.toFixed(1)}ms | ${q.addMs >= 0 ? '+' : ''}${q.addMs.toFixed(2)}ms | ±${q.noiseMs.toFixed(2)}ms | ${(q.addMs / q.frameMs * 100).toFixed(0)}% | +1.02ms · 한 장 12.4ms · 8% |`);
  fs.writeFileSync(path.join(OUT, '표-프레임.md'), L.join('\n') + '\n');
  console.log(L.join('\n'));
}

(async () => {
  const [kind, mode, what, list] = process.argv.slice(2);
  if (kind === 'table') return table();
  if (what === 'pair') await runPair(kind, mode);
  else if (what === 'crowd') await runCrowd(kind, mode, 19);
  else if (what === 'lowspec') await runFrames(kind, mode, ['bliz', 'blizW'], 1024, 768, 'frames');
  else await runFrames(kind, mode, (list || 'bliz,blizW,snowAm,frostAm').split(','), 1280, 720, 'frames');
  killAll(); process.exit(0);
})().catch((e) => { console.error('실패', e && e.stack || e); killAll(); process.exit(2); });
