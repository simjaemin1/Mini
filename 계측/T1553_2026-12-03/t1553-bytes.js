#!/usr/bin/env node
// (@regress 없음 — T1553 계측 · 러너 밖) 1-가 — 같은 DB 사본 · 같은 자리 · 같은 `hf` 를 실은 소켓의 welcome 글자를 트리마다 뜬다.
//   쓰는 법: node t1553-bytes.js --root <트리> --seed <db> --out <json> [--env '{"T1529_WELCOME_BOX":"0"}'] [--n 2]
//   소켓마다 다른 칸(pid · playerId · name · guestToken · worldClock)만 가리고 sha256 — 칸마다 해시도 낸다(다른 칸이 있으면 어느 칸인지).
'use strict';
const path = require('path'), fs = require('fs'), crypto = require('crypto'), { spawn } = require('child_process');
const A = process.argv.slice(2), arg = (k, d) => { const i = A.indexOf(k); return i >= 0 ? A[i + 1] : d; };
const ROOT = path.resolve(arg('--root')), SEED = arg('--seed'), OUT = arg('--out'), ENVX = JSON.parse(arg('--env', '{}')), N = +arg('--n', '2');
const FB = require(path.join(ROOT, 'scripts', 'fixture-boot'));
require(path.join(ROOT, 'scripts', 'lib-port')).hold(3010, 3020);
const WebSocket = require(path.join(ROOT, 'node_modules', 'ws'));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MASK = ['pid', 'playerId', 'name', 'guestToken', 'worldClock'];   // 소켓마다 · 순간마다 다른 칸
const VOL = ['weather', 'roads'];   // 같은 트리 두 번 띄워도 다른 칸(실측 — 날씨 = 부팅 때 시각 · 길 = 칸 순서) — 따로 해시(roads 는 칸을 정렬해 내용으로 견준다)
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');
const procs = [];
function sp(file, env) { const p = spawn(process.execPath, [path.join(ROOT, 'server', file)], { cwd: ROOT, env: Object.assign({}, process.env, env), stdio: ['ignore', 'pipe', 'pipe'] }); p._o = ''; p.stdout.on('data', (b) => { if (p._o.length < 4e6) p._o += b; }); p.stderr.on('data', (b) => { if (p._o.length < 4e6) p._o += b; }); procs.push(p); return p; }
(async () => {
  const out = { root: ROOT, env: ENVX, at: new Date().toISOString(), sockets: [] };
  const D = fs.mkdtempSync('/tmp/t1553b-'); fs.copyFileSync(SEED, path.join(D, 'w.db'));
  try {
    const c = sp('central.js', { PORT: '3010', DB_PATH: path.join(D, 'c.db'), PUBLIC_HOST: 'localhost', ENABLED_ZONES: 'hanbando' });
    if (!(await FB.waitUp(c, /central server up on/, { name: 'central' })).ok) throw new Error('central');
    for (const k of ['T1448_ROAD_GRID', 'T1493_ROAD_BOX', 'T1529_WELCOME_BOX', 'T1453_VIEW_SEND', 'T1163_WELCOME_SIG']) if (!(k in ENVX)) delete process.env[k];
    const z = sp('zone.js', Object.assign({ PORT: '3020', ZONE_ID: 'hanbando', DB_PATH: path.join(D, 'w.db'), CENTRAL_URL: 'http://localhost:3010', PUBLIC_HOST: 'localhost', ENABLE_VILLAGES: '1', ENABLE_BANDITS: '0' }, ENVX));
    const up = await FB.waitUp(z, /zone server up on/, { name: 'zone', capMs: 400000 }); if (!up.ok) throw new Error('zone ' + up.why);
    out.boot = (z._o.match(/\[T1448\][^\n]*/) || [''])[0]; out.t1529Log = (z._o.match(/\[T1529\][^\n]*/g) || []).slice(0, 2);
    await sleep(20000);
    const all = JSON.parse(fs.readFileSync(path.join(ROOT, 'server', 'hanbando-terrain.json'), 'utf8'));
    try { require(path.join(ROOT, 'server', 'region-profiles')).restoreBakeOff(all); } catch (e) {}
    const sig = require(path.join(ROOT, 'public', 'terrain-sig.js')).terrainSig(all.hanbando); out.hf = sig;
    const open = (q) => new Promise((res) => { const ws = new WebSocket('ws://127.0.0.1:3020/?' + q, { perMessageDeflate: false }); ws.on('message', (d) => { const s = String(d); let m; try { m = JSON.parse(s); } catch (e) { return; } if (m.type === 'welcome' && !ws._w) { ws._w = 1; res({ ws, s, m }); } }); ws.on('error', () => {}); });
    const socks = []; for (let i = 0; i < N; i++) { socks.push(await open('name=t1553b&color=%23aa5533&hf=' + encodeURIComponent(sig))); }
    for (const S of socks) {
      const m = JSON.parse(S.s), per = {}; for (const k of Object.keys(m)) per[k] = sha(JSON.stringify(m[k]));
      const rd = m.roads || []; const tri = []; for (let i = 0; i + 2 < rd.length; i += 3) tri.push(rd[i] + ',' + rd[i + 1] + ',' + rd[i + 2]); tri.sort();
      const roadsCanon = sha(tri.join(';')), weather = JSON.stringify(m.weather);
      for (const k of MASK) delete m[k];
      const masked = JSON.stringify(m); for (const k of VOL) delete m[k];
      const masked2 = JSON.stringify(m);
      out.sockets.push({ chars: S.s.length, hfHit: S.m.hfHit === 1, ht: !!S.m.hardcodedTerrain, maskedChars: masked.length, sha256: sha(masked), sha256NoVol: sha(masked2), noVolChars: masked2.length, roadsN: tri.length, roadsCanon, weather: weather && weather.slice(0, 200), keys: Object.keys(m).length, per });
    }
    for (const S of socks) try { S.ws.close(); } catch (e) {}
  } catch (e) { out.err = String(e && e.stack || e).slice(0, 600); }
  for (const p of procs) try { p.kill('SIGKILL'); } catch (e) {}
  try { fs.rmSync(D, { recursive: true, force: true }); } catch (e) {}
  fs.writeFileSync(OUT, JSON.stringify(out, null, 1));
  console.log(JSON.stringify({ err: out.err, env: ENVX, sockets: out.sockets.map((s) => [s.chars, s.hfHit, s.sha256NoVol.slice(0, 16), s.roadsCanon.slice(0, 12), s.roadsN]) }));
  process.exit(0);
})();
