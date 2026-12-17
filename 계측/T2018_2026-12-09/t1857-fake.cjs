'use strict';
// T1857 가짜 약탈 한 번(관찰기 꼴 · 제품 0): T1857_FAKE="<날 D>:<집 마을>:<품목>:<양>" — 켬 팔 첫 약탈(D 창 bandit:after)과 가장 가까운 끔 팔 자리 =
//   다음 창(world.day === D+1) 머리 도적 조각(Bandits.dayTick) 바로 앞에서 그 마을 곳간 storage[품목] 을 양만큼(없으면 있는 만큼) 한 번 뺀다. 사람 0 · 그 뒤 아무것도 안 넣음.
//   넣은 것은 T1857_LOG 에 한 줄(json).
const fs = require('fs');
const SPEC = process.env.T1857_FAKE;
if (!SPEC || !/zone\.js$/.test(String(process.argv[1] || ''))) return;
const [D, VN, RES, AMT] = SPEC.split(':'); const day = +D + 1, amt = +AMT;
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
        done = true; const v = W.villages.find((x) => x.name === VN); const S = (v && v.storage) || {};
        const have = +S[RES] || 0, take = Math.min(have, amt); if (v) S[RES] = have - take;
        fs.appendFileSync(process.env.T1857_LOG || '/tmp/t1857-fake.log', JSON.stringify({ worldDay: W.day, rawD: +D, village: VN, res: RES, want: amt, have, took: take, found: !!v }) + '\n');
      }
    }
    return dt0.apply(this, arguments);
  };
  wrapped = true;
}, 5);
t.unref && t.unref();
