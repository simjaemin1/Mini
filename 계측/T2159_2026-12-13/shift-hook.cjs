// T2159 같은 세계 날 다시 — 서버 프로세스의 Date.now 를 T2159_SHIFT_MS 만큼 뒤로(앞 판 m5 와 같은 띄운 순간 · 같은 날 뜀 · 같은 마감 자리 · new Date() 는 손 안 댐 — 서버 날 셈은 Date.now)
const S = +(process.env.T2159_SHIFT_MS || 0);
if (S) { const RD = Date.now; Date.now = () => RD() - S; }
