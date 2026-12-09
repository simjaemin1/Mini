import json,os
def s(f):
    R=json.load(open(f'/tmp/t1725/{f}_raw.json')); W=R['wl']
    last=max(r[0] for r in W); rows=[r for r in W if r[0]==last]
    vd=R['vd']; stv=sum(1 for r in vd if r[2]>0 and r[3]<r[2])
    fd=sum(r[15] for r in rows); fel=sum(r[3] or 0 for r in W); ship=sum(r[9] or 0 for r in W); dec=sum(r[8] or 0 for r in W)
    lj=sum(r[21] for r in W if r[0]>350)/50
    return dict(pop=sum(r[2] for r in rows),fd=fd,stv=stv,empty=sum(1 for r in rows if r[2]==0),벰=round(fel),보냄=round(ship),썩음=round(dec),나무꾼=round(lj))
for f,n in (('f','ⓕ 끔'),('q','ⓠ 세 줄 켬'),('qk','ⓠ 남길 양만 종전'),('qp','ⓠ 짐 떠난 뒤 값만 종전'),('qr','ⓠ 귀환 글럿만 종전')):
    if os.path.exists(f'/tmp/t1725/{f}_raw.json'): print(n, s(f))
print('ⓠ 첫 판(세 줄 종전 = 7fd9971c6): 인구 3,928 · 굶어 죽음 216 · 굶는 마을-날 738 · 빈 1 · 벰 87,618 · 보냄 42,183 · 썩음 17,513 · 나무꾼 177')
