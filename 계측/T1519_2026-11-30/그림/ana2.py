import json, statistics as st
d=json.load(open('/tmp/t1519run/y15on.p19.json'))
last=d['last']
exec(open('/tmp/claude-0/t19/ana.py').read().split('def rank(a):')[1].join(['def rank(a):','']) if False else '')
def rank(a):
    o=sorted(range(len(a)), key=lambda i:a[i]); r=[0]*len(a); i=0
    while i<len(a):
        j=i
        while j+1<len(a) and a[o[j+1]]==a[o[i]]: j+=1
        for k in range(i,j+1): r[o[k]]=(i+j)/2
        i=j+1
    return r
def sp(x,y):
    if len(x)<3: return None
    rx,ry=rank(x),rank(y); mx,my=st.mean(rx),st.mean(ry)
    num=sum((a-mx)*(b-my) for a,b in zip(rx,ry)); den=(sum((a-mx)**2 for a in rx)*sum((b-my)**2 for b in ry))**0.5
    return num/den if den else None
# 다리마다: 쓰는 마을(보탠 적 있거나 지금 쓰는) V/MC 와 보탠 몫 — 다리 안 상관의 가운데
per=[]; topV=0; nb=0; share_top=[]
for s in last:
    g=s['given']; tot=sum(g.values())
    if tot<=0: continue
    us=[(vid,u) for vid,u in s['u'].items()]
    if len(us)<3: continue
    xs=[u['V'] for vid,u in us]; ys=[g.get(vid,0)/tot for vid,u in us]
    r=sp(xs,ys); 
    if r is not None: per.append(r)
    nb+=1
    best=max(us,key=lambda kv:kv[1]['V'])[0]
    if max(g,key=g.get)==best: topV+=1
    share_top.append(max(g.values())/tot)
print('bridges',nb,'per-bridge spearman V~share median',round(st.median(per),3),'mean',round(st.mean(per),3))
print('top giver == top V user', topV, '/', nb, ' top giver share median', round(st.median(share_top),3))
# 틈 — 10날마다 표본(쓰는 마을이 있는 다리)
g=[x['dSoc']-x['dPriv'] for snap in d['sites10'] for x in snap['s'] if x['dSoc'] is not None and x['users']>0]
dp=[x['dPriv'] for snap in d['sites10'] for x in snap['s'] if x['dPriv'] is not None and x['users']>0]
ds=[x['dSoc'] for snap in d['sites10'] for x in snap['s'] if x['dSoc'] is not None and x['users']>0]
print('gap samples',len(g),'median dPriv',round(st.median(dp),3),'dSoc',round(st.median(ds),3),'gap med',round(st.median(g),3))
# 끝 100날 다리 x 가운데 · 끊긴 다리 · 되살림
xs=[x['x'] for snap in d['sites10'] if snap['d']>=300 for x in snap['s']]
print('x median last100', round(st.median(xs),3))
# 머무는 자리: 끝 100 날 다리마다 x 평균 · 쓰는 마을 수 · 보탠 마을 수 · 가장 가까운 쓰는 마을 거리
rows=[]
for s in last:
    xm=st.mean([x['x'] for snap in d['sites10'] if snap['d']>=300 for x in snap['s'] if x['i']==s['i']])
    hs=[u['px'] for u in s['u'].values()]; Ss=[u['S'] for u in s['u'].values()]; Vs=[u['V'] for u in s['u'].values()]
    rows.append((s['i'], s['users'], s['givers'], round(xm,3), min(hs) if hs else None, max(Ss) if Ss else None, round(sum(Vs),2)))
import math
def tbl(key, bins, name):
    print(name)
    for lo,hi in bins:
        sel=[r for r in rows if r[key] is not None and lo<=r[key]<hi]
        if sel: print(f'  [{lo},{hi}) n={len(sel)} x끝100날가운데={st.median([r[3] for r in sel]):.3f} 0인것={sum(1 for r in sel if r[3]<0.01)} 보탠마을가운데={st.median([r[2] for r in sel])}')
tbl(1,[(0,1),(1,6),(6,16),(16,31),(31,99)],'쓰는 마을 수')
tbl(4,[(0,3200),(3200,9600),(9600,32000),(32000,1e9)],'가장 가까운 쓰는 마을 곳간까지 px')
tbl(5,[(0,50),(50,200),(200,800),(800,1e9)],'쓰는 마을 가운데 가장 넉넉한 곳간 통나무')
tbl(6,[(0,1),(1,5),(5,20),(20,1e9)],'쓰는 마을 V 합(하루 값)')
# 거꾸로 고리: 끊긴 다리의 쓰는 마을 V — 끊기기 전 · 뒤 (sites 의 u 는 끝값뿐) → 끊긴 다리 27 의 끝 V 합
cutV=[r[6] for r,s in zip(rows,last) if s['cut']]; liveV=[r[6] for r,s in zip(rows,last) if not s['cut']]
print('cut bridges V sum median', round(st.median(cutV),2) if cutV else None, 'live', round(st.median(liveV),2))
# 계절: 날마다 took 증가 — 겨울(달력 겨울: 날 274~364 은 12~2월?) 대략
days=d['days']
inc=[(r['d'], r['t']['took']) for r in days if 't' in r]
w=[]
for (a,b),(c,e) in zip(inc,inc[1:]): w.append((c,e-b))
import collections
by=collections.defaultdict(list)
for dd,v in w: by[(dd%365)//91].append(v)
print('took per day by quarter-of-year(0=봄 3~5월)', {k:round(st.mean(v),2) for k,v in sorted(by.items())})
fs=[(r['d'],r['fuelShort']/max(1,r['vils'])) for r in days]
