#!/usr/bin/env node
// T2407 ① — 가려낸 광석의 숨은 장부(`oreCarry`)가 끊김 · 존 재시작 · 중앙까지 재시작에 남나. 진짜 central + 진짜 zone 에 원시 소켓으로 붙는다.
//   node --experimental-sqlite persist.js   (표 = 마크다운 줄 · 두 광물 · 몸은 E2E 문으로 원석 kg 만 쥐여 주고 가려내기는 제품 `sort_ore`)
'use strict';
const path = require('path'), fs = require('fs'), os = require('os'), { spawn } = require('child_process');
const ROOT = path.join(__dirname, '..', '..'); const WS = require(path.join(ROOT, 'node_modules', 'ws'));
const FB = require(path.join(ROOT, 'scripts', 'fixture-boot'));
const [CP, ZP] = (() => { const b = require(path.join(ROOT, 'scripts', 'lib-port')).ports(2, 34600); return [b, b + 1]; })();
const D = fs.mkdtempSync(path.join(os.tmpdir(), 't2407p-')); const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const procs = new Set(); process.on('exit', () => { for (const p of procs) try { p.kill('SIGKILL'); } catch (e) {} });
const boot = async (file, env, re) => { const p = spawn(process.execPath, ['--experimental-sqlite', path.join(ROOT, 'server', file)], { cwd: ROOT, env: Object.assign({}, process.env, env), stdio: ['ignore', 'pipe', 'pipe'] }); procs.add(p); p.on('exit', () => procs.delete(p)); const u = await FB.waitUp(p, re, { name: file, capMs: 300000 }); if (!u.ok) throw new Error(u.why); return p; };
const central = () => boot('central.js', { PORT: String(CP), DB_PATH: `${D}/c.db`, PUBLIC_HOST: 'localhost', ENABLED_ZONES: 'hanbando' }, /central server up on/);
const zone = () => boot('zone.js', { PORT: String(ZP), ZONE_ID: 'hanbando', DB_PATH: `${D}/z.db`, E2E_GIVE: '1', CENTRAL_URL: `http://localhost:${CP}`, CENTRAL_PORT: String(CP), ENABLE_VILLAGES: '0', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0' }, /zone server up on/);
const stop = (p, sig) => new Promise((r) => { p.on('exit', r); p.kill(sig); setTimeout(() => { try { p.kill('SIGKILL'); } catch (e) {} }, 20000).unref(); });
function join(tok) { return new Promise((res, rej) => { const s = { notes: [], ore: null }; const ws = s.ws = new WS(`ws://localhost:${ZP}` + (tok ? `?guest_token=${encodeURIComponent(tok)}` : '')); ws.on('error', rej);
  const g = (m) => { const c = m.carry || (m.gauges && m.gauges.carry); if (c && c.orePart) s.ore = c.orePart; };
  ws.on('message', (d) => { let m; try { m = JSON.parse(d); } catch (e) { return; } g(m); if (m.type === 'notice') s.notes.push(m.text); if (m.type === 'welcome') { s.tok = m.guestToken || tok; res(s); } }); }); }
const send = (s, o) => s.ws.send(JSON.stringify(o));
const see = async (s) => { for (let i = 0; i < 80 && !s.ore; i++) await sleep(100); return s.ore ? s.ore.map((o) => `${o.ko} ${o.kg}`).join(' · ') : '(없음)'; };
(async () => {
  let c = await central(), z = await zone(); let a = await join();
  send(a, { type: '__e2e_body', oreLedger: { copper: 3.07, silver: 1.2, stone: 4 } }); send(a, { type: '__e2e_give', items: { ore_chunk: 8 } }); await sleep(600);
  send(a, { type: 'sort_ore' }); a.ore = null; await sleep(700); const was = await see(a); if (was === '(없음)') throw new Error('상황이 안 섰다 ' + a.notes.join('|'));
  console.log('알림:', a.notes.filter((t) => /흙/.test(t)).join(' | ')); console.log('| 끊는 꼴 | 앞 | 다시 든 뒤 |\n|---|---|---|'); let bad = 0;
  const row = async (n, f) => { await f(); const b = await join(a.tok); b.ore = null; const v = await see(b); if (v !== was) bad++; console.log(`| ${n} | ${was} | ${v}${v === was ? '' : ' ✗'} |`); a = b; };
  await row('소켓만 끊고 곧바로 다시 듦', async () => { a.ws.terminate(); });
  await row('끊고 20초 뒤 다시 듦', async () => { a.ws.terminate(); await sleep(20000); });
  await row('존을 곱게 끄고(SIGTERM) 다시 켬', async () => { await stop(z, 'SIGTERM'); z = await zone(); });
  await row('존이 죽음(SIGKILL) · 다시 켬', async () => { await stop(z, 'SIGKILL'); z = await zone(); });
  await row('존 · 중앙 둘 다 죽음 · 다시 켬', async () => { await stop(z, 'SIGKILL'); await stop(c, 'SIGKILL'); c = await central(); z = await zone(); });
  console.log(bad ? `✗ 잃음 ${bad}` : '○ 다섯 꼴 다 남음'); process.exit(bad || was === '(없음)' ? 1 : 0);
})().catch((e) => { console.log('✗', e && e.stack || e); process.exit(2); });
