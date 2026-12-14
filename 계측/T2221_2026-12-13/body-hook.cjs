'use strict';
// T2221 재기(제품 0): T2213 stat 훅 + 밖 추위로 깎인 체력을 몸마다(Body.takeHpDamage 를 감싸 `_t2128Stat.n` 이 막 오른 부름 = 밖 갈래만) → /root/t2103/cur/t2221.json
require('/home/user/dist/계측/T2213_2026-12-13/stat-hook.cjs');
if (!/zone\.js$/.test(String(process.argv[1] || ''))) return;
const fs = require('fs'), path = require('path'); const OUT = '/root/t2103/cur/t2221.json';
const per = new Map(); let lastN = -1, wrapped = false, t0 = 0;
const find = (re) => { for (const k of Object.keys(require.cache)) if (re.test(k)) return require.cache[k]; return null; };
setInterval(() => { try {
  const Z = process.mainModule && process.mainModule.exports; if (!Z || !Z.__testBind) return;
  const T = Z.__testBind()._t2128Stat;
  if (!wrapped) { const M = find(/[\\/]server[\\/]body\.js$/); if (!M) return; const B = M.exports, orig = B.takeHpDamage; t0 = Date.now();
    B.takeHpDamage = function (p) { const n = orig.apply(this, arguments);
      if (T && T.n !== lastN) { lastN = T.n; if (n > 0 && p && p.isNpc) { const k = String(p.playerId != null ? p.playerId : p.pid); let r = per.get(k); if (!r) per.set(k, r = { hits: 0, hp: 0, job: p.simJob || null, vid: p.simVillageId, first: Date.now() - t0 }); r.hits++; r.hp += n; r.last = Date.now() - t0; r.x = Math.round(p.x); r.y = Math.round(p.y); r.beh = p.behavior || null; r.task = p._lifeTask ? p._lifeTask.kind || p._lifeTask.type || 1 : null; r.hpNow = p.hp; } }
      return n; };
    wrapped = true; }
  fs.writeFileSync(OUT, JSON.stringify({ at: Date.now(), wrappedAt: t0, n: T ? T.n : null, hpLost: T ? T.hpLost : null, per: [...per].map(([k, r]) => Object.assign({ id: k }, r)) }));
} catch (e) { try { fs.writeFileSync(OUT + '.err', String(e && e.stack || e).slice(0, 600)); } catch (_) {} } }, 5000).unref();
