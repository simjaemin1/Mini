// T1779 — 마디 판(t1308-long-run)에서 관찰기 나온 곳을 마디마다(seg-<시작 날>.*) — 판 자 · 제품 무접촉 · 관찰기보다 먼저 싣는다
const o = process.env.T577_OUT;
if (o && /zone\.js$/.test(process.argv[1] || '')) {
  const b = o.replace(/\.json$/, '');
  process.env.T1696_OUT = b + '.t1696obs'; process.env.T1757_COHORT_OUT = b + '.cohort'; process.env.T1779_GATE_OUT = b + '.gate';
}
