# T2078 ① — 마을마다 syncVillageClothes(villages.js:3531) 배정을 저장본에서 그대로 셈: 입는 사람 = min(몸, floor(곳간 옷)) · 재질 = 곳간[m] × CLOTH_MATS[m] 비율로 칸 한가운데
import sqlite3,json,sys,math
W={'fur':1.5,'hide':1.0,'leather':1.0,'hemp':0.6,'ramie':0.55}   # economy-sim.js:5023
WARM={'fur':45,'hide':23,'leather':23,'hemp':17,'ramie':19}      # clothes.warmthOf(mat) · T516 켬
DARK=['어촌13','농촌3','어촌15','광산2','광산4','농촌20','어촌3','어촌11']
c=sqlite3.connect(f'file:{sys.argv[1]}?mode=ro',uri=True)
print('| 마을 | 사람 | 곳간 옷 | 입은 몸 | 맨몸 | 재질(입은 몸) | 입은 몸 방한 평균 |'); print('|---|---|---|---|---|---|---|')
T={'n':0,'w':0}
for (name,es) in c.execute('select name,econ_state from villages'):
  e=json.loads(es); st=e.get('storage') or {}; N=len(e.get('npcs',[]))
  mats=sorted([(m,st.get(m,0)*W[m]) for m in W if st.get(m,0)*W[m]>0],key=lambda x:(-x[1],x[0])); H=sum(w for _,w in mats)
  wear=max(0,min(N,math.floor(st.get('clothes',0))))
  cnt={}
  for i in range(wear):
    mat='hemp'
    if H>0:
      q=(i+0.5)/wear*H; acc=0
      for m,w in mats:
        acc+=w
        if q<=acc: mat=m; break
    cnt[mat]=cnt.get(mat,0)+1
  T['n']+=N; T['w']+=wear
  if name in DARK:
    aw=sum(WARM[m]*k for m,k in cnt.items())/wear if wear else 0
    print(f"| {name} | {N} | {st.get('clothes',0):.1f} | {wear} ({100*wear/N:.0f} %) | {N-wear} | "+' · '.join(f'{m} {k}' for m,k in sorted(cnt.items(),key=lambda x:-x[1]))+f" | {aw:.1f} |")
print(f"\n51마을: 사람 {T['n']} · 입은 몸 {T['w']} ({100*T['w']/T['n']:.1f} %)")
