// 여덟 시간 판(커밋 안 함): 실제 속도 시계를 OFF_AT(멈춘 시각 + 8시간)에서 시작하게 Date 를 한 값만큼 민다 — 가상 시계 아님(벽시계 속도 그대로)
if (process.env.T2090_OFF_AT && /zone\.js$/.test(String(process.argv[1] || ''))) {
  const R = Date, OFF = (+process.env.T2090_OFF_AT) - R.now();
  function D(...a) { if (!new.target) return new R(R.now() + OFF).toString(); return a.length ? new R(...a) : new R(R.now() + OFF); }
  D.now = () => R.now() + OFF; D.UTC = R.UTC; D.parse = R.parse; D.prototype = R.prototype; Object.setPrototypeOf(D, R);
  global.Date = D;
  console.log('[offclock] 시계 시작 ' + new D().toISOString() + ' · 민 값 ' + Math.round(OFF / 3600000) + '시간');
}
