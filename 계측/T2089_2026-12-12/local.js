// 로컬 꼴 판(README 줄 그대로 `ENABLED_ZONES="hanbando" npm start`) — node local.js <트리> <태그> [<세계 w.db>] · env LOC_ENV(JSON 더함) · LOC_HOLD(초 · 지문 뒤 더 기다림)
const path = require('path'), fs = require('fs'), { spawn, execSync } = require('child_process');
const ROOT = path.resolve(process.argv[2]), TAG = process.argv[3], SRC = process.argv[4] || null;
const OUT = '/root/t2089/loc'; fs.mkdirSync(OUT, { recursive: true });
const WS = require(path.join(ROOT, 'node_modules', 'ws'));
const { ZONES } = require(path.join(ROOT, 'server', 'zone-config'));
const zP = ZONES.hanbando.port;
for (const f of ['world-hanbando.db', 'central.db']) for (const s of ['', '-wal', '-shm', '-journal']) { try { fs.unlinkSync(path.join(ROOT, f + s)); } catch (e) {} }
if (SRC) for (const s of ['', '-wal', '-shm']) { if (fs.existsSync(SRC + s)) fs.copyFileSync(SRC + s, path.join(ROOT, 'world-hanbando.db' + s)); }
const base = Object.assign({}, process.env); for (const k of Object.keys(base)) if (/^(T\d|VILLAGE_|NODE_OPTIONS|ENABLE_|DB_PATH|PORT$|ZONE_ID)/.test(k)) delete base[k];
const fpOut = `${OUT}/cur.fp.jsonl`;   // 판마다 같은 자리(이 값은 실린 훅이 읽는 env 라 시딩 표 열쇠에 든다)
try { fs.unlinkSync(fpOut); } catch (e) {} try { fs.unlinkSync(fpOut); } catch (e) {}
const env = Object.assign(base, { ENABLED_ZONES: 'hanbando', FP_OUT: fpOut, NODE_OPTIONS: (process.env.LOC_NODEOPT || '') + ' ' + (process.env.LOC_NOFP ? '' : '--require /root/t2069/fp-hook.cjs') + (process.env.LOC_HOOK ? ' --require ' + process.env.LOC_HOOK : '') + '' }, JSON.parse(process.env.LOC_ENV || '{}'));
const t0 = Date.now(); const s = () => +((Date.now() - t0) / 1000).toFixed(2);
const lg = fs.createWriteStream(`${OUT}/${TAG}.log`);
const p = spawn('npm', ['start'], { cwd: ROOT, env, stdio: ['ignore', 'pipe', 'pipe'], detached: true });
p.stdout.on('data', (b) => lg.write(b)); p.stderr.on('data', (b) => lg.write(b));
let dead = false; p.on('exit', (c) => { dead = true; lg.write(`\n[exit ${c}]\n`); });
const kill = () => { try { process.kill(-p.pid, 'SIGKILL'); } catch (e) {} };
process.on('exit', kill);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  let welcome = null, health = null;
  while (s() < 900 && !welcome && !dead) {
    if (!health) { try { const r = await fetch(`http://localhost:${zP}/health`, { signal: AbortSignal.timeout(2000) }); if (r.ok) health = s(); } catch (e) {} if (!health) { await sleep(300); continue; } }
    const m = await new Promise((res) => { let done = false; const w = new WS(`ws://localhost:${zP}`); const tt = setTimeout(() => { if (!done) { done = true; try { w.terminate(); } catch (e) {} res(null); } }, 60000);
      w.on('message', (d) => { let x; try { x = JSON.parse(d.toString()); } catch (e) { return; } if (x.type === 'welcome' && !done) { done = true; clearTimeout(tt); try { w.close(); } catch (e) {} res(x); } });
      w.on('error', () => { if (!done) { done = true; clearTimeout(tt); res(null); } }); });
    if (m) welcome = s(); else await sleep(300);
  }
  const hold = +(process.env.LOC_HOLD || 0);
  const need = process.env.LOC_NOFP ? 0 : (hold ? 2 : 1); const tW = Date.now();
  while (Date.now() - tW < (hold + 60) * 1000) { let n = 0; try { n = fs.readFileSync(fpOut, 'utf8').split('\n').filter(Boolean).length; } catch (e) {} if (n >= need) break; await sleep(500); }
  let fpL = []; try { fpL = fs.readFileSync(fpOut, 'utf8').split('\n').filter(Boolean).map(JSON.parse); } catch (e) {}
  const res = { tag: TAG, src: SRC, t0abs: t0, health, welcome, fp: fpL, dead };
  fs.writeFileSync(`${OUT}/${TAG}.json`, JSON.stringify(res, null, 1)); console.log('RESULT', JSON.stringify({ tag: TAG, health, welcome, fp: fpL.map((r) => [r.tag, r.n, r.vs && r.vs.slice(0, 8), r.econ && r.econ.slice(0, 8), r.day, r.err]) }));
  kill(); process.exit(0);
})();
