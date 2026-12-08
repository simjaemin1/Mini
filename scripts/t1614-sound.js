#!/usr/bin/env node
// (@regress 없음 — 러너 밖 · T1614 청취본)
// === scripts/t1614-sound.js — 청취본 둘(눈 위 걸음 · 겨울 들 소리) [T1614 2026-12-04] =========
// 하네스가 아니다. 게임의 **실제 오디오 그래프**를 녹음한다: 헤드리스 크롬에서 `AudioNode.connect(destination)` 를 가로채
//   같은 신호를 ScriptProcessor 로 한 벌 더 받아 PCM 으로 모은다(게임 코드 0줄 수정 · 음악 슬라이더는 0 — 효과음·환경음만).
// 손잡이 셋 켠 존(T487_SNOW · T500_WINTER_FX · T492_SEASON_AMB=on) · 날씨 시드 1020 · 눈 쌓인 겨울 아침(날 655) 낮.
// 쓰는 법: node scripts/t1614-sound.js <outDir>      (ATTACH=1 이면 /tmp/t1614-z.db 존에 붙는다)
'use strict';
process.env.WEATHER_SEED = '1020';
const ATTACH = !!process.env.ATTACH;
if (require.main === module && !ATTACH) require('./lib-port').hold(3010, 3020);
const path = require('path');
const fs = require('fs');
const { spawn, spawnSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
const FB = require('./fixture-boot');
const FX = require('./fixture-clock');
const OUTD = path.resolve(process.argv[2] || '/tmp/t1614-snd');
fs.mkdirSync(OUTD, { recursive: true });
const CPORT = 3010, ZPORT = 3020;
const ZDB = ATTACH ? '/tmp/t1614-z.db' : `/tmp/t1614-sz-${process.pid}.db`, CDB = `/tmp/t1614-sc-${process.pid}.db`;
const PHF = ATTACH ? '/tmp/t1614-phase.txt' : `/tmp/t1614-sphase-${process.pid}.txt`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const procs = [];
const boot = (f, env) => { const p = spawn('node', [f], { cwd: ROOT, env: { ...process.env, ...env }, stdio: ['ignore', 'pipe', 'pipe'] }); procs.push(p); return p; };
const shutdown = () => { for (const p of procs) { try { p.kill('SIGKILL'); } catch (e) { } }
  if (!ATTACH) for (const f of [ZDB, CDB]) for (const s of ['', '-wal', '-shm']) { try { fs.unlinkSync(f + s); } catch (e) { } } };
process.on('exit', shutdown);
const DAY = 655, SECS = +process.env.SECS || 18;
const WRAP = `/tmp/zone-wrap-t1614s-${process.pid}.js`;

const TAP = () => {   // 페이지 안 — AudioContext 마다 출력 한 벌을 더 받는다
  const AC = window.AudioContext || window.webkitAudioContext;
  window.__rec = { on: false, L: [], R: [], rate: 0, ctxs: 0 };
  window.__rec.starts = [];
  const os = AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start = function (...a) {   // 단발 소리 목록(어느 길이의 소리가 몇 번 났나 — 걸음이 실제로 났는지 재는 증인)
    try { if (window.__rec.on && this.buffer && !this.loop) window.__rec.starts.push(+this.buffer.duration.toFixed(2)); } catch (e) { }
    return os.apply(this, a);
  };
  const oc = AudioNode.prototype.connect;
  AudioNode.prototype.connect = function (dst, ...r) {
    const res = oc.call(this, dst, ...r);
    try { const c = this.context; if (dst === c.destination && c.__tap && this !== c.__mute) oc.call(this, c.__tap); } catch (e) { }
    return res;
  };
  class Tapped extends AC {
    constructor(...a) {
      super(...a);
      window.__rec.rate = this.sampleRate; window.__rec.ctxs++;
      const sp = this.createScriptProcessor(4096, 2, 2), mute = this.createGain();
      mute.gain.value = 0; this.__tap = sp; this.__mute = mute;
      sp.onaudioprocess = (e) => { if (!window.__rec.on) return; window.__rec.L.push(new Float32Array(e.inputBuffer.getChannelData(0))); window.__rec.R.push(new Float32Array(e.inputBuffer.getChannelData(1))); };
      sp.connect(mute); mute.connect(this.destination);
    }
  }
  window.AudioContext = Tapped; window.webkitAudioContext = Tapped;
};

(async () => {
  if (!ATTACH) {
    fs.writeFileSync(PHF, '0.1');
    fs.writeFileSync(WRAP, `const path=require('path');const fs=require('fs');const ROOT=${JSON.stringify(ROOT)};
const cfg=require(path.join(ROOT,'server','zone-config'));
const d=86400000; cfg.WORLD.dayLengthMs=d; cfg.WORLD.worldEpoch=Date.now()-Math.round(d*0.1);
require(path.join(ROOT,'server','zone.js'));`);
    const c = boot('server/central.js', { PORT: String(CPORT), DB_PATH: CDB, PUBLIC_HOST: 'localhost', ENABLED_ZONES: 'hanbando' });
    await FB.waitUp(c, /central server up on/, { name: 'central' });
    const z = boot(WRAP, { PORT: String(ZPORT), ZONE_ID: 'hanbando', DB_PATH: ZDB, CENTRAL_URL: `http://localhost:${CPORT}`, VILLAGE_MAX: '3',
      ENABLE_BANDITS: '0', ENABLE_ROADS: '0', ENABLE_WILDLIFE: '0', E2E_GIVE: '1', CHAR_SPRITE: 'on', T487_SNOW: '1', T500_WINTER_FX: '1', T492_SEASON_AMB: 'on' });
    const zu = await FB.waitUp(z, /zone server up on/, { name: 'zone', capMs: 300000 });
    if (!zu.ok) process.exit(2);
  }
  const { rows } = await FX.waitVillages(ZDB);
  const V = rows[0];
  const { chromium } = require('playwright');
  const browser = await chromium.launch({ headless: true, args: ['--autoplay-policy=no-user-gesture-required'] });
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 720 } })).newPage();
  const errs = []; page.on('pageerror', (e) => errs.push(String(e.message).slice(0, 160)));
  await page.addInitScript(TAP);
  const enter = async () => {
    await page.goto(`http://localhost:${CPORT}/`);
    await page.waitForFunction(() => { const b = document.getElementById('enter'); return !!(b && b.onclick && !b.disabled); }, { timeout: 90000 }).catch(() => {});
    try { const b = await page.$('#enter'); if (b) await b.click(); } catch (e) { }
    return (await FX.waitInWorld(page)).ok;
  };
  const tele = (x, y) => page.evaluate(([a, b]) => window.__sendPrimary({ type: 'teleport_debug', x: a, y: b }), [x, y]);
  await enter(); await FX.setClock(page, { day: DAY, night: false }); await enter(); await FX.setClock(page, { day: DAY, night: false });
  const info = await page.evaluate(() => ({ wx: window.__wx(), seasonAmb: typeof uiCfg !== 'undefined' ? uiCfg.seasonAmb : 'n/a', ctx: window.__rec.ctxs, rate: window.__rec.rate }));
  console.log(JSON.stringify({ day: DAY, wx: { tempC: info.wx.tempC, snow: info.wx.snow, wind: info.wx.wind, precip: info.wx.precip }, seasonAmb: info.seasonAmb, ctxs: info.ctx, rate: info.rate }));
  // 음악 0 · 전체 100 — 소리 칸(Shift+Y)의 슬라이더(게임 자신의 칸)로 맞춘다
  await page.mouse.click(640, 120).catch(() => {});
  await page.keyboard.down('Shift'); await page.keyboard.press('KeyY'); await page.keyboard.up('Shift');
  await sleep(500);
  const vol = await page.evaluate(() => {
    const set = (k, v) => { const r = document.querySelector(`[data-avol="${k}"]`); if (!r) return null; r.value = String(v); r.dispatchEvent(new Event('input', { bubbles: true })); return r.value; };
    return { master: set('master', 100), sfx: set('sfx', 100), music: set('music', 0) };
  });
  await page.keyboard.down('Shift'); await page.keyboard.press('KeyY'); await page.keyboard.up('Shift');
  console.log('볼륨 칸', JSON.stringify(vol));
  async function record(name, doWhat) {
    await page.evaluate(() => { window.__rec.L = []; window.__rec.R = []; window.__rec.on = true; });
    const t0 = Date.now();
    await doWhat();
    while (Date.now() - t0 < SECS * 1000) await sleep(100);
    const b64 = await page.evaluate(() => {
      window.__rec.on = false;
      const n = window.__rec.L.reduce((a, c) => a + c.length, 0), out = new Int16Array(n * 2);
      let o = 0;
      for (let i = 0; i < window.__rec.L.length; i++) { const L = window.__rec.L[i], R = window.__rec.R[i]; for (let j = 0; j < L.length; j++) { out[o++] = Math.max(-1, Math.min(1, L[j])) * 32767; out[o++] = Math.max(-1, Math.min(1, R[j])) * 32767; } }
      let s = ''; const u = new Uint8Array(out.buffer); const CH = 0x8000;
      for (let i = 0; i < u.length; i += CH) s += String.fromCharCode.apply(null, u.subarray(i, i + CH));
      return btoa(s);
    });
    const rate = await page.evaluate(() => window.__rec.rate);
    const starts = await page.evaluate(() => { const o = {}; for (const d of window.__rec.starts) o[d] = (o[d] || 0) + 1; return o; });
    console.log('단발 소리(길이 s: 횟수)', name, JSON.stringify(starts));
    const raw = path.join(OUTD, name + '.raw'); fs.writeFileSync(raw, Buffer.from(b64, 'base64'));
    const wav = path.join(OUTD, name + '.wav'), m4a = path.join(OUTD, name + '.m4a');
    spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 's16le', '-ar', String(rate), '-ac', '2', '-i', raw, '-t', String(SECS), wav]);
    spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', wav, '-c:a', 'aac', '-b:a', '96k', '-movflags', '+faststart', m4a]);
    fs.unlinkSync(raw);
    const vd = spawnSync('ffmpeg', ['-i', wav, '-af', 'volumedetect', '-f', 'null', '-'], { encoding: 'utf8' }).stderr;
    const g = (k) => ((vd.match(new RegExp(k + ': (-?[0-9.]+) dB')) || [])[1]);
    console.log(JSON.stringify({ name, rate, sec: SECS, mean_dB: g('mean_volume'), max_dB: g('max_volume'), wavKB: Math.round(fs.statSync(wav).size / 1024), m4aKB: Math.round(fs.statSync(m4a).size / 1024) }));
  }
  const V0 = [V.cx * 32 + 16, V.cy * 32 + 16];
  // ① 눈 위 걸음 — 마을 남쪽 풀밭(바깥 · 물 아님)에서 키로 걷는다
  await tele(V0[0], V0[1] + 280); await sleep(5000);
  await page.mouse.click(640, 120).catch(() => {});
  await record('눈위-걸음', async () => {
    const route = [['KeyD', 3000], ['KeyS', 3000], ['KeyA', 3000], ['KeyW', 3000], ['KeyD', 3000], ['KeyS', 3000]];
    (async () => { for (const [k, ms] of route) { await page.keyboard.down(k); await sleep(ms); await page.keyboard.up(k); } })();
  });
  // ② 겨울 들 소리 — 마을 밖 들판(남쪽 멀리)에 가만히 선다(낮 · 눈 덮인 땅의 바람 · 계절 새는 겨울 낮 0)
  await tele(V0[0] + 100, V0[1] + 700); await sleep(8000);
  await record('겨울-들소리', async () => { });
  fs.writeFileSync(path.join(OUTD, '_sound-log.json'), JSON.stringify({ info, vol, errs }));
  console.log('pageerror', errs.length, errs[0] || '');
  await browser.close(); shutdown(); try { fs.unlinkSync(WRAP); } catch (e) { }
  process.exit(0);
})().catch((e) => { console.error(e); shutdown(); process.exit(1); });
