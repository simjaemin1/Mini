# T2048 겨울표 셈: python3 table48.py <팔 이름=o48 파일> ...  (n91 파일은 같은 obs 폴더)
import json,sys,os
def load(p):
    o=json.load(open(p)); n=None
    q=p.replace('o48-','n91-')
    if os.path.exists(q): n=json.load(open(q))
    return o,n
def summ(name,p):
    o,n=load(p); V=o['vday']; ds=sorted(V,key=int); d0,d1=ds[0],ds[-1]
    N=o['nights']; r={}
    r['arm']=name; r['days']=f"{d0}~{d1}"
    r['bodyNights']=len(N)
    r['h75']=sum(1 for x in N if x[4] is not None and x[4]<75)
    r['h50']=sum(1 for x in N if x[4] is not None and x[4]<50)
    r['h25']=sum(1 for x in N if x[4] is not None and x[4]<25)
    dark=[x for x in N if x[2] is not None and x[2]<0.01]
    r['darkBN']=len(dark); r['darkNights']=len(set(x[0] for x in dark))
    dv={}
    for x in dark: dv[x[1]]=dv.get(x[1],0)+1
    r['darkVil']=len(dv)
    r['deaths']=len(o['deaths']); r['deathVil']=sorted(set(x[3] for x in o['deaths']))
    pop0=sum(v[1] for v in V[d0].values()); pop1=sum(v[1] for v in V[d1].values())
    fd=sum(V[d1][k][5]-V[d0].get(k,V[d1][k])[5] for k in V[d1]); em=sum(V[d1][k][6]-V[d0].get(k,V[d1][k])[6] for k in V[d1]); nat=sum(V[d1][k][9]-V[d0].get(k,V[d1][k])[9] for k in V[d1])
    r.update(pop0=pop0,pop1=pop1,starve=fd,emig=em,nat=nat,births=pop1-pop0+em+fd+nat+r['deaths'])
    r['lj0']=sum(v[4] for v in V[d0].values()); r['lj1']=sum(v[4] for v in V[d1].values())
    r['ljAvg']=round(sum(sum(v[4] for v in V[d].values()) for d in ds)/len(ds),1)
    r['wood1']=round(sum(v[2] for v in V[d1].values())); r['woodAvg']=round(sum(sum(v[2] for v in V[d].values()) for d in ds)/len(ds))
    r['empty']=[V[d1][k][0] for k in V[d1] if V[d1][k][1]==0]
    r['darkVilWood']={V[d1].get(str(k),V[d1].get(k,['?']))[0] if (str(k) in V[d1] or k in V[d1]) else str(k):c for k,c in sorted(dv.items(),key=lambda t:-t[1])[:12]}
    if n: r['n91bin0']=n['bin'][0]['nights']; r['n91nights']=sum(1 for d,v in n['byDay'].items() if v[0]>0); r['n91tot']=len(n['byDay'])
    if 'fake' in o: r['fake']=o['fake']
    return r
for a in sys.argv[1:]:
    print(json.dumps(summ(os.path.basename(a),a),ensure_ascii=False))
