#!/usr/bin/env node
// (@regress 없음 — 계측 · T2367) 웹킷 화면이 가만히 있다 죽는 까닭 — T2362 soak 을 조건 하나씩 끄고 돌린다(제품 무변 · 페이지 안에서만 끈다).
//   쓰는 법: node soak.js <조건> [초=600] [엔진=webkit]      조건 = base · half(화면 640×400) · nomt(산 GL 끔) · nowater(물 GL 끔) · nosound(Web Audio 없음) · nobgm(배경 음악만 없음) · nogl(둘 다 끔)
//   · 10초마다 프레임 · 메모리 · 답이 12초 넘게 없으면 그 자리에서 화면 프로세스의 모든 스레드 자취(gdb)를 뜬다(러너에서만 · sudo).
//   · 죽으면 앞 50초의 콘솔 · 페이지 오류 · 브라우저 stderr · 기계 기록(dmesg)을 찍고, 코어가 있으면 그 자취도 뜬다.
//   마지막 줄 `== <조건> …` 이 답이다.
'use strict';
const path = require('path'), fs = require('fs'), os = require('os'); const { spawn, spawnSync } = require('child_process');
const ROOT = path.join(__dirname, '..', '..'), COND = process.argv[2] || 'base', SEC = +(process.argv[3] || 600), ENG = process.argv[4] || 'webkit';
const FB = require(path.join(ROOT, 'scripts', 'fixture-boot')), FX = require(path.join(ROOT, 'scripts', 'fixture-clock'));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)), T = fs.mkdtempSync(path.join(os.tmpdir(), 'soak-')), procs = [];
process.on('exit', () => { for (const p of procs) { try { p.kill('SIGKILL'); } catch (e) {} } });
const boot = (f, env) => { const p = spawn(process.execPath, [path.join(ROOT, f)], { cwd: ROOT, env: Object.assign({}, process.env, { DEBUG: '' }, env), stdio: ['ignore', 'pipe', 'pipe'] }); p.stdout.on('data', () => {}); p.stderr.on('data', () => {}); procs.push(p); return p; };
//   화면 프로세스 하나(가장 큰 것) — pid · RSS · 스레드 수 · 열린 파일 수
function web() {
  let best = null;
  for (const d of fs.readdirSync('/proc')) { if (!/^\d+$/.test(d)) continue; try { const n = fs.readFileSync(`/proc/${d}/comm`, 'utf8').trim(); if (!/WebProcess|headless/i.test(n)) continue;
    const s = fs.readFileSync(`/proc/${d}/status`, 'utf8'), rss = Math.round(+(/VmRSS:\s+(\d+)/.exec(s) || [0, 0])[1] / 1024), thr = +(/Threads:\s+(\d+)/.exec(s) || [0, 0])[1];
    let fd = -1, maps = -1; try { fd = fs.readdirSync(`/proc/${d}/fd`).length; } catch (e) {} try { maps = fs.readFileSync(`/proc/${d}/maps`, 'utf8').split('\n').length; } catch (e) {}
    if (!best || rss > best.rss) best = { pid: +d, name: n, rss, thr, fd, maps, vsz: Math.round(+(/VmSize:\s+(\d+)/.exec(s) || [0, 0])[1] / 1024) }; } catch (e) {} }
  return best;
}
const LOG = []; const note = (k, s) => { LOG.push([Date.now(), k, String(s).slice(0, 400)]); if (LOG.length > 4000) LOG.splice(0, 2000); };
//   브라우저 stderr — `DEBUG=pw:browser` 가 이 프로세스의 stderr 로 낸다
const _w = process.stderr.write.bind(process.stderr); process.stderr.write = (b, ...a) => { for (const l of String(b).split('\n')) if (l.trim()) note('브라우저', l); return process.env.SOAK_RAW ? _w(b, ...a) : true; };
const sh = (c, a, ms) => { const r = spawnSync(c, a, { encoding: 'utf8', timeout: ms || 120000, maxBuffer: 64e6 }); return (r.stdout || '') + (r.stderr || '') + (r.error ? String(r.error) : ''); };
const btOf = (args, tag) => { const o = sh('sudo', ['gdb', '-batch', '-nx', '-ex', 'set pagination off', '-ex', 'info signal', '-ex', 'bt 40', '-ex', 'thread apply all bt 14', ...args], 240000);
  const f = path.join(process.env.SOAK_OUT || T, tag + '.txt'); fs.writeFileSync(f, o); console.log(`--- 자취 ${tag}(앞 90줄 · 전부 ${f}) ---\n` + o.split('\n').filter((l) => /^#|^Thread|signal|SIG|Program term/.test(l)).slice(0, 90).map((l) => l.slice(0, 230)).join('\n')); };
async function report(dead, t0) {
  console.log('--- 죽기 앞 50초 ---'); for (const [t, k, s] of LOG.filter((x) => x[0] >= dead - 50000).slice(-60)) console.log(((t - t0) / 1000).toFixed(1) + '초', k, s);
  console.log('--- 기계 기록 ---\n' + sh('sudo', ['dmesg', '-T']).split('\n').filter((l) => /segfault|trap|oom|kill|WPE|WebKit|general protection/i.test(l)).slice(-12).join('\n'));
  if (process.env.SOAK_GDB) { await sleep(15000); const D = '/tmp/cores'; for (const f of (fs.existsSync(D) ? fs.readdirSync(D) : []).slice(0, 2)) { console.log('코어', f, sh('ls', ['-la', path.join(D, f)]).trim()); const exe = sh('bash', ['-c', `find ~/.cache/ms-playwright -name '*WebProcess' -type f | grep -i wpe | head -1`]).trim(); btOf([exe, path.join(D, f)], `죽음-${COND}`); } }
  }
let DEAD = null, T0 = Date.now();
(async () => {
  const c = boot('server/central.js', { PORT: '3010', DB_PATH: T + '/c.db', PUBLIC_HOST: 'localhost', ENABLED_ZONES: 'hanbando' }), cu = FB.waitUp(c, /central server up on/, { name: 'central' });
  const z = boot('server/zone.js', { PORT: '3020', ZONE_ID: 'hanbando', DB_PATH: T + '/z.db', CENTRAL_URL: 'http://localhost:3010', ENABLE_BANDITS: '0' }), zu = FB.waitUp(z, /zone server up on/, { name: 'zone', capMs: 400000 });
  if (!(await cu).ok || !(await zu).ok) throw new Error('기동 실패');
  const br = await require('playwright')[ENG].launch({ headless: true });
  const pg = await br.newPage({ viewport: COND === 'half' ? { width: 640, height: 400 } : { width: 1280, height: 800 } }); let dead = null;
  pg.on('crash', () => { dead = DEAD = dead || Date.now(); }); pg.on('pageerror', (e) => note('페이지 오류', e.message)); pg.on('console', (m) => note('콘솔 ' + m.type(), m.text()));
  //   물 GL 은 `premultipliedAlpha: true` · 산 GL 은 `false` 로 연다(10-r1-terrain `_waterInit` · 11-r1-mountain `_mt3GlInit`) — 못 열면 둘 다 제품의 옛 캔버스 길로 간다
  await pg.addInitScript((cond) => {
    window.__soakCtx = { water: 0, mt: 0, denied: 0 };
    const g = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (k, o) {
      if (/webgl/.test(k)) { const w = !!(o && o.premultipliedAlpha === true); if (cond === 'nogl' || (cond === 'nowater' && w) || (cond === 'nomt' && !w)) { window.__soakCtx.denied++; return null; } window.__soakCtx[w ? 'water' : 'mt']++; }
      return g.call(this, k, o);
    };
    if (cond === 'nosound') { delete window.AudioContext; delete window.webkitAudioContext; window.AudioContext = window.webkitAudioContext = undefined; }
  }, COND);
  await pg.goto('http://localhost:3010/', { waitUntil: 'domcontentloaded' }); await sleep(3000); if (COND === 'nobgm') await pg.evaluate(() => { window.DurangoBGM.create = () => { throw new Error('nobgm'); }; }); await (await pg.$('#enter')).click(); await FX.waitInWorld(pg); await FX.setClock(pg, { day: FX.anchorDays().summer, night: false });
  await pg.evaluate(() => { window.__fr = 0; const f = () => { window.__fr++; requestAnimationFrame(f); }; f(); });
  const t0 = Date.now(); let last = 0, hung = 0, w = null;
  while (Date.now() - t0 < SEC * 1000 && !dead) {
    await sleep(10000); w = web() || w; const at = () => Math.round((Date.now() - t0) / 1000) + '초'; let r = null;
    const q = pg.evaluate(() => ({ n: window.__fr, cv: window.__soakCtx, au: typeof _sfxCtx !== 'undefined' && _sfxCtx ? _sfxCtx.state : null })).catch((e) => { dead = dead || Date.now(); note('답', e.message); return null; });
    r = await Promise.race([q, sleep(12000).then(() => 'hang')]);
    if (r === 'hang' && !dead) { hung++; console.log(at(), '답 없음 12초', JSON.stringify(web())); if (hung <= 2 && w && process.env.SOAK_GDB) btOf(['-p', String(w.pid)], `멎음${hung}-${COND}`); r = await Promise.race([q, sleep(60000).then(() => null)]); }
    if (r && r !== 'hang') { console.log(at(), 'fps', ((r.n - last) / 10).toFixed(1), JSON.stringify(w), last ? '' : JSON.stringify(r)); last = r.n; } else console.log(at(), '답 못 받음');
  }
  const end = Date.now();
  if (dead) await report(dead, t0);
  const cnt = {}; for (const x of LOG) cnt[x[1]] = (cnt[x[1]] || 0) + 1;
  console.log(`== ${COND} ${ENG} ${dead ? '죽음 ' + Math.round((dead - t0) / 1000) + '초' : '안 죽음 ' + Math.round((end - t0) / 1000) + '초'} · 멎음 ${hung}번 · 글 ${JSON.stringify(cnt)}`);
  process.exit(0);
})().catch(async (e) => { if (DEAD) { await report(DEAD, T0); console.log(`== ${COND} ${ENG} 죽음 들어가는 중(${Math.round((DEAD - T0) / 1000)}초 · 기동부터)`); process.exit(0); } console.log('오류', e && e.stack, JSON.stringify(LOG.slice(-10))); process.exit(1); });
