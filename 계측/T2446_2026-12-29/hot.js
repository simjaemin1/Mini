// T2446 — 존에만: 상하는 빠르기를 HOT_DAYS 일 뒤 철의 기온으로 읽게 함(판틀 전용 · 제품 0줄). 봄 새 세계(물고기만 먹는 손님)에 여름 부패를 얹는 데 씀.
//   까닭: 여름 저장 세계 손님은 산딸기 · 삯 곡식을 먹어 물고기를 안 낚는다(앞 여름 판 전부 던짐 0). 저장 세계의 날은 판틀의 --day 로 못 옮긴다.
'use strict';
const path = require('path'), H = +process.env.HOT_DAYS || 0;
if (H && (/zone\.js$/.test(process.argv[1] || '') || process.env.HOT_ALL === '1')) {
  const Sp = require(path.join(process.cwd(), 'server/spoil.js')), s0 = Sp.setSeasonShift;
  Sp.setSeasonShift = (fn) => s0(typeof fn === 'function' ? () => fn() - H : () => -H);
}
