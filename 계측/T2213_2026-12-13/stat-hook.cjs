'use strict';
require('/home/user/dist/scripts/lib-epoch-pin.js');   // E2E_NOW_SHIFT_MS(덧 한 쌍 — 같은 게임 시각)
// T2213 재기(제품 0): T2176 훅 + 10초마다 집 안 추위 셈(t1518Stat) · 밖 추위(_t2128Stat) · 살아 있는 마을 몸 수를 /root/t2103/cur/t2213.jsonl 에
require('/root/t2176/t2176-hook.cjs');
if (!/zone\.js$/.test(String(process.argv[1] || ''))) return;
const fs = require('fs'); const OUT = '/root/t2103/cur/t2213.jsonl';
const find = (re) => { for (const k of Object.keys(require.cache)) if (re.test(k)) return require.cache[k].exports; return null; };
setInterval(() => { try {
  const V = find(/[\\/]server[\\/]villages\.js$/), Z = process.mainModule && process.mainModule.exports; if (!V || !Z || !Z.__testBind) return;
  const B = Z.__testBind(), S = V.t1518Stat, T = B._t2128Stat; let npc = 0; const P = B.players; if (P) for (const p of P.values()) if (p && p.isNpc && p.hp > 0 && p.simVillageId != null) npc++;
  fs.appendFileSync(OUT, JSON.stringify({ at: Date.now(), npc, s: S ? { calls: S.calls, outdoor: S.outdoor, n: S.n, hpLost: S.hpLost, froze: S.froze } : null, o: T ? { n: T.n, hpLost: T.hpLost, froze: T.froze, hurt: T.hurt ? T.hurt.size : null } : null }) + '\n');
} catch (e) { try { fs.appendFileSync(OUT, JSON.stringify({ err: String(e).slice(0, 200) }) + '\n'); } catch (_) {} } }, 10000).unref();
