import json, sys, statistics as st
tag_on, tag_off = sys.argv[1], sys.argv[2]
R='/tmp/t1519run/'
def L(p):
    try: return json.load(open(p))
    except Exception as e: return None
on19, on55, off55, off19 = L(R+tag_on+'.p19.json'), L(R+tag_on+'.p55.json'), L(R+tag_off+'.p55.json'), L(R+tag_off+'.p19.json')
def eight(tag):
    import glob
    fs=glob.glob(R+tag+'.d/*.json')
    for f in fs:
        j=L(f)
        if j and 'eight' in j: return j
    return None
eon, eoff = eight(tag_on), eight(tag_off)
out={}
if eon and eoff:
    out['pop']=(eon['eight']['pop'], eoff['eight']['pop'], round(eon['eight']['pop']/eoff['eight']['pop'],3)); out['empty']=(eon.get('empty'), eoff.get('empty'))
    out['eight_on']=eon['eight']; out['eight_off']=eoff['eight']
d55=on55['days']; f55=off55['days']
out['cut_on']=d55[-1]['v']['cut']; out['cut_off']=f55[-1]['v']['cut']; out['days']=(d55[-1]['d'], f55[-1]['d'])
out['xMed_on']=d55[-1]['v']['xMed']; out['xMed_off']=f55[-1]['v']['xMed']
out['iso']=(d55[-1]['iso'], f55[-1]['iso']); out['fin']=(d55[-1]['finPairs'], f55[-1]['finPairs'])
# 날 표
tab=[]
for dd in [30,100,200,274,300,400]:
    a=[r for r in d55 if r['d']==dd]; b=[r for r in f55 if r['d']==dd]
    c=[r for r in on19['days'] if r['d']==dd]
    if a and b: tab.append((dd, a[0]['pop'], b[0]['pop'], round(a[0]['pop']/b[0]['pop'],3), a[0]['v']['xMed'], b[0]['v']['xMed'], a[0]['v']['cut'], b[0]['v']['cut'], c[0]['t'] if c and 't' in c[0] else None))
out['tab']=tab
# 땔감 모자람
def fs(p):
    if not p: return None
    s=sum(r['fuelShort'] for r in p['days']); v=sum(r['vils'] for r in p['days']); return round(100*s/max(1,v),1)
out['fuel']=(fs(on19), fs(off19))
last=on19['last']
giv=[s['givers'] for s in last]; out['givers_med']=st.median(giv); out['givers_dist']={k:giv.count(k) for k in sorted(set(giv))}
out['users_med']=st.median([s['users'] for s in last])
out['noUse']=[(s['i'],s['cut'],s['x']) for s in last if s['users']==0]
# 빈도 ↔ 보탠 몫 (다리마다 쓰는 마을의 V 와 보탠 몫) — 스피어만
pairs=[]
for s in last:
    g=s['given']; tot=sum(g.values())
    if tot<=0: continue
    for vid,u in s['u'].items():
        pairs.append((u['V'], g.get(vid,0)/tot, u['f'], u['obs'], u['h'], u['S'], u['P0']))
def rank(a):
    o=sorted(range(len(a)), key=lambda i:a[i]); r=[0]*len(a)
    i=0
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
    return round(num/den,3) if den else None
out['rho_V_share']=sp([p[0] for p in pairs],[p[1] for p in pairs]); out['npairs']=len(pairs)
out['rho_MC_share']=sp([p[4]+p[6] for p in pairs],[p[1] for p in pairs])
# f vs obs
fo=[(u['f'],u['obs']) for s in last for u in s['u'].values() if u['V']>0]
out['f_obs']=(round(sum(a for a,b in fo),2), round(sum(b for a,b in fo),2), sp([a for a,b in fo],[b for a,b in fo]))
# 틈
gaps=[(s['dSoc']-s['dPriv']) for s in last if s['dSoc'] is not None]
out['gap']=(round(st.median(gaps),4) if gaps else None, round(max(gaps),4) if gaps else None, len(gaps))
out['dPriv_med']=st.median([s['dPriv'] for s in last if s['dPriv'] is not None]) if gaps else None
out['dSoc_med']=st.median([s['dSoc'] for s in last if s['dSoc'] is not None]) if gaps else None
t=on19['days'][-1]['t']; out['t']=t
out['pile']=round(sum(s['pile'] for s in last),1); out['transit']=round(sum(s['transit'] for s in last),1)
out['givenTot']=round(sum(sum(s['given'].values()) for s in last),1)
# 머무는 자리 표: 쓰는 마을 수 구간 × 끝 x
rows=[]
for s in last: rows.append((s['users'], s['x'], s['cut'], s['givers']))
bins={}
for u,x,c,g in rows:
    b='0' if u==0 else ('1-5' if u<=5 else ('6-15' if u<=15 else ('16-30' if u<=30 else '31+')))
    bins.setdefault(b,[]).append((x,c,g))
out['stay']={b:(len(v), round(st.median([a for a,_,_ in v]),3), sum(1 for _,c,_ in v if c), st.median([g for _,_,g in v])) for b,v in bins.items()}
# 겨울 · 계절: 날마다 took 차이
print(json.dumps(out, ensure_ascii=False, indent=0))
