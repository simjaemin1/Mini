import json, sys
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib import font_manager as fm
for f in ['/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc']:
    try: fm.fontManager.addfont(f)
    except Exception: pass
plt.rcParams['font.family'] = 'Noto Sans CJK JP'
d = json.load(open(sys.argv[1])); out = sys.argv[2]; t = d['ten']
yrs = [i / 365 for i in range(len(t['D']))]
fig, (a1, a2) = plt.subplots(2, 1, figsize=(12, 8.5), sharex=True)
a1.plot(yrs, t['D'], color='#1f4e79', lw=2, label='다리 내구도 D')
for nm, rd, c in zip(t['names'], t['rest'], ['#e67e22', '#27ae60', '#8e44ad']):
    a1.axhline(rd, color=c, ls=':', lw=1.3, label=f'{nm} 혼자 머무는 자리 {rd:.3f}')
a1.axhline(t['dSoc'], color='#c0392b', ls='--', lw=1.3, label=f'모두에게 가장 좋은 자리 {t["dSoc"]:.3f}(틈 = 덜 고쳐지는 만큼)')
a1.set_ylabel('내구도'); a1.set_ylim(0, 0.55); a1.grid(alpha=0.3); a1.legend(fontsize=9, loc='upper right')
a1.set_title('T1519 그림 ② — 한 다리의 열 해(반쯤 낡은 다리에서 시작 · 실제 빠르기 · 쓰는 마을 셋이 각자 제 이익으로)', fontsize=12)
for nm, g, c in zip(t['names'], t['given'], ['#e67e22', '#27ae60', '#8e44ad']):
    a2.plot(yrs, g, color=c, lw=2, label=f'{nm} — 보탠 통나무 누계 {g[-1]:.0f}')
a2.set_ylabel('보탠 통나무(누계)'); a2.set_xlabel('해'); a2.grid(alpha=0.3); a2.legend(fontsize=9, loc='upper left')
fig.text(0.5, 0.005, '곳간이 줄면 그 마을 통나무 값이 올라 덜 떼고 다른 마을이 더 뗀다(같은 저울). 계단 모양 = 몸 하나가 한 짐(8)씩 지고 간 날. 처음 4해는 아무도 안 고친다 — 끊길 날이 멀어 통나무 값이 더 크다.', ha='center', fontsize=9.5)
fig.tight_layout(rect=[0, 0.02, 1, 1]); fig.savefig(out, dpi=110)
