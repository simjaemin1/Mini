# (@regress 없음 — 그림 스크립트 · T1641 할 일 5) 평년에 자라는 마을 넷의 인구 곡선: 끔(회색) ↔ 켬(색) — 같은 판 · 같은 마을
import gzip, json, sys
import matplotlib; matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib import font_manager as fm
for f in fm.findSystemFonts():
    if 'Noto' in f and ('CJK' in f or 'KR' in f): fm.fontManager.addfont(f)
plt.rcParams['font.family'] = ['Noto Sans CJK KR', 'NanumGothic', 'DejaVu Sans']; plt.rcParams['axes.unicode_minus'] = False
def load(root, tag):
    J = json.load(gzip.open(f'{root}/{tag}/probe.json.gz')); ci = {c: i for i, c in enumerate(J['cols'])}; V = {}
    for r in J['rows']: V.setdefault(J['names'][r[ci['v']]], []).append((r[ci['d']], r[ci['pop2']], r[ci['out']] or 0, r[ci['born']] or 0, r[ci['fdd']] or 0))
    for a in V.values(): a.sort()
    return V
tag = 'new-1020-on-base'
off = load('/root/t1641runs/srv', tag); on = load('/root/t1641k/srv', tag)
# 평년에 자라는 마을 = 끔 판에서 떠남 0 · 굶어 죽음 0 · 끝 인구가 처음의 2 배 이상 — 그 가운데 끝 인구 큰 넷
cand = [(a[-1][1], n) for n, a in off.items() if sum(x[2] for x in a) == 0 and sum(x[4] for x in a) == 0 and a[-1][1] >= 16]
cand.sort(reverse=True); pick = [n for _, n in cand[:4]]
fig, ax = plt.subplots(2, 2, figsize=(11, 7), sharex=True)
stat = {}
for a_, n in zip(ax.flat, pick):
    xo = [x[0] for x in off[n]]; yo = [x[1] for x in off[n]]; xn = [x[0] for x in on[n]]; yn = [x[1] for x in on[n]]
    a_.plot(xo, yo, color='#888', lw=1.6, label='knob off (before)'); a_.plot(xn, yn, color='#c2410c', lw=1.4, label='knob on (T1641)')
    a_.set_title('village ' + 'ABCD'[pick.index(n)] + ' (' + str(pick.index(n)+1) + ')'); a_.set_ylabel('people'); a_.grid(alpha=.3)
    stat[n] = dict(끔_끝=yo[-1], 켬_끝=yn[-1], 켬_최대=max(yn), 켬_떠남=sum(x[2] for x in on[n]), 켬_출생=sum(x[3] for x in on[n]), 끔_출생=sum(x[3] for x in off[n]))
ax[0][0].legend(); ax[1][0].set_xlabel('day'); ax[1][1].set_xlabel('day')
fig.suptitle('Population of 4 normally-growing villages (seed 1020, 400 days, gate on, T315_MAPBEDS=0); A..D order = JSON keys')
fig.tight_layout(); fig.savefig(sys.argv[1], dpi=110)
print(pick); print(json.dumps(stat, ensure_ascii=False))
