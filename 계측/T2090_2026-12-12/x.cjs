// 가르기 실험 훅(커밋 안 함) — X_ARM: q(다시 파기 줄) · qv(+ 길 규칙 판 번호 · CHG) · qvb(+ 부팅 유예 시각 맞춤) · X_FILE: 끊는 순간 값
if (/server[\\/]zone\.js$/.test(process.argv[1] || '') && process.env.X_ARM) {
  const fs = require('fs'), path = require('path'), Module = require('module'), _c = Module.prototype._compile;
  const ROOT = path.dirname(path.dirname(path.resolve(process.argv[1])));
  const VF = path.join(ROOT, 'server', 'villages.js'), RF = path.join(ROOT, 'server', 'road-rule.js');
  Module.prototype._compile = function (src, filename) {
    if (filename === VF) src += "\n;module.exports.__t2090 = { get(){ return { q: _t1952Q.slice(), inn: [..._t1952In], ver: [..._t1952Ver], boot: state._routeBootAt, warm: state._routeWarmAt, now: Date.now() }; }, set(o, b){ _t1952Q.length = 0; _t1952Q.push(...o.q); _t1952In.clear(); for (const k of o.inn) _t1952In.add(k); _t1952Ver.clear(); for (const [k, v] of o.ver) _t1952Ver.set(k, v); if (b) { const dn = Date.now() - o.now; state._routeBootAt = (o.boot || 0) + dn; state._routeWarmAt = (o.warm || 0) + dn; } }, st(){ return state; } };\n";
    if (filename === RF) src += "\n;module.exports.__t2090 = { get(){ return { ver: S.ver, chg: CHG.slice() }; }, set(o){ S.ver = o.ver; CHG.length = 0; for (const x of o.chg) CHG.push(x); } };\n";
    return _c.call(this, src, filename);
  };
  const ARM = process.env.X_ARM, F = process.env.X_FILE;
  if (process.env.T577_RESUMED !== '1') {
    process.on('exit', () => { try { const V = require(VF), R = require(RF); fs.writeFileSync(F, JSON.stringify({ v: V.__t2090.get(), r: R.__t2090.get() })); } catch (e) { console.error('[x2090] 쓰기 실패', e.message); } });
  } else {
    const iv = setInterval(() => { let V = null; try { V = require(VF); } catch (e) { return; } const s = V.__t2090 && V.__t2090.st(); if (!s || !s.ready || !s.world) return; clearInterval(iv);
      const K = JSON.parse(fs.readFileSync(F, 'utf8')); V.__t2090.set(K.v, ARM.includes('b')); if (ARM.includes('v')) require(RF).__t2090.set(K.r);
      console.log(`[x2090] ${ARM} 되돌림 — 줄 ${K.v.q.length} · 판 번호 ${K.r.ver} · 날 ${s.world.day}`); }, 1);
  }
}
