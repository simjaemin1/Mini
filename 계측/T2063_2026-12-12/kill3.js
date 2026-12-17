#!/usr/bin/env node
// T2063 덧붙임(제품 무변 · 러너 밖): SIGKILL 을 세 때에 넣고 다시 부팅 → 오류 줄 · 사람 수 · 곳간 합.
//   때: t731 = 날 마감 창(`state._t731`)이 열리고 3초 뒤 · svm = 종료 저장(SIGTERM 60초)의 `saveVillagesAndMeta` 트랜잭션 한가운데(행 · 메타 다 쓰고 COMMIT 앞) · boot10 = listen 뒤 10초.
//   차례: a 부팅 90초 → SIGTERM(종료 저장) / b 다시 부팅 · 그 때에 SIGKILL(최대 15분) / c 다시 부팅 150초 → SIGTERM.
// 쓰는 법: node 계측/T2063_2026-12-12/kill3.js <출력 폴더> [t731,svm,boot10]
'use strict';
const path = require('path'), fs = require('fs'), { spawn } = require('child_process');
const ROOT = path.join(__dirname, '..', '..'), OUT = path.resolve(process.argv[2]), MODES = (process.argv[3] || 't731,svm,boot10').split(',');
fs.mkdirSync(OUT, { recursive: true });
const HOOK = path.join(OUT, 'hook.js');
const ZF = path.join(ROOT, 'server', 'zone.js'), VF = path.join(ROOT, 'server', 'villages.js'), DF = path.join(ROOT, 'server', 'zone-local-db.js');
fs.writeFileSync(HOOK, `'use strict';
const M = require('module'), path = require('path'), oc = M.prototype._compile, K = process.env.T2063_KILL;
const die = (why) => { console.log('T2063K kill ' + why + ' ' + new Date().toISOString()); process.kill(process.pid, 'SIGKILL'); };
global.__t2063die = die;
M.prototype._compile = function (s, f) {
  const rep = (a, b) => { const n = s.split(a).length - 1; console.log('T2063K site ' + path.basename(f) + ' n=' + n); s = s.replace(a, b); };
  if (K === 'boot10' && f === ${JSON.stringify(ZF)}) rep('server.listen(PORT, () => {', 'server.listen(PORT, () => { setTimeout(() => global.__t2063die("boot10"), 10000);');
  if (K === 't731' && f === ${JSON.stringify(VF)}) { const a = 'W = state._t731 = { D, list: L,'; rep(a, 'setTimeout(() => global.__t2063die("t731 open " + (state._t731 ? "열림" : "닫힘")), 3000); ' + a); }
  if (K === 'svm' && f === ${JSON.stringify(DF)}) rep("    if (metaJson != null) stmtUpsertWorldMeta.run(zone, metaJson, day | 0, Date.now());\\n    db.exec('COMMIT');", "    if (metaJson != null) stmtUpsertWorldMeta.run(zone, metaJson, day | 0, Date.now());\\n    global.__t2063die('svm rows ' + rows.length);\\n    db.exec('COMMIT');");
  return oc.call(this, s, f);
};
`);
const env = (DB, port, extra) => Object.assign({}, process.env, { ZONE_ID: 'hanbando', PORT: String(port), DB_PATH: DB, ENABLE_VILLAGES: '1', VILLAGE_MAX: '6', CENTRAL_URL: 'http://127.0.0.1:1', CENTRAL_SECRET: 't2063',
  T315_MAPBEDS: '0', VILLAGE_NPC_CAP: '1', T640_BOOT_SLICE: '0', ENABLE_WILDLIFE: '0', VILLAGE_DAY_MS: '360000', NODE_OPTIONS: '--require ' + HOOK }, extra || {});
const zone = (DB, port, tag, extra, ms, cap) => new Promise((res) => {
  const LOG = path.join(OUT, tag + '.log'), lf = fs.openSync(LOG, 'w'), t0 = Date.now();
  const c = spawn(process.execPath, [ZF], { cwd: ROOT, env: env(DB, port, extra), stdio: ['ignore', lf, lf] }); fs.closeSync(lf);
  const k = ms ? setTimeout(() => c.kill('SIGTERM'), ms) : null, hard = setTimeout(() => c.kill('SIGKILL'), cap || (ms + 60000));
  c.on('exit', (code, sig) => { clearTimeout(k); clearTimeout(hard); res({ rc: code == null ? sig : code, s: Math.round((Date.now() - t0) / 1000), log: fs.readFileSync(LOG, 'utf8') }); });
});
const { DatabaseSync } = require('node:sqlite');
const sums = (DB) => { const d = new DatabaseSync(DB, { readOnly: true }); try { let pop = 0, gran = 0, day = null; for (const r of d.prepare('SELECT population, day, econ_state FROM villages').all()) { pop += r.population; day = r.day; try { const e = JSON.parse(r.econ_state); for (const k in e.storage || {}) { const v = e.storage[k]; if (typeof v === 'number') gran += v; } } catch (e) {} }
  const m = d.prepare('SELECT day, updated_at FROM world_meta ORDER BY rowid DESC LIMIT 1').get(); return { pop, gran: Math.round(gran * 10) / 10, day, metaDay: m && m.day }; } catch (e) { return { err: String(e.message) }; } finally { d.close(); } };
const bad = (log) => log.split('\n').filter((l) => /uncaught|Error|실패|✗✗/.test(l) && !/ECONNREFUSED|central|fetch failed|ExperimentalWarning/.test(l));
(async () => {
  const R = {};
  await Promise.all(MODES.map(async (m, i) => {
    const DB = path.join(OUT, m + '.db'); for (const s of ['', '-wal', '-shm']) try { fs.unlinkSync(DB + s); } catch (e) {}
    const port = 41300 + i * 3;
    const a = await zone(DB, port, m + '-a', {}, 90000); const A = sums(DB);
    const b = await zone(DB, port, m + '-b', { T2063_KILL: m }, m === 'svm' ? 60000 : 0, 15 * 60000);   const B = sums(DB);   // svm: 평시 모드의 `saveVillagesAndMeta` 는 종료 저장(T728)에서만 돈다(마감은 행마다 · 첫 판 15분에 0번) → 60초 뒤 SIGTERM 으로 종료 저장을 열고 그 한가운데서 죽인다
    const c = await zone(DB, port, m + '-c', {}, 150000); const C = sums(DB);
    const T = /첫 거름 표 되살림[^\n]*/.exec(c.log);
    R[m] = { a: { rc: a.rc, s: a.s, ...A }, b: { rc: b.rc, s: b.s, kill: (/T2063K kill [^\n]*/.exec(b.log) || [''])[0], site: (/T2063K site [^\n]*/.exec(b.log) || [''])[0], ...B },
      c: { rc: c.rc, s: c.s, ...C, uncaught: (c.log.match(/uncaughtException/g) || []).length, bad: bad(c.log).slice(0, 8), t1372: T ? T[0] : null } };
    console.log(m, JSON.stringify(R[m]));
  }));
  fs.writeFileSync(path.join(OUT, 'result.json'), JSON.stringify(R, null, 1));
})();
