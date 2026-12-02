import json, sys
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib import font_manager as fm
for f in ['/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc','/usr/share/fonts/opentype/noto/NotoSansCJK-Medium.ttc']:
    try: fm.fontManager.addfont(f)
    except Exception: pass
plt.rcParams['font.family'] = 'Noto Sans CJK JP'
plt.rcParams['axes.unicode_minus'] = False
d = json.load(open(sys.argv[1])); out = sys.argv[2]
xs = d['xs']; b = d['base']
cm = plt.get_cmap('viridis')
fig, axs = plt.subplots(2, 2, figsize=(13, 9.5))
titles = {'D': ('① 내구도 D 를 바꿔 가며 — MB 선이 내려간다', 'MB'), 'V': ('② 기대 통행(V = 다리가 멀쩡하면 버는 하루 값)을 바꿔 가며', 'MB'),
          'h': ('③ 거리(나르는 품 h)를 바꿔 가며 — MC 선이 올라간다', 'MC'), 'S': ('④ 남는 통나무(곳간 S)를 바꿔 가며 — MC 선이 내려간다', 'MC')}
labs = {'D': lambda p: p['lab'].replace('D ', '내구도 '), 'V': lambda p: p['lab'].replace('V ', 'V ') + '/날', 'h': lambda p: p['lab'].replace('h ', 'h ') + ' (값/통나무)', 'S': lambda p: p['lab'].replace('S ', '곳간 ')}
for ax, k in zip(axs.flat, ['D', 'V', 'h', 'S']):
    P = d['panels'][k]; t, which = titles[k]
    for j, p in enumerate(P):
        col = cm(j / max(1, len(P) - 1) * 0.85)
        if which == 'MB':
            ax.plot(xs, p['mb'], color=col, lw=2, label=labs[k](p) + f' → x = {p["x"]:.1f}')
            if j == 0: ax.plot(xs, P[0]['mc'], color='#c0392b', lw=2.2, ls='--', label='MC = 통나무 값 P(S − x) + 나르는 품 h')
        else:
            ax.plot(xs, p['mc'], color=col, lw=2, ls='--', label=labs[k](p) + f' → x = {p["x"]:.1f}')
            if j == 0: ax.plot(xs, P[0]['mb'], color='#1f4e79', lw=2.2, label='MB = ρ · mb(D + ρx)')
        if p['x'] > 0:
            i = min(range(len(xs)), key=lambda i: abs(xs[i] - p['x']))
            ax.plot([p['x']], [p['mc'][i]], 'o', color=col, ms=7, mec='k', zorder=5)
    ax.set_title(t, fontsize=11.5)
    ax.set_xlabel('오늘 더미로 떼는 통나무 x'); ax.set_ylabel('값(식량 값 / 통나무)')
    ax.set_ylim(0, 4.5); ax.set_xlim(0, 110); ax.grid(alpha=0.3); ax.legend(fontsize=8.5, loc='upper right')
fig.suptitle(f'T1519 그림 ① — 그날 보탤 양 x = MB 와 MC 가 만나는 곳 (기본: 내구도 {b["D"]} · V {b["V"]}/날 · h {b["h"]} · 곳간 {b["S"]} · 나무 15해 · 할인 1/365)', fontsize=12.5)
fig.text(0.5, 0.005, '●= 만나는 점(그날 뗄 양). 문턱 없음 — 네 입력 어느 것을 조금 바꿔도 점이 조금만 움직인다. 0 에 닿은 선은 MB 가 처음부터 MC 아래(그날은 안 뗀다).', ha='center', fontsize=10)
fig.tight_layout(rect=[0, 0.02, 1, 0.96]); fig.savefig(out, dpi=110)
