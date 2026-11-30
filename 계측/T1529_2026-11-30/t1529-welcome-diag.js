#!/usr/bin/env node
// (@regress 없음 — T1529 계측 · 러너 밖) 접속 첫 묶음(welcome) 진단 — 칸마다 바이트 · 그 칸을 클라가 어디에 쓰나(표는 보고 §2)
//   존(hanbando · 마을 켬 · 도적 끔)을 DB 사본으로 띄우고 날 소켓으로 welcome 을 받아 칸별 바이트(큰 차례 전부) · 압축 어림(zlib raw deflate) ·
//   큰 칸의 속(지형 절 칸 · 건물 둘레 안/밖 · 마을 영토 마을마다 · 짐승 둘레 안/밖)을 적는다.
//   쓰는 법: node 계측/T1529_2026-11-30/t1529-welcome-diag.js --db <world.db> --out <json> [--env K=V,K=V] [--n 3] [--q a=1&b=2] [--hf] [--root <제품 트리>]
//     --hf = 로비 `/terrain.json` 을 가진 클라처럼 접속 주소에 이 존 절 서명(`public/terrain-sig.js` · 존 `_t1163FileSig` 와 같은 길)을 싣는다
//     --root = 서버를 띄울 레포 트리(앞 판 — main 워크트리 · 기본 = 이 트리)
'use strict';
const path = require('path'), fs = require('fs'), zlib = require('zlib'), { spawn } = require('child_process');
const _A0 = process.argv.slice(2), _ri = _A0.indexOf('--root');
const ROOT = _ri >= 0 ? path.resolve(_A0[_ri + 1]) : path.join(__dirname, '..', '..');
const PB = require(path.join(ROOT, 'scripts', 'lib-port')).ports(2), CP = PB, ZP = PB + 1;
const WebSocket = require(path.join(ROOT, 'node_modules', 'ws'));
const FB = require(path.join(ROOT, 'scripts', 'fixture-boot'));
const A = process.argv.slice(2), arg = (k, d) => { const i = A.indexOf(k); return i >= 0 ? A[i + 1] : d; };
const SRC = arg('--db', ''), OUT = arg('--out', ''), N = +arg('--n', '3');
let Q = arg('--q', '');
if (A.includes('--hf')) { const all = JSON.parse(fs.readFileSync(path.join(ROOT, 'server', 'hanbando-terrain.json'), 'utf8')); try { require(path.join(ROOT, 'server', 'region-profiles')).restoreBakeOff(all); } catch (e) {}
  Q = (Q ? Q + '&' : '') + 'hf=' + encodeURIComponent(require(path.join(ROOT, 'public', 'terrain-sig.js')).terrainSig(all.hanbando)); }
const ENV = {}; for (const kv of (arg('--env', '') || '').split(',').filter(Boolean)) { const i = kv.indexOf('='); ENV[kv.slice(0, i)] = kv.slice(i + 1); }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const procs = [];
function sp(file, env) { const p = spawn(process.execPath, [path.join(ROOT, 'server', file)], { cwd: ROOT, env: Object.assign({}, process.env, env), stdio: ['ignore', 'pipe', 'pipe'] }); p._o = ''; p.stdout.on('data', (b) => { if (p._o.length < 4e6) p._o += b; }); p.stderr.on('data', (b) => { if (p._o.length < 4e6) p._o += b; }); procs.push(p); return p; }
const B = (v) => Buffer.byteLength(JSON.stringify(v) || '');
(async () => {
  const out = { db: path.basename(SRC), env: ENV, q: Q.replace(/hf=[^&]+/, 'hf=…'), root: ROOT, at: new Date().toISOString() };
  try {
    const D = fs.mkdtempSync('/tmp/t1529wd-'); fs.copyFileSync(SRC, path.join(D, 'w.db'));
    const c = sp('central.js', { PORT: String(CP), DB_PATH: path.join(D, 'c.db'), PUBLIC_HOST: 'localhost', ENABLED_ZONES: 'hanbando' });
    if (!(await FB.waitUp(c, /central server up on/, { name: 'central' })).ok) throw new Error('central');
    const t0 = Date.now();
    for (const k of ['T1448_ROAD_GRID', 'T1493_ROAD_BOX', 'T1529_WELCOME_BOX', 'T1453_VIEW_SEND', 'T1163_WELCOME_SIG']) if (!(k in ENV)) delete process.env[k];   // 팔이 준 손잡이만(나머지 = 그 트리 기본)
    const z = sp('zone.js', Object.assign({ PORT: String(ZP), ZONE_ID: 'hanbando', DB_PATH: path.join(D, 'w.db'), CENTRAL_URL: `http://localhost:${CP}`, PUBLIC_HOST: 'localhost', ENABLE_VILLAGES: '1', ENABLE_BANDITS: '0' }, ENV));
    if (!(await FB.waitUp(z, /zone server up on/, { name: 'zone', capMs: 600000 })).ok) throw new Error('zone ' + z._o.slice(-800));
    out.bootMs = Date.now() - t0; out.bootLog = (z._o.match(/\[T1448\][^\n]*/g) || []).slice(0, 3);
    await sleep(20000);
    out.welcome = [];
    for (let n = 0; n < N; n++) {
      const t1 = Date.now();
      const r = await new Promise((res) => {
        const ws = new WebSocket(`ws://127.0.0.1:${ZP}/?name=t1529d${n}&color=%23aa5533${Q ? '&' + Q : ''}`, { perMessageDeflate: false });
        const to = setTimeout(() => { try { ws.close(); } catch (e) {} res(null); }, 120000);
        ws.on('message', (d) => { const s = String(d); if (!s.startsWith('{"type":"welcome"')) return; clearTimeout(to);
          const m = JSON.parse(s), me = { x: m.x, y: m.y };
          const keys = Object.keys(m).map((k) => [k, B(m[k]), zlib.deflateRawSync(Buffer.from(JSON.stringify(m[k]) || '')).length]).sort((a, b) => b[1] - a[1]);
          const sub = {};
          if (m.hardcodedTerrain && typeof m.hardcodedTerrain === 'object') sub.hardcodedTerrain = Object.keys(m.hardcodedTerrain).map((k) => [k, B(m.hardcodedTerrain[k]), Array.isArray(m.hardcodedTerrain[k]) ? m.hardcodedTerrain[k].length : null]).sort((a, b) => b[1] - a[1]);
          res({ ms: Date.now() - t1, bytes: Buffer.byteLength(s), wire: zlib.deflateRawSync(Buffer.from(s)).length, pos: [m.x, m.y], keyN: keys.length, keys, sub,
            counts: { buildings: (m.buildings || []).length, mobs: (m.mobs || []).length, resources: (m.resources || []).length, simVillages: (m.simVillages || []).length, roads: m.roads ? m.roads.length / 3 : 0, groundItems: (m.groundItems || []).length, rooms: (m.rooms || []).length } });
          ws.close(); });
        ws.on('error', () => { clearTimeout(to); res(null); });
      });
      if (r) out.welcome.push(r); await sleep(800);
    }
  } catch (e) { out.err = String(e && e.stack || e).slice(0, 900); }
  for (const p of procs) { try { p.kill('SIGKILL'); } catch (e) {} }
  if (OUT) fs.writeFileSync(OUT, JSON.stringify(out, null, 1));
  const w = out.welcome && out.welcome[0];
  console.log(JSON.stringify({ err: out.err, bootMs: out.bootMs, bytes: w && w.bytes, wire: w && w.wire, top: w && w.keys.slice(0, 14).map((k) => k[0] + ':' + (k[1] / 1024).toFixed(1)) }));
  process.exit(0);
})();
