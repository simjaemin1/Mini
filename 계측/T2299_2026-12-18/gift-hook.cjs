'use strict';
// T2299 가름 판 훅(관찰기 꼴 · 제품 0): T2299_GIFT="<날 D>:<마을>:<나무 양>" — econ 날이 D 가 된 창의 도적 조각(Bandits.dayTick) 바로 앞에서
//   그 마을 곳간 storage.wood 와 사 온 나무 누계 tradeStats.woodImported 에 양을 한 번 더한다(= 끔 판 캐러밴 한 번이 집에 넣은 것 · `_homeDepositV2` 의 곳간 + 수입 셈 · 길드 3 % 뺌).
//   넣은 것은 T2299_GIFT_LOG 에 한 줄(json). 꼴은 T1857 t1857-fake.cjs.
const fs = require('fs');
const SPEC = process.env.T2299_GIFT;
if (!SPEC || !/zone\.js$/.test(String(process.argv[1] || ''))) return;
if (!require('worker_threads').isMainThread) return;
const [D, VN, AMT] = SPEC.split(':'); const day = +D, amt = +AMT;
const find = (re) => { for (const k of Object.keys(require.cache)) if (re.test(k)) return require.cache[k].exports; return null; };
let done = false, wrapped = false;
const t = setInterval(() => {
  if (wrapped) { clearInterval(t); return; }
  const B = find(/[\\/]server[\\/]bandits\.js$/), V = find(/[\\/]server[\\/]villages\.js$/);
  if (!B || !V || typeof B.dayTick !== 'function' || !V.__t1551) return;
  const dt0 = B.dayTick;
  B.dayTick = function () {
    if (!done) {
      const st = V.__t1551.st(); const W = st && st.world;
      if (W && (W.day | 0) === day) {
        done = true; const v = W.villages.find((x) => x.name === VN);
        if (v) { v.storage.wood = (v.storage.wood || 0) + amt * 0.97; if (v.treasury) v.treasury.wood = (v.treasury.wood || 0) + amt * 0.03; v.tradeStats.woodImported = (v.tradeStats.woodImported || 0) + amt; }
        fs.appendFileSync(process.env.T2299_GIFT_LOG || '/dev/shm/t2299/gift.log', JSON.stringify({ worldDay: W.day, village: VN, amt, found: !!v, wood: v && v.storage.wood, imp: v && v.tradeStats.woodImported }) + '\n');
      }
    }
    return dt0.apply(this, arguments);
  };
  wrapped = true;
}, 5);
t.unref && t.unref();
