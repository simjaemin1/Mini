import json, sys
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib import font_manager as fm
fm.fontManager.addfont('/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc')
plt.rcParams['font.family'] = 'Noto Sans CJK JP'
on=json.load(open('/tmp/t1519run/y15on.p19.json')); off=json.load(open('/tmp/t1519run/y15off.p55.json')); on55=json.load(open('/tmp/t1519run/y15on.p55.json'))
out=sys.argv[1]; show=[int(x) for x in sys.argv[2].split(',')]; barb=int(sys.argv[3])
snaps=on['sites10']; T=[s['d'] for s in snaps]
fig,(a0,a1,a2)=plt.subplots(3,1,figsize=(12,11.5))
a0.plot([r['d'] for r in on55['days']],[r['v']['cut'] for r in on55['days']],color='#1f4e79',lw=2,label='T1519 켬 — 쓰는 마을이 다 같이(끝 27/87 · 되살림 69)')
a0.plot([r['d'] for r in off['days']],[r['v']['cut'] for r in off['days']],color='#c0392b',lw=2,ls='--',label='T1519 끔 = T1455(놓은 마을만 · 잉여만 — 끝 86/87)')
a0.set_ylabel('끊긴 다리(87 가운데)'); a0.grid(alpha=0.3); a0.legend(fontsize=9); a0.set_xlabel('판 날(다리 시계 × 20 — 400날 ≈ 22해)')
a0.set_title('T1519 그림 ③ — 15해 압축 판(시드 1020 · 지름길 87 을 첫날 다 세움)',fontsize=12)
cm=plt.get_cmap('tab10')
for j,bi in enumerate(show):
    X=[next(x['x'] for x in s['s'] if x['i']==bi) for s in snaps]
    U=snaps[-1]['s'][[x['i'] for x in snaps[-1]['s']].index(bi)]
    a1.plot(T,X,color=cm(j),lw=1.8,label=f'다리 {bi} — 쓰는 마을 {U["users"]} · 보탠 마을 {U["givers"]}')
a1.set_ylabel('내구도(10날마다)'); a1.set_ylim(0,1.05); a1.grid(alpha=0.3); a1.legend(fontsize=8.5,ncol=2); a1.set_xlabel('판 날')
last=[s for s in on['last'] if s['i']==barb][0]
items=sorted(last['given'].items(), key=lambda kv:-kv[1])
V={k:last['u'].get(k,{}).get('V',0) for k,_ in items}
a2.bar(range(len(items)),[v for _,v in items],color='#27ae60')
a2.set_xticks(range(len(items))); a2.set_xticklabels([f'마을 {k}\nV {V[k]:.2f}' for k,_ in items],fontsize=8)
a2.set_ylabel('보탠 통나무(400날 누계)'); a2.grid(alpha=0.3,axis='y')
a2.set_title(f'다리 {barb} 를 보탠 마을 {len(items)}곳 — 몫은 V(하루 값)만이 아니라 그 마을 통나무 값 + 나르는 품이 가른다(끝날 V)',fontsize=10.5)
fig.tight_layout(); fig.savefig(out,dpi=110)
