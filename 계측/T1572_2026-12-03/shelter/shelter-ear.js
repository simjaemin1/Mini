'use strict';
// (@regress 없음 — 러너 밖 · T1572 쉼터 귀 · 읽기만 · 제품 무변) pickShelterSpot 입력 덤프
// SimVillages.ensureShelter 를 감싸 부르기 직전 마을별 입력을 jsonl 로 남긴다. env T1572_SH_OUT=<파일>
const fs = require('fs'), crypto = require('crypto');
if (!process.env.T577_SEED || !/server[\/\\]zone\.js$/.test(process.argv[1] || '')) return;
const OUT = process.env.T1572_SH_OUT || '';
if (!OUT) return;
const H = (s) => crypto.createHash('md5').update(String(s)).digest('hex').slice(0, 10);
const Module = require('module'), _load = Module._load; let wrapped = false;
function install(V) {
  const _e = V.ensureShelter;
  let _fresh = null, _force = null;
  V.ensureShelter = function (vid, arrive) {
    let rec = null;
    if (process.env.T1572_ARR_FRESH === '1' && !_fresh) {   // 읽기만 — 지금 영토로 도착 지점을 새로 굽는다(캐시 안 건드림)
      try { const O = require(require('path').resolve(process.argv[1], '..', 'onboarding.js')); _fresh = O.__probe.computeArrivals(V.clientVillages()); } catch (e) { _fresh = new Map(); }
    }
    if (process.env.T1572_ARR_FORCE && !_force) {   // 인과 시험 — 안 끈 판의 도착 지점을 그대로 꽂는다(장부 파일 = 안 끈 판 shelter-ear.jsonl)
      _force = new Map(); for (const l of fs.readFileSync(process.env.T1572_ARR_FORCE, 'utf8').split('\n').filter(Boolean)) { const r = JSON.parse(l); if (r.arrive) _force.set(r.vid, r.arrive); }
    }
    if (_force && _force.has(vid | 0) && arrive) arrive = Object.assign({}, arrive, { cx: _force.get(vid | 0)[0], cy: _force.get(vid | 0)[1] });
    try {
      const S = V.__t740 ? V.__t740() : null;
      const vil = S && S.byDbId && S.byDbId.get(vid | 0);
      if (vil && !vil._shelter && !(vil.econ && vil.econ.founder)) {
        const terr = vil._terrSet ? [...vil._terrSet] : [];
        const farm = vil._farmSet ? [...vil._farmSet] : [], pot = vil._potSet ? [...vil._potSet] : [];
        const hc = (vil._houseCells || []).map((h) => [h.cx, h.cy]);
        const gl = (vil._granList || []).map((g) => [g.cx, g.cy]);
        const near = [];
        for (const v of (S.villages || [])) {
          if (v === vil || !v._terrSet || !v._terrSet.size) continue;
          if (Math.hypot(v.ccx - vil.ccx, v.ccy - vil.ccy) > 400) continue;
          near.push({ id: v.dbId, terr: v._terrSet.size, terrH: H([...v._terrSet].sort().join('|')), terrOrdH: H([...v._terrSet].join('|')), hc: (v._houseCells || []).map((h) => [h.cx, h.cy]), sh: v._shelter ? [v._shelter.cx, v._shelter.cy] : null, site: v._site ? [v._site.cx, v._site.cy] : null, psite: v._psite ? [v._psite.cx, v._psite.cy] : null });
        }
        let wfH = null; try { if (vil._wf && terr.length) { const a = []; for (const k of terr.slice().sort()) { const i = k.indexOf(','); a.push(vil._wf.at(+k.slice(0, i), +k.slice(i + 1))); } wfH = H(a.join(',')); } } catch (e) { wfH = 'err'; }
        rec = { day: S.world && S.world.day, vid, dbId: vil.dbId, arrive: arrive ? [arrive.cx, arrive.cy] : null, cc: [vil.ccx, vil.ccy],
          terr: { n: terr.length, sortedH: H(terr.slice().sort().join('|')), orderH: H(terr.join('|')), order: terr },
          farm: { n: farm.length, sortedH: H(farm.slice().sort().join('|')), orderH: H(farm.join('|')) },
          pot: { n: pot.length, sortedH: H(pot.slice().sort().join('|')), orderH: H(pot.join('|')) },
          hc, hcN: hc.length, gl, site: vil._site ? [vil._site.cx, vil._site.cy] : null, psite: vil._psite ? [vil._psite.cx, vil._psite.cy] : null,
          ditchN: vil._ditch ? vil._ditch.length : 0, wfH, near };
        if (_fresh) { const f = _fresh.get(vid | 0); rec.fresh = f ? [f.cx, f.cy] : null; }
      }
    } catch (e) { rec = { err: String(e && e.message) }; }
    const r = _e.call(this, vid, arrive);
    try { if (rec) { const S = V.__t740(); const vil = S.byDbId.get(vid | 0); rec.result = vil && vil._shelter ? [vil._shelter.cx, vil._shelter.cy] : null; fs.appendFileSync(OUT, JSON.stringify(rec) + '\n'); } } catch (e) {}
    return r;
  };
}
Module._load = function () { const ex = _load.apply(this, arguments); if (!wrapped && ex && typeof ex.ensureShelter === 'function' && typeof ex.__t740 === 'function') { wrapped = true; install(ex); } return ex; };
