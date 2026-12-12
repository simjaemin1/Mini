#!/usr/bin/env node
// 계측/T2127_2026-12-12/cal-probe.js — 덧(T2120 회부 1): 화면 달력 ↔ 플레이어 밭 철 ↔ 마을 밭 철 ↔ 날씨 칸이 같은 달을 말하나(표만 · 제품 0)
//   재민이 띄우는 꼴(하루 길이 기본 = WORLD.dayLengthMs · worldEpoch = zone-config 그대로 0 · VILLAGE_DAY_MS 없음)로 새 세계 하나 — 마을 6 (작은 세계).
//   찍는 때: ⓐ 새 세계 날 0 · ⓑ 우아하게 끄고 바로 다시 띄운 뒤 · ⓒ 그 세계를 켠 채 시계를 +30날 옮긴 뒤(깸 날 뜀 T2120) · ⓓ 끄고 시계 +30날 더 해 다시 띄운 뒤(부팅 날 뜀)
//   시계 옮김 = 훅이 Date.now 에 더할 ms 를 파일(T2127C_SHIFT)에서 1초마다 읽는다.
'use strict';
const path = require('path'), fs = require('fs'), os = require('os'), { spawn } = require('child_process');
const ROOT = path.join(__dirname, '..', '..');
const OUT = process.argv[2] || fs.mkdtempSync(path.join(os.tmpdir(), 't2127c-')); fs.mkdirSync(OUT, { recursive: true });
const PORT = +(process.argv[3] || 43500);
const HOOK = path.join(OUT, 'hook.js'), SHIFT = path.join(OUT, 'shift.txt');
fs.writeFileSync(SHIFT, '0');
fs.writeFileSync(HOOK, `'use strict';
const fs = require('fs'); const OUTF = process.env.T2127C_OUT, SF = process.env.T2127C_SHIFT; if (!OUTF || !/zone\\.js$/.test(String(process.argv[1] || ''))) return;
const _now = Date.now.bind(Date); let sh = +fs.readFileSync(SF, 'utf8') || 0; Date.now = () => _now() + sh;
const rd = setInterval(() => { try { sh = +fs.readFileSync(SF, 'utf8') || 0; } catch (e) {} }, 1000); rd.unref && rd.unref();
const find = (re) => { for (const k of Object.keys(require.cache)) if (re.test(k)) return require.cache[k].exports; return null; };
let V = null;
const iv = setInterval(() => { if (!V) V = find(/[\\\\/]server[\\\\/]villages\\.js$/); if (!V || !V.__t1551) return; const st = V.__t1551.st(); if (!st.ready || !st.world) return;
  const E = require('${ROOT}/server/events'), W = require('${ROOT}/server/weather'), ZC = require('${ROOT}/server/zone-config');
  const now = Date.now(), dms = (parseInt(process.env.VILLAGE_DAY_MS || '', 10) || ZC.WORLD.dayLengthMs || 1440000);
  const econ = st.world.day | 0, zday = Math.floor((now - (ZC.WORLD.worldEpoch || 0)) / dms);
  const P = V.__p3Bind({}), off = P._t1212Off(), led = (st.t731Day != null ? st.t731Day : st.lastGameDay), fday = led - off;
  const c = (d) => { const k = E.calendarOf(d); return { d, m: k.month, dom: k.dom, s: k.season }; };
  let wx = null; try { const h = W.hintOf(econ, false, 0); wx = h && (h.season || h.label || h.tempC || h.c || null); } catch (e) { wx = 'err'; }
  fs.appendFileSync(OUTF, JSON.stringify({ at: now, shift: sh, epoch: ZC.WORLD.worldEpoch, dms, hud: c(econ), player: c(zday), cold: E.seasonOf(zday), field: c(fday), off, wxEcon: E.seasonOf(econ), wx, jump: ((V.t728Stat && V.t728Stat().restored) || {}).jump | 0 }) + '\\n');
}, 1000); iv.unref && iv.unref();
`);
const env = (db, out) => Object.assign({}, process.env, { ZONE_ID: 'hanbando', PORT: String(PORT), DB_PATH: db, ENABLE_VILLAGES: '1', VILLAGE_MAX: '6', CENTRAL_URL: 'http://localhost:1', CENTRAL_SECRET: 't2127c',
  T315_MAPBEDS: '0', VILLAGE_NPC_CAP: '1', ENABLE_WILDLIFE: '0', T2127C_OUT: out, T2127C_SHIFT: SHIFT, NODE_OPTIONS: ((process.env.NODE_OPTIONS || '') + ' --require ' + HOOK).trim() });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const lines = (f) => { try { return fs.readFileSync(f, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)); } catch (e) { return []; } };
const last = (f) => { const L = lines(f); return L[L.length - 1] || null; };
function up(db, tag) { const out = path.join(OUT, tag + '.jsonl'); const lf = fs.openSync(path.join(OUT, tag + '.log'), 'a');
  const c = spawn(process.execPath, [path.join(ROOT, 'server', 'zone.js')], { cwd: ROOT, env: env(db, out), stdio: ['ignore', lf, lf] }); fs.closeSync(lf);
  return { c, x: new Promise((r) => c.on('exit', r)), out }; }
async function ready(z) { const t0 = Date.now(); while (Date.now() - t0 < 300000) { if (last(z.out)) return true; await sleep(500); } return false; }
async function stop(z) { z.c.kill('SIGTERM'); await Promise.race([z.x, sleep(60000)]); try { z.c.kill('SIGKILL'); } catch (e) {} await z.x; }
const rows = [];
const row = (name, s) => { rows.push(Object.assign({ name }, s)); const same = s.hud.s === s.player.s && s.hud.s === s.field.s && s.hud.s === s.wxEcon && s.cold === s.player.s;
  console.log(`${name}: 화면 ${s.hud.m}월 ${s.hud.dom}일 ${s.hud.s} · 플레이어 밭(존 날 ${s.player.d}) ${s.player.m}월 ${s.player.s} · 추위 철 ${s.cold} · 마을 밭(날 ${s.field.d}) ${s.field.m}월 ${s.field.s} · 날씨(econ) ${s.wxEcon} · 뜀 ${s.jump} → ${same ? '같음' : '★갈림'}`); };
(async () => {
  const db = path.join(OUT, 'w.db'); const D = 1440000;
  let z = up(db, 'a'); if (!(await ready(z))) { console.log('부팅 실패'); process.exit(2); } await sleep(5000); row('ⓐ 새 세계 날 0', last(z.out));
  await stop(z); z = up(db, 'b'); await ready(z); await sleep(5000); row('ⓑ 끄고 바로 다시', last(z.out));
  fs.writeFileSync(SHIFT, String(30 * D)); await sleep(20000); row('ⓒ 켠 채 시계 +30날', last(z.out));
  await stop(z); fs.writeFileSync(SHIFT, String(60 * D)); z = up(db, 'd'); await ready(z); await sleep(5000); row('ⓓ 끄고 +30날 더 해 다시', last(z.out));
  await stop(z);
  fs.writeFileSync(path.join(OUT, 'cal.json'), JSON.stringify(rows, null, 1));
  console.log('RC=0');
})().catch((e) => { console.log('ERR', e && e.stack); process.exit(1); });
