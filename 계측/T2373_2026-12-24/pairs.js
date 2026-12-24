'use strict';
// (러너 밖 · T2373 계측) 여러 짝 — 한 저장본을 고친 판 · 종전 판 · 거름 없는 판으로 다시 띄워 자취를 맞댄다. 존 하나가 자리 하나(LANES 자리).
//   node pairs.js <꼴 busy|quiet> <짝 수> <자리 수> <나온 줄 파일(jsonl)>
//   busy = 마감 중에 끔(끄는 때 0 ~ 20초 고르게) → 꺼 둔 시간 0 에서 ②(종전 = 신호 때 뜬 표로 바꾼 같은 저장본) · 5.4초에서 ③
//   quiet = 마감 뒤에 끔(27 ~ 57초 고르게) → 5.4초에서 ③ 만
const fs = require('fs'), path = require('path');
process.chdir(path.join(__dirname, '..', '..'));
const H = require('../../scripts/test-t2373-resume-ss.js');
const [KIND, N, LANES, OUT] = [process.argv[2], +process.argv[3], +process.argv[4], process.argv[5]];
const SIG = ['zone', '_t1372SSSnap = rows; _t1372SSStat.snap++;', "_t1372SSSnap = rows; _t1372SSStat.snap++; if (!global.__sig) { global.__sig = 1; require('fs').writeFileSync(process.env.T2373_OUT + '.sig', JSON.stringify(rows)); }"];
let free = Array.from({ length: LANES }, (_, i) => i), wait = [];
const lane = async (f) => { const i = free.length ? free.pop() : await new Promise((r) => wait.push(r)); try { return await f(i); } finally { if (wait.length) wait.shift()(i); else free.push(i); } };
const rm = (tag) => { for (const f of fs.readdirSync(H.TMP)) if (f.startsWith(tag + '.') ) fs.unlinkSync(path.join(H.TMP, f)); };
async function pair(k) {
  const delay = KIND === 'busy' ? Math.round(20000 * k / Math.max(1, N - 1)) : 27000 + Math.round(30000 * k / Math.max(1, N - 1)), T = KIND[0] + k;
  const S = await lane((i) => H.first(T + 'f', i, { T2373_EDIT: JSON.stringify([SIG]) }, delay));
  const R = { kind: KIND, k, delay, busy: S.busy, wait: S.wait, rows: S.rows, bad: S.bad };
  const rd = (n, s, off, ns, env) => lane((i) => H.read(T + n, i, s, off, ns, env)).then((r) => { rm(T + n); return r; });
  const q = [rd('a5', S, H.OFF, false), rd('n5', S, H.OFF, true), rd('s5', S, H.OFF, false, { T2373_SS_TIME_SHIFT: '0' })];
  if (KIND === 'busy') {
    //   종전 저장본 = 같은 저장본에서 표 행만 신호 때 뜬 것으로(손잡이 `T2373_SS_AT_SAVE=0` 이 싣는 바로 그 줄)
    const O = Object.assign({}, S, { db: path.join(H.TMP, T + 'o.db') }); for (const s of ['', '-wal', '-shm']) { try { fs.copyFileSync(S.db + s, O.db + s); } catch (e) {} }
    const sig = JSON.parse(fs.readFileSync(path.join(H.TMP, T + 'f.json.sig'), 'utf8')), M = H.meta(O.db), now = new Map(M.t742['zone.t1372SS'].map((r) => [r.pid, r]));
    R.sigKind = sig.filter((r) => !now.has(r.pid) || now.get(r.pid).TK !== r.TK).length + M.t742['zone.t1372SS'].filter((r) => !sig.some((x) => x.pid === r.pid)).length;
    M.t742['zone.t1372SS'] = sig;
    const D = new (require('node:sqlite').DatabaseSync)(O.db); D.prepare("UPDATE world_meta SET data = ? WHERE zone = 'hanbando'").run(JSON.stringify(M)); D.close();
    q.push(rd('a0', S, 0, false), rd('n0', S, 0, true), rd('b0', O, 0, false));
  }
  const [a5, n5, s5, a0, n0, b0] = await Promise.all(q);
  R.a5 = H.diff(a5, n5); R.s5 = H.diff(s5, n5); R.pa5 = a5.peek; R.ps5 = s5.peek;
  if (a0) { R.a0 = H.diff(a0, n0); R.b0 = H.diff(b0, n0); }
  R.ok = { a5: H.same(R.a5), s5: H.same(R.s5), a0: a0 && H.same(R.a0), b0: a0 && H.same(R.b0) };
  if (R.ok.a5 === false || (a0 && !R.ok.a0)) { const K = path.join(path.dirname(OUT), 'keep', T); fs.mkdirSync(K, { recursive: true }); for (const s of ['', '-wal', '-shm']) { try { fs.copyFileSync(S.db + s, path.join(K, 'save.db' + s)); } catch (e) {} } fs.writeFileSync(path.join(K, 'at'), String(S.at)); }
  rm(T + 'f'); rm(T + 'o');
  fs.appendFileSync(OUT, JSON.stringify(R) + '\n'); }
(async () => { const t0 = Date.now(); let k = 0; await Promise.all(Array.from({ length: LANES }, async () => { while (k < N) { const i = k++; try { await pair(i); } catch (e) { fs.appendFileSync(OUT, JSON.stringify({ k: i, err: String(e && e.stack) }) + '\n'); } } }));
  fs.writeFileSync(OUT + '.done', String(Math.round((Date.now() - t0) / 1000))); process.exit(0); })();
