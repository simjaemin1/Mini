// T2117 덧 — 밖에 있는 마을 몸에 추위 걸음을 준다면 드는 값(표만 · 값 무변).
//   존의 집 안 술어(`_t1518IndoorFn` · `__t1861Bind().setIndoor` — 하네스 문)를 감싸 그대로 돌려주고, 거짓(= 밖 · 종전 걸음 0)인 마을 몸에만
//   **그림자 몸**(몸 · 체력 사본 `p._t2117Sh` · 저장 밖)에 플레이어와 같은 `coldStep` · `hpDebtStep` · `takeHpDamage` 를 밟힌다 — 진짜 몸 · 세계 값은 안 바뀐다.
//   env = 집 안 갈래와 같은 칸(완충 `shelterAt` · 바람 `Wind.exposureAt` · 수관 · 현지 위상 · 밤 깃발 · 옷)이고, 날만 겨울 밤 날로(`T2117_OUT_DAY` 기본 339 · 뜬 세계는 날 100 = 6월).
//   (존 본 파일 글자를 `Module._compile` 로 고치는 꼴은 이 판틀에서 존 본 파일에 안 걸렸다 — 첫 판 컴파일 목록에 zone.js 없음 · 그래서 하네스 문으로.)
//   잰 것: 걸음마다 ns(hrtime) · 밤(현지 위상 ≥ 0.5) 밖 걸음을 밟은 몸 수 · 그림자 체력이 깎인 몸 수 · 가장 낮은 그림자 체력.
//   NODE_OPTIONS 에 `--require <이 파일>` · 결과 `T2117_OUT_FILE`.<pid>.json(30초마다).
'use strict';
if (!require('worker_threads').isMainThread) return;   // 일꾼 스레드는 같은 pid 라 결과 파일을 덮는다
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const R = { hooked: 0, calls: 0, night: 0, ns: [], ids: new Set(), nightIds: new Set(), hurt: new Set(), dead: new Set(), minHp: 100, day: +(process.env.T2117_OUT_DAY || 339), t0: process.hrtime.bigint(), err: null, steps: 0, nid: 0, inCalls: 0, inIds: new Set() };
function install() { try { return install0(); } catch (e) { R.err = 'install: ' + String(e && e.message); return true; } }
function install0() {
  let M = require.main && require.main.exports;
  if (!M || typeof M.__t1861Bind !== 'function') { for (const k of Object.keys(require.cache)) if (/server[\\/]zone\.js$/.test(k) && require.cache[k].exports && typeof require.cache[k].exports.__t1861Bind === 'function') { M = require.cache[k].exports; R.via = k; } }
  if (!M || typeof M.__t1861Bind !== 'function') return false;
  const N = M.__t1861Bind(), B = require(path.join(ROOT, 'server', 'body')), CFG = require(path.join(ROOT, 'server', 'zone-config')), Wind = require(path.join(ROOT, 'server', 'wind'));
  const V = N.SimVillages, orig = N._t1867Indoor, ZX = ((CFG.ZONES || {})[process.env.ZONE_ID || 'hanbando'] || {}).worldOffsetX || 0, DPR = (CFG.WORLD && CFG.WORLD.dayPhaseRatio) || 0.5;
  N.setIndoor((p) => { const r = orig(p); if (!p._t2117Id) p._t2117Id = ++R.nid; if (r) { R.inCalls++; R.inIds.add(p._t2117Id); } if (!r) { try { step(p); } catch (e) { R.err = String(e && e.message); } } return r; });
  function step(p) {
    R.calls++;
    const now = Date.now(), last = p._t2117At; p._t2117At = now;
    if (!(last > 0) || !(now > last)) return;
    const t0 = process.hrtime.bigint();
    let sh = p._t2117Sh; if (!sh) { sh = p._t2117Sh = { hp: p.hp, body: JSON.parse(JSON.stringify(p.body || {})) }; B.ensure(sh); }
    const cid = p.equipSlots && p.equipSlots.clothes, it = cid && (p.equipment || []).find((e) => e && e.id === cid), warmth = (it && it.attrs && it.attrs.warmth) || 0;
    const dT = V.econDayT ? V.econDayT(now) : null, frac = Number.isFinite(dT) ? dT - Math.floor(dT) : 0, D = R.day;
    const shv = V.shelterAt ? V.shelterAt(p.x, p.y) : 0, ph = CFG.T761_CLOCKS && CFG.T761_CLOCKS.temp ? CFG.localPhase(ZX + p.x, now) : frac;
    const env = { day: D, dayT: D + frac, dayPh: ph, elevKm: 0, night: CFG.isNight(now), warmth, villageShelter: shv, windExposure: Wind.exposureAt(p.x, p.y, Math.floor(dT || 0), shv) || 0,
      cover: (Wind.coverAt && Wind.coverAt(p.x, p.y)) || 0, now, nearFire: false, indoor: false };
    const dt = (now - last) / 1000;
    B.coldStep(sh, dt, env); B.hpDebtStep(sh, dt); const n = B.takeHpDamage(sh); if (n > 0) sh.hp -= n;
    const ns = Number(process.hrtime.bigint() - t0);
    R.steps++; if (R.ns.length < 2000000) R.ns.push(ns);
    R.ids.add(p._t2117Id); if (ph > DPR) { R.night++; R.nightIds.add(p._t2117Id); }
    if (sh.hp < 100) R.hurt.add(p._t2117Id); if (sh.hp <= 0) R.dead.add(p._t2117Id); if (sh.hp < R.minHp) R.minHp = sh.hp;
  }
  R.hooked = 1; return true;
}
const iv = setInterval(() => { if (install()) clearInterval(iv); }, 2000); iv.unref();
function dump() {
  const a = R.ns.slice().sort((x, y) => x - y), q = (f) => a.length ? a[Math.min(a.length - 1, Math.floor(f * a.length))] : null;
  const _m = require.main; const o = { hooked: R.hooked, err: R.err, main: _m ? _m.filename : null, mainKeys: _m && _m.exports ? Object.keys(_m.exports).slice(0, 8) : null, via: R.via || null, zoneCache: Object.keys(require.cache).filter((k) => /zone/.test(k)).slice(0, 6), nCache: Object.keys(require.cache).length, argv: process.argv.slice(1, 3), calls: R.calls, inCalls: R.inCalls, inBodies: R.inIds.size, allBodies: R.nid, steps: R.steps, nightSteps: R.night, bodies: R.ids.size, nightBodies: R.nightIds.size, hurt: R.hurt.size, dead: R.dead.size, minHp: +R.minHp.toFixed(1),
    nsP50: q(0.5), nsP99: q(0.99), nsMax: a.length ? a[a.length - 1] : null, nsSumMs: +(a.reduce((s, x) => s + x, 0) / 1e6).toFixed(1), wallMin: +(Number(process.hrtime.bigint() - R.t0) / 6e10).toFixed(1), day: R.day };
  if (process.env.T2117_OUT_FILE) try { fs.writeFileSync(process.env.T2117_OUT_FILE + '.' + process.pid + '.json', JSON.stringify(o)); } catch (e) {}
}
setInterval(dump, 30000).unref(); process.on('exit', dump);
