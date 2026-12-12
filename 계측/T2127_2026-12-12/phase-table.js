#!/usr/bin/env node
// (@regress 없음 — 러너 밖 · T2127 판 자 · 제품 무변)
// T2127 — 껐다 켤 때의 날 뜀(지금 규칙 · 잇기 끔)이 끈 시각 · 다시 뜬 시각의 하루 안 위상에 따라 어긋나는가.
//   작은 세계(마을 6 · 몸 1 · 짐승 끔) · 하루 240초(`VILLAGE_DAY_MS`) · 실제 시계. 한 세계를 띄워 econ 날 2 까지 돌린 뒤
//   하루 안 위상 넷(세계 자정 직후 · 동쪽 자정 앞 · 동쪽 ~ 서쪽 자정 사이(창이 열린 때) · 서쪽 자정 뒤 ~ 세계 자정 앞)마다 우아하게 끄고(SIGTERM)
//   그 DB 사본을 k = 0 · 1 · 5날 뒤 같은 위상에 다시 띄운다(k 0 은 바탕 세계를 바로 다시 띄워 다음 위상으로 이어 감).
//   잰 것: 끈 때 · 다시 뜬 때 · 그 뒤 창 하나 더 닫힌 때의 econ 날 · 세계 경계 날(gameDayOf) · 창 날(t731Day) · 날 뜀(T728) — 짝 econ − 창 날이 그대로면 "기대 = 실제".
// 쓰는 법: node 계측/T2127_2026-12-12/phase-table.js <출력 폴더> [포트 바탕]   (코드 = 이 파일이 놓인 트리의 server/)
'use strict';
const path = require('path'), fs = require('fs'), http = require('http'), { spawn } = require('child_process');
const ROOT = path.join(__dirname, '..', '..');
const OUT = path.resolve(process.argv[2]); fs.mkdirSync(OUT, { recursive: true });
const PB = +process.argv[3] || 43100, DAY = 240000;
const PH = [['A 세계 자정 직후', 0.05], ['B 동쪽 자정 앞', 0.60], ['C 동쪽 ~ 서쪽 자정(창 열림)', 0.765], ['D 서쪽 자정 뒤 ~ 세계 자정 앞', 0.93]];
const KS = (process.env.T2127_KS || '1,5').split(',').map(Number);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const HOOK = path.join(OUT, 'hook.js');
fs.writeFileSync(HOOK, `'use strict';
const fs = require('fs'); const OUTF = process.env.T2127_OUT; if (!OUTF || !/zone\\.js$/.test(String(process.argv[1] || ''))) return;
const find = (re) => { for (const k of Object.keys(require.cache)) if (re.test(k)) return require.cache[k].exports; return null; };
let V = null, first = null;
const iv = setInterval(() => { if (!V) V = find(/[\\\\/]server[\\\\/]villages\\.js$/); if (!V || !V.__t1551) return; const st = V.__t1551.st(); if (!st.ready || !st.world) return;
  const now = Date.now(), f = (now - st.epoch) / st.dayMs; const R = (V.t728Stat && V.t728Stat().restored) || {};
  if (!first) first = { at: now, ph: +(f % 1).toFixed(4), jump: R.jump | 0, meta: !!R.meta, why: R.why || '' };
  fs.appendFileSync(OUTF, JSON.stringify({ at: now, ph: +(f % 1).toFixed(4), f: Math.floor(f), econ: st.world.day | 0, w: st.t731Day, lgd: st.lastGameDay, open: !!st._t731, jobs: !!st.tickJobs, first }) + '\\n');
}, 500); iv.unref && iv.unref();
`);
const env = (db, port, out) => Object.assign({}, process.env, { ZONE_ID: 'hanbando', PORT: String(port), DB_PATH: db, ENABLE_VILLAGES: '1', VILLAGE_MAX: '6', CENTRAL_URL: 'http://localhost:1', CENTRAL_SECRET: 't2127',
  T315_MAPBEDS: '0', VILLAGE_NPC_CAP: '1', T640_BOOT_SLICE: '0', ENABLE_WILDLIFE: '0', VILLAGE_DAY_MS: String(DAY), T2127_OUT: out, NODE_OPTIONS: ((process.env.NODE_OPTIONS || '') + ' --require ' + HOOK).trim() });
const health = (port) => new Promise((res) => { const q = http.get({ host: '127.0.0.1', port, path: '/health', timeout: 3000 }, (r) => { r.resume(); res(r.statusCode === 200); }); q.on('error', () => res(false)); q.on('timeout', () => { q.destroy(); res(false); }); });
const lines = (f) => { try { return fs.readFileSync(f, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)); } catch (e) { return []; } };
const last = (f) => { const L = lines(f); return L[L.length - 1] || null; };
let nBoot = 0;
function up(db, port, tag) { const out = path.join(OUT, tag + '.jsonl'); try { fs.unlinkSync(out); } catch (e) {}
  const lf = fs.openSync(path.join(OUT, tag + '.log'), 'a'); nBoot++;
  const c = spawn(process.execPath, [path.join(ROOT, 'server', 'zone.js')], { cwd: ROOT, env: env(db, port, out), stdio: ['ignore', lf, lf] }); fs.closeSync(lf);
  const x = new Promise((r) => c.on('exit', r)); return { c, x, out }; }
async function ready(z) { const t0 = Date.now(); while (Date.now() - t0 < 300000) { if (last(z.out)) return true; await sleep(300); } return false; }
async function stopGraceful(z) { const s = last(z.out); z.c.kill('SIGTERM'); await Promise.race([z.x, sleep(60000)]); try { z.c.kill('SIGKILL'); } catch (e) {} await z.x; return s; }
const phNow = () => (Date.now() / DAY) % 1;   // epoch 0
async function waitPh(p, minAt) { for (;;) { const t = Date.now(); if (t >= (minAt || 0)) { const ph = phNow(); if (Math.abs(ph - p) < 0.004) return; } await sleep(100); } }
const nextAt = (p, from) => { const d = Math.floor(from / DAY); let t = (d + p) * DAY; if (t <= from) t += DAY; return t; };
const copy = (src, dst) => { for (const s of ['', '-wal', '-shm']) { try { fs.copyFileSync(src + s, dst + s); } catch (e) {} } };
// 다시 뜬 판 — 창 하나 더 닫힐 때까지(그 뒤 하루 더)
async function cell(db, port, tag, stopRec, k, lat) {
  const want = stopRec.at + k * DAY;   // 같은 위상 · k 날 뒤(뜨는 데 걸리는 시간만큼 먼저 띄운다)
  if (want - lat > Date.now()) await sleep(want - lat - Date.now());
  const z = up(db, port, tag); const okUp = await ready(z); const b = last(z.out);
  const w0 = b && b.w; let a = null; const t0 = Date.now();
  while (okUp && Date.now() - t0 < 1.6 * DAY) { const s = last(z.out); if (s && s.w >= w0 + 1 && !s.open && !s.jobs) { a = s; break; } await sleep(500); }
  z.c.kill('SIGKILL'); await z.x;
  const o = (s) => s ? s.econ - s.w : null;
  return { tag, k, stop: stopRec, boot: b && { ph: b.first.ph, jump: b.first.jump, econ: b.econ, f: b.f, w: b.w, lgd: b.lgd, why: b.first.why }, after: a && { econ: a.econ, f: a.f, w: a.w, lgd: a.lgd },
    off: { stop: o(stopRec), boot: o(b), after: o(a) }, dF: b ? b.f - stopRec.f : null, dW: b ? b.w - stopRec.w : null, ok: !!(b && a && o(b) === o(stopRec) && o(a) === o(stopRec)) };
}
(async () => {
  const base = path.join(OUT, 'base.db'); for (const s of ['', '-wal', '-shm']) { try { fs.unlinkSync(base + s); } catch (e) {} }
  let z = up(base, PB, 'base0'); await ready(z);
  { const t0 = Date.now(); while (Date.now() - t0 < 3 * DAY + 60000) { const s = last(z.out); if (s && s.econ >= 2 && !s.open && !s.jobs) break; await sleep(500); } }
  const rows = [], pend = []; let lat = 8000, port = PB + 2;
  for (let i = 0; i < PH.length; i++) {
    const [name, p] = PH[i];
    await waitPh(p);
    const stopRec = await stopGraceful(z); stopRec.ph = +phNow().toFixed(4); stopRec.name = name;
    const snap = path.join(OUT, 'stop' + i + '.db'); copy(base, snap);
    for (const k of KS) { const db = path.join(OUT, 'c' + i + 'k' + k + '.db'); copy(snap, db); pend.push(cell(db, port, 'c' + i + 'k' + k, stopRec, k, lat).then((r) => { r.name = name; rows.push(r); fs.writeFileSync(path.join(OUT, 'table.json'), JSON.stringify(rows, null, 1)); return r; })); port += 2; }
    // k 0 — 바탕을 바로 다시 띄운다(다음 위상으로 이어 갈 판 · 이것이 k 0 칸)
    const t0 = Date.now(); z = up(base, PB, 'base' + (i + 1)); await ready(z); lat = Date.now() - t0; const b = last(z.out);
    const r0 = { name, k: 0, stop: stopRec, boot: b && { ph: b.first.ph, jump: b.first.jump, econ: b.econ, f: b.f, w: b.w, lgd: b.lgd, why: b.first.why }, dF: b ? b.f - stopRec.f : null, dW: b ? b.w - stopRec.w : null, off: { stop: stopRec.econ - stopRec.w, boot: b ? b.econ - b.w : null } };
    // k 0 의 "하루 더" — 다음 창이 닫힐 때(다음 위상 끄기 전이면 그 자리에서)
    rows.push(r0); fs.writeFileSync(path.join(OUT, 'table.json'), JSON.stringify(rows, null, 1));
  }
  { const t0 = Date.now(), w0 = last(z.out).w; while (Date.now() - t0 < 1.6 * DAY) { const s = last(z.out); if (s && s.w >= w0 + 1 && !s.open && !s.jobs) break; await sleep(500); } }
  for (const r of rows.filter((x) => x.k === 0)) { const i0 = PH.findIndex((p) => p[0] === r.name), L = [].concat(...PH.map((_, j) => j >= i0 ? lines(path.join(OUT, 'base' + (j + 1) + '.jsonl')) : [])); const b = r.boot;
    const a = L.filter((s) => b && s.w >= b.w + 1 && !s.open && !s.jobs)[0] || null; r.after = a && { econ: a.econ, f: a.f, w: a.w, lgd: a.lgd }; r.off.after = a ? a.econ - a.w : null; r.ok = !!(b && a && r.off.boot === r.off.stop && r.off.after === r.off.stop); }
  z.c.kill('SIGKILL'); await z.x;
  await Promise.all(pend);
  rows.sort((a, b) => a.name.localeCompare(b.name) || a.k - b.k);
  fs.writeFileSync(path.join(OUT, 'table.json'), JSON.stringify(rows, null, 1));
  console.log('부팅 ' + nBoot);
  for (const r of rows) console.log([r.name, 'k' + r.k, '끈 위상 ' + (r.stop && r.stop.ph), '뜬 위상 ' + (r.boot && r.boot.ph), '뜀 ' + (r.boot && r.boot.jump), 'ΔF ' + r.dF, 'Δ창 ' + r.dW, '짝(econ−창) ' + JSON.stringify(r.off), r.ok ? '같음' : '★어긋남'].join(' · '));
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
