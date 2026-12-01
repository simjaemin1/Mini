#!/usr/bin/env python3
# (T1529 계측 그림 — 러너 밖) 접속 첫 묶음 바이트 · WebKit 느린 망 첫 그림 초 · 한 시간 걷기 클라 메모리 · 쥔 길 칸
#   쓰는 법: python3 계측/T1529_2026-11-30/t1529_plot.py <계측 폴더> <out.png>
import json, os, sys
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib import font_manager as fm

D, OUT = sys.argv[1], sys.argv[2]
for f in ['/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc', '/usr/share/fonts/opentype/noto/NotoSansCJK-Medium.ttc']:
    if os.path.exists(f):
        fm.fontManager.addfont(f); plt.rcParams['font.family'] = fm.FontProperties(fname=f).get_name(); break
plt.rcParams['axes.unicode_minus'] = False
J = lambda n: json.load(open(os.path.join(D, n), encoding='utf8'))
ARMS = [('main끔', '지금 라이브(둘 다 끔)', '#9e9e9e'), ('main켬', 'T1493 켬(버림 없음)', '#6b8fb3'), ('가지기본', '이 가지 기본(켬 + 버림)', '#2f6f4f'), ('가지WB', '+ T1529_WELCOME_BOX', '#c98a1b')]

fig, ax = plt.subplots(2, 2, figsize=(13, 8.6))
# ① 접속 첫 묶음(새 세계 + 11-23 라이브 길 그날 꼴)
a = ax[0][0]
wel = [('main끔', 'welcome-seed-main끔.json'), ('main켬', 'welcome-seed-main켬.json'), ('가지기본', 'welcome-seed-가지기본.json'), ('가지WB', 'welcome-seed-가지WB.json')]
xs, ys, cs, labs = [], [], [], []
for i, (k, f) in enumerate(wel):
    w = J(f)['welcome'][0]; xs.append(i); ys.append(w['bytes'] / 1048576); cs.append(dict((x[0], x[2]) for x in ARMS)[k]); labs.append(dict((x[0], x[1]) for x in ARMS)[k])
b = a.bar(xs, ys, color=cs)
for x, y in zip(xs, ys): a.text(x, y, f'{y:.2f} MB' if y >= 1 else f'{y * 1024:.0f} KB', ha='center', va='bottom', fontsize=9)
a.set_xticks(xs); a.set_xticklabels(labs, fontsize=8); a.set_ylabel('MB'); a.set_title('접속 첫 묶음(welcome) — 새 세계 + 11-23 라이브 길')
# ② WebKit 느린 망 첫 그림
a = ax[0][1]
for i, (k, lab, c) in enumerate(ARMS):
    o = J(f'webkit-{k}.json'); v = [r['sec']['frame1'] for r in o['runs'] if r.get('sec') and r['sec'].get('frame1')]
    a.bar(i, sum(v) / len(v), color=c); a.plot([i] * len(v), v, 'k.', ms=6)
    a.text(i, max(v), f'{sum(v) / len(v):.1f}초', ha='center', va='bottom', fontsize=9)
a.set_xticks(range(len(ARMS))); a.set_xticklabels([x[1] for x in ARMS], fontsize=8); a.set_ylabel('누름 → 첫 그림(초)')
a.set_title('Safari 엔진(WebKitGTK 2.52) · 존 소켓 42.5 KB/s · ?lag=30')
# ③④ 한 시간 걷기
for k, lab, c in ARMS[:3]:
    try: o = J(f'mem-{k}.json')
    except Exception: continue
    P = [p for p in o['pts']]
    xs = [p['done'] * (o.get('route') or {}).get('dist', 230400) / 1024 for p in P]
    ax[1][0].plot(xs, [p['heapMB'] for p in P], '-o', color=c, ms=3, label=lab)
    ax[1][1].plot(xs, [p['roads'] / 1000 for p in P], '-o', color=c, ms=3, label=lab)
ax[1][0].set_xlabel('걸은 거리(청크 = 1,024 px · 한 시간 걷기 = 225 청크)'); ax[1][0].set_ylabel('JS 힙(가득 청소 뒤 · MB)'); ax[1][0].set_title('한 시간 걷는 봇 — 클라 메모리(크롬 헤드리스)'); ax[1][0].legend(fontsize=8)
ax[1][1].set_xlabel('걸은 거리(청크)'); ax[1][1].set_ylabel('클라가 쥔 길 칸(천)'); ax[1][1].set_title('클라가 쥔 길 칸 — 버림이면 둘레 5 × 5 만'); ax[1][1].legend(fontsize=8)
fig.suptitle('T1529 — 길 둘레 켬 기본 · 버림 · 접속 첫 묶음', fontsize=13)
fig.tight_layout(); fig.savefig(OUT, dpi=110)
print('ok', OUT)
