#!/usr/bin/env python3
# T1520 그림 — 판/<TAG>/probe.json · 판/mbmc_*.json → 보고/T1520_2026-11-30/그림/*.png
#   python3 그림.py <판 폴더> <그림 폴더>
#   ① MBMC_막힌값 · ② MBMC_거리 · ③ MBMC_상대힘(편익 선 · 비용 선이 만나는 자리 — 제품 셈 `mbmc.js`)
#   ④ 나무_걸음_원한(덧붙임 둘 — 마을 넷) ⑤ 땅원한_날(덧붙임 넷 — 크기 셋 × 잊음 / 안 잊음) ⑥ 집터3x3_60날(ALL3) ⑦ 쌓기_한사유지(떼어 둠 · 떠남)
import json, os, sys, math
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib import font_manager
D = sys.argv[1]; O = sys.argv[2]; os.makedirs(O, exist_ok=True)
for f in font_manager.findSystemFonts():
    if 'NotoSansCJK-Regular' in f: font_manager.fontManager.addfont(f)
plt.rcParams.update({'font.family': 'Noto Sans CJK KR', 'axes.unicode_minus': False, 'font.size': 10.5,
                     'axes.edgecolor': '#bbbbbb', 'axes.labelcolor': '#191919', 'xtick.color': '#666666', 'ytick.color': '#666666',
                     'axes.grid': True, 'grid.color': '#e6e6e6', 'grid.linewidth': 0.8, 'axes.spines.top': False, 'axes.spines.right': False,
                     'figure.facecolor': '#ffffff', 'axes.facecolor': '#ffffff', 'savefig.dpi': 150})
C = ['#257de0', '#f47230', '#00b894', '#f2a600', '#ee7fac', '#008a17', '#6a4ce2', '#ec4647']   # 갈래 차례(고정)
INK, INK2 = '#191919', '#666666'
def load(p):
    try: return json.load(open(p))
    except Exception: return None
def save(fig, name):
    p = os.path.join(O, name); fig.savefig(p, bbox_inches='tight'); plt.close(fig); print('png', p)

# ── ①②③ 편익 선 · 비용 선 ───────────────────────────────────────────────────────────
M = load(os.path.join(D, 'mbmc.json'))
if M:
    mc = M['mc']; base = M['base']
    titles = {'gL': ('MBMC_막힌값.png', '막힌 값(땅 원한 g_L)을 바꿔 가며 — 선(0.45) 바로 위에서 편익 선이 비용 선 밑에서 올라온다'),
              'dist': ('MBMC_거리.png', '거리(걸음)를 바꿔 가며 — 멀수록 한 번 치가 길어 몸-날 하나의 편익이 준다'),
              'opp': ('MBMC_상대힘.png', '상대의 힘을 바꿔 가며 — 벽(할 일)이 늘수록 · 주인이 곁에 있으면 편익이 비용 밑으로')}
    for key, (fname, title) in titles.items():
        F = M['figs'][key]
        fig, (a1, a2) = plt.subplots(1, 2, figsize=(12.5, 4.8), gridspec_kw={'width_ratios': [1.25, 1]})
        xs = [p[0] for p in mc]; ys = [p[1] for p in mc]
        ymax = max(4.0, max((f['MB'] for f in F if f['MB'] > 0), default=4) * 1.15)
        a1.plot(xs, ys, color=INK, lw=2, label='한계비용 MC(x) — 먹을 것 + 남는 일손')
        for i, f in enumerate(F):
            c = C[i % len(C)]
            mb = f['MB']
            a1.axhline(mb, color=c, lw=2, ls='-' if mb >= 0 else ':', label=f"{f['label']} — MB {mb:.2f}")
            if f['cross'] > 0: a1.plot([f['cross']], [mb], 'o', ms=8, color=c, mec='#ffffff', mew=2)
        a1.set_ylim(min(0, min(f['MB'] for f in F if f['MB'] > -50) - 0.5) if any(f['MB'] < 0 for f in F) else 0, ymax)
        a1.set_xlim(0, base['N'])
        a1.set_xlabel('그날 떼어 두는 몸-날 x'); a1.set_ylabel('사람-날(값) — 몸-날 하나에')
        a1.set_title('한계편익(가로줄) = 한계비용(곡선) 인 x', fontsize=11, color=INK)
        a1.legend(fontsize=8.5, frameon=False, loc='upper left')
        #   오른쪽 — 그날 실제로 떼어 두는 x(= 엇갈리는 x 를 한 번 치 T 로 자른 것) · T
        labs = [str(f['label']) for f in F]; idx = list(range(len(F)))
        a2.bar([i - 0.18 for i in idx], [f['T'] for f in F], width=0.34, color='#d9d9d9', label='한 번 치 T(몸-날)')
        a2.bar([i + 0.18 for i in idx], [max(0, f['x']) for f in F], width=0.34, color=[C[i % len(C)] for i in idx], label='그날 x(자른 뒤)')
        a2.set_xticks(idx); a2.set_xticklabels(labs, rotation=20, ha='right', fontsize=8.5)
        a2.set_ylabel('몸-날'); a2.set_title('그날 떼어 두는 양 x · 한 번 치 T', fontsize=11, color=INK)
        a2.legend(fontsize=8.5, frameon=False)
        fig.suptitle(title, fontsize=12, color=INK, x=0.01, ha='left')
        fig.text(0.01, -0.04, f"바탕 = 판의 결단 한 줄(할 일 W {base['W']:.3f} 몸-날 · 걸음 w {base['w']:.4f} 사람-날 · 인구 N {base['N']} · 나설 몸 {base['nMax']} · 앞날 H {base['H']} · VD {base['vd']}) · 셈 = server/grudge.js 그대로",
                 fontsize=8, color=INK2)
        save(fig, fname)

# ── ④ 덧붙임 둘 — 마을 넷 · 걸음 × 나무 한 그루 원한 ─────────────────────────────────────
r = load(os.path.join(D, 'NAT_1020', 'probe.json'))
if r and r.get('values'):
    V = next((v for v in r['values'] if v['d'] == 400), r['values'][-1])
    fig, ax = plt.subplots(figsize=(9.5, 5))
    seen = set(); i = 0
    for c in V['curves']:
        key = c['name']
        lab = f"{c['tag']} — {c['name']}(인구 {c['pop']} · 통나무 {c['pw']:.2f} · 사람-날 {c['pf']:.2f})"
        if key in seen: lab = f"{c['tag']} — {c['name']}(위와 같은 마을)"
        seen.add(key)
        xs = [p[4] / 32 for p in c['pts']]; ys = [(p[5] / c['U']) if p[3] == 1 else 0 for p in c['pts']]
        col = C[i % len(C)]; i += 1
        ax.plot(xs, ys, color=col, lw=2, marker='o', ms=4, label=lab)
        inn = [p for p in c['pts'] if p[3] == 1]
        if inn: ax.axvline(inn[-1][4] / 32, color=col, lw=1, ls=':')
    ax.set_xlabel('마을 곳간에서 걸어서 가는 길(칸)'); ax.set_ylabel('나무 한 그루(통나무 5)의 원한')
    ax.set_title(f"날 {V['d']} · 영토 안은 걸음만큼 이어서 줄고(작다) · 경계 밖은 0(선) — 점선 = 그 마을 영토 끝", fontsize=11, color=INK)
    ax.legend(fontsize=8.5, frameon=False)
    ax.set_ylim(bottom=0)
    save(fig, '나무_걸음_원한.png')

# ── ⑤ 땅 원한 날 — 크기 셋 × 잊음(NAT) / 안 잊음(ND) ───────────────────────────────────
fig, axs = plt.subplots(2, 3, figsize=(14, 7.2), sharey='row')
for row, arm in enumerate(['NAT', 'ND']):
    for col, S in enumerate([3, 6, 12]):
        ax = axs[row][col]; k = 0
        for seed in [1020, 7, 42]:
            r = load(os.path.join(D, f'{arm}_{seed}', 'probe.json'))
            if not r: continue
            ok = [p for p in r['placed'] if not p.get('fail')]; d0 = r['cfg']['d0']
            for i, p in enumerate(ok):
                if p['size'] != S or p['mode'] != 'touch' or p['side'] != 'grow': continue
                xs = [dd['d'] - d0 for dd in r['days'] if i < len(dd['t'])]; ys = [dd['t'][i][0] for dd in r['days'] if i < len(dd['t'])]
                cls = {'L': 0, 'M': 1, 'S': 2}.get(p['cls'], 3)
                ax.plot(xs, ys, color=C[cls], lw=1.4, alpha=0.85, label=f"{['큰 마을', '가운데 마을', '작은 마을', '?'][cls]}" if k < 3 and seed == 1020 else None)
                k += 1
        ax.axhline(0.45, color=INK, lw=1, ls='--')
        ax.set_title(f"{S}×{S} · {'잊음 ×0.995(제품)' if arm == 'NAT' else '안 잊음(판정 팔)'}", fontsize=10.5, color=INK)
        if col == 0: ax.set_ylabel('땅 원한(0 ~ 1) · 점선 = 선 0.45')
        if row == 1: ax.set_xlabel('사유지를 놓은 뒤 날')
        if row == 0 and col == 0:
            h, l = ax.get_legend_handles_labels(); ax.legend(h, l, fontsize=8.5, frameon=False)
fig.suptitle('마을 곁(붙음 · 자랄 쪽) 사유지의 땅 원한 — 그날 막힌 칸의 하루 값 ÷ 300 을 날마다(세 시드)', fontsize=12, color=INK, x=0.01, ha='left')
save(fig, '땅원한_날.png')

# ── ⑥ 3×3 집터 60날 ────────────────────────────────────────────────────────────────
fig, ax = plt.subplots(figsize=(8.5, 4.6)); k = 0
for j, seed in enumerate([1020, 7, 42]):
    r = load(os.path.join(D, f'ALL3_{seed}', 'probe.json'))
    if not r: continue
    ok = [p for p in r['placed'] if not p.get('fail')]; d0 = r['cfg']['d0']
    xs, ys = [], []
    for i, p in enumerate(ok):
        v60 = max([dd['t'][i][0] for dd in r['days'] if i < len(dd['t']) and dd['d'] - d0 <= 60], default=0)
        xs.append(p.get('fert') or 0); ys.append(v60)
    ax.scatter(xs, ys, s=36, color=C[j], edgecolors='#ffffff', linewidths=1.2, label=f'시드 {seed} · {len(ok)}곳', zorder=3)
ax.axhline(0.45, color=INK, lw=1, ls='--')
ax.set_xlabel('집터 칸 비옥(평균)'); ax.set_ylabel('놓은 뒤 60날 안 가장 큰 땅 원한')
ax.set_title('마을마다 3×3 집터(붙음 · 자랄 쪽 · 날 200) — 현실 하루(60날) 안에 선(점선)에 닿나', fontsize=11, color=INK)
ax.legend(fontsize=8.5, frameon=False); ax.set_ylim(bottom=0)
save(fig, '집터3x3_60날.png')

# ── ⑦ 쌓기 — 한 사유지(선을 넘은 뒤 떼어 둠 · 떠남) ─────────────────────────────────────────
best = None
for arm in ['ND', 'NAT', 'SEED']:
    for seed in [1020, 7, 42]:
        r = load(os.path.join(D, f'{arm}_{seed}', 'probe.json'))
        if not r: continue
        ok = [p for p in r['placed'] if not p.get('fail')]
        for i, p in enumerate(ok):
            xs = [dd['t'][i] for dd in r['days'] if i < len(dd['t'])]
            fundDays = [t for t in xs if t[5] and t[5] > 0]
            if len(fundDays) >= 2 and (best is None or len(fundDays) > best[0]): best = (len(fundDays), arm, seed, i, p, r)
if best:
    _, arm, seed, i, p, r = best
    days = [dd['d'] for dd in r['days'] if i < len(dd['t'])]; T = [dd['t'][i] for dd in r['days'] if i < len(dd['t'])]
    lo = next((k for k, t in enumerate(T) if t[0] >= 0.40), 0); lo = max(0, lo - 3); hi = min(len(T), lo + 60)
    fig, (a1, a2) = plt.subplots(2, 1, figsize=(10, 6.2), sharex=True)
    a1.plot(days[lo:hi], [t[0] for t in T[lo:hi]], color=C[0], lw=2, label='땅 원한 g_L')
    a1.axhline(0.45, color=INK, lw=1, ls='--'); a1.set_ylabel('땅 원한'); a1.legend(fontsize=8.5, frameon=False)
    a2.plot(days[lo:hi], [t[5] for t in T[lo:hi]], color=C[1], lw=2, label='더미(몸-날)')
    a2.plot(days[lo:hi], [t[10] if t[10] is not None else float('nan') for t in T[lo:hi]], color=INK2, lw=1.4, ls='--', label='한 번 치 T')
    a2.plot(days[lo:hi], [t[7] if t[7] is not None else float('nan') for t in T[lo:hi]], color=C[2], lw=1.6, label='그날 x')
    a2.set_ylabel('몸-날'); a2.set_xlabel('날'); a2.legend(fontsize=8.5, frameon=False)
    fig.suptitle(f"쌓기 — {arm}_{seed} · {p['vname']} 곁 {p['size']}×{p['size']}({p['opp']}) · 선을 넘으면 그날 x 가 0 에서 이어서 자라 더미에 쌓이고 한 번 치(T)에 차면 떠난다", fontsize=11, color=INK, x=0.01, ha='left')
    save(fig, '쌓기_한사유지.png')
