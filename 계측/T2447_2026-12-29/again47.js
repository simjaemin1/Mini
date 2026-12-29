'use strict';
// [T2447] 손님 판에서 「촌장에게 다시 가 보기」가 선 줄 — node again47.js <run.json>  (선 분 · 선 초 · 바로 뒤 칸 → 부탁 칸이면 들음, 아니면 헛걸음)
const j = JSON.parse(require('fs').readFileSync(process.argv[2], 'utf8')), S = (j.guests ? j.guests[0] : j).segs; let on = null;
for (let i = 0; i < S.length; i++) { const a = /촌장에게 다시/.test(S[i].item); if (a && on == null) on = i; if (!a && on != null) { console.log(`${(S[on].start / 60).toFixed(1)}분 · ${Math.round(S[i].start - S[on].start)}초 · 앞 「${on ? S[on - 1].item : ''}」 · 뒤 「${S[i].item}」 ${/마을 부탁입니다/.test(S[i].guide) ? '들음' : '헛걸음'}`); on = null; } }
