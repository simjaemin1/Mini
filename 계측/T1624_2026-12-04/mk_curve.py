# T1624 4 — 농촌4 · 어촌6 직업 구성 곡선(농/채/어/사 사람 수 · 곳간 먹을 것) — T1602 셋째 꼴 대 T1624 (켬 '2' · 시드 1020 · 400날)
# 쓰는 법: python3 mk_curve.py <T1602 pr400.json(.gz)> <T1624 pr400.json> <out.png>
import sys, json, gzip
import matplotlib; matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib import font_manager as fm
for f in fm.findSystemFonts():
    if 'CJK' in f and 'Sans' in f: fm.fontManager.addfont(f); plt.rcParams['font.family'] = fm.FontProperties(fname=f).get_name(); break
else:
    for f in fm.findSystemFonts():
        if 'CJK' in f: fm.fontManager.addfont(f); plt.rcParams['font.family'] = fm.FontProperties(fname=f).get_name(); break
def load(p):
    op = gzip.open if p.endswith('.gz') else open
    with op(p, 'rt') as fh: return json.load(fh)
A, B = load(sys.argv[1]), load(sys.argv[2])
VS = ['농촌4', '어촌6']; JOBS = [('farmer', '농부', '#4c72b0'), ('forager', '채집', '#55a868'), ('fisher', '어부', '#c44e52'), ('hunter', '사냥', '#8172b2')]
fig, ax = plt.subplots(2, 2, figsize=(13, 7.5), sharex=True)
for ci, (nm, P) in enumerate([('T1602 셋째 꼴', A), ('T1624', B)]):
    for ri, vn in enumerate(VS):
        rows = sorted([r for r in P['rows'] if r['v'] == vn], key=lambda r: r['day'])
        d = [r['day'] for r in rows]; a = ax[ri][ci]
        for j, lab, col in JOBS: a.plot(d, [r['c'].get(j, 0) for r in rows], label=lab, color=col, lw=1.4)
        a2 = a.twinx(); a2.fill_between(d, [r['fe'] for r in rows], color='#999', alpha=0.18, label='곳간 먹을 것'); a2.set_ylabel('곳간(식량 단위)', color='#777')
        a.set_title(f'{vn} — {nm}'); a.set_ylabel('사람'); a.grid(alpha=0.25)
        if ri == 0 and ci == 0: a.legend(loc='upper left', fontsize=8)
for a in ax[1]: a.set_xlabel('날')
fig.suptitle('직업 구성 곡선 · 켬 \'2\' · 시드 1020 · 400날(150날부터 · 굵은 선 = 사람 수 · 회색 = 곳간)')
fig.tight_layout(); fig.savefig(sys.argv[3], dpi=110)
