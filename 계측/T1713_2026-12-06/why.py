import json, collections as C
DD='/tmp/t1713'; GRAIN={'food','wheat','rice','barley','millet','cooked_food'}
R={n:json.load(open(f'{DD}/{n}_raw.json')) for n in 'fij'}
def flows(n):
    inn=C.Counter(); out=C.Counter(); allin=C.Counter(); allout=C.Counter(); food_in=C.Counter(); food_out=C.Counter()
    for x,u,y in zip(R[n]['it'],R[n]['it2'],R[n]['it3']):
        if not x[3]: continue
        phi=y[6] or 0
        if x[2] in GRAIN: out[x[1]]+=u*(phi or 1); inn[x[4]]+=u*(phi or 1)
        if phi>0: food_out[x[1]]+=u*phi; food_in[x[4]]+=u*phi
    return inn,out,food_in,food_out
def per_v(n):
    VD={}; 
    for r in R[n]['vd']: VD[(r[0],r[1])]=r
    st=C.Counter(); dead=C.Counter(); pop0={}; pop1={}; births=C.Counter(); harv=C.Counter()
    by=C.defaultdict(list)
    for (d,i),r in VD.items():
        by[i].append(r); dead[i]+=r[4]; harv[i]+=r[14]
        if r[2]>0 and r[3]<r[2]: st[i]+=1
    for i,rs in by.items():
        rs.sort(key=lambda r:r[0]); pop0[i]=rs[0][2]; pop1[i]=rs[-1][2]
        for p,x in zip(rs,rs[1:]): births[i]+=max(0,x[2]-p[2]+x[5])
    return st,dead,pop0,pop1,births,harv
names=R['i']['vName']
Fi=flows('i'); Fj=flows('j'); Pi=per_v('i'); Pj=per_v('j')
assert R['i']['vName']==R['j']['vName']
nets_i={i:Fi[2][i]-Fi[3][i] for i in range(len(names))}
nets_j={i:Fj[2][i]-Fj[3][i] for i in range(len(names))}
print('ⓘ 식량 짐 합(φ 환산):', round(sum(Fi[3].values())), ' ⓙ:', round(sum(Fj[3].values())))
print('ⓘ 곡식 짐 합:', round(sum(Fi[1].values())), ' ⓙ:', round(sum(Fj[1].values())))
rows=[]
for i,nm in enumerate(names):
    rows.append((Pj[0][i], nm, Pi[0][i], Pj[1][i], round(nets_i[i]), round(nets_j[i]), Pi[3].get(i), Pj[3].get(i), Pi[4][i], Pj[4][i], round(Pi[5][i]), round(Pj[5][i])))
rows.sort(reverse=True)
print('ⓙ 굶는날 | 마을 | ⓘ 굶는날 | ⓙ 굶어죽음 | ⓘ 식량 순유입 | ⓙ 순유입 | 끝인구 ⓘ ⓙ | 출생 ⓘ ⓙ | 거둠 ⓘ ⓙ')
for r in rows[:14]: print(r)
# 분류: ⓘ 에서 식량 순유입 > 0(받는 마을) 이었던 마을
recv=[i for i in range(len(names)) if nets_i[i]>0]; send=[i for i in range(len(names)) if nets_i[i]<=0]
for lab,S in (('ⓘ 받던 마을',recv),('ⓘ 보내던 마을',send)):
    print(lab, len(S), '· ⓙ 굶는 마을-날', sum(Pj[0][i] for i in S), '· ⓙ 굶어 죽음', sum(Pj[1][i] for i in S),
      '· 순유입 ⓘ→ⓙ', round(sum(nets_i[i] for i in S)), '→', round(sum(nets_j[i] for i in S)),
      '· 출생 ⓘ→ⓙ', sum(Pi[4][i] for i in S), '→', sum(Pj[4][i] for i in S))
print()
def jobs(n,i):
    rs=[r for r in R[n]['vd'] if r[1]==i]; L=len(rs) or 1
    f=sum(r[8] for r in rs)/L; fi=sum(r[9] for r in rs)/L; N=sum(r[2] for r in rs)/L
    pg=sum(r[14] for r in rs); pf=sum(r[15] for r in rs); pm=sum(r[16] for r in rs); po=sum(r[17] for r in rs)
    return f,fi,N,pg,pf,pm,po
top=[r for r in rows if r[0]>=11]
idx={nm:i for i,nm in enumerate(names)}
print('마을 | 농부 평균 ⓘ→ⓙ | 어부 ⓘ→ⓙ | 사람 ⓘ→ⓙ | 곡식·물고기·고기·그밖 거둠 ⓘ → ⓙ')
for r in top:
    i=idx[r[1]]; a=jobs('i',i); b=jobs('j',i)
    print(r[1], f'{a[0]:.1f}→{b[0]:.1f}', f'{a[1]:.1f}→{b[1]:.1f}', f'{a[2]:.0f}→{b[2]:.0f}', [round(x) for x in a[3:]], '→', [round(x) for x in b[3:]])
tot=lambda n:[round(sum(r[k] for r in R[n]['vd'])) for k in (14,15,16,17)]
print('세계 합 ⓘ', tot('i'), ' ⓙ', tot('j'), ' ⓕ', tot('f'))
F=lambda n: sum(r[8] for r in R[n]['vd'])/200
print('농부 마을-날 평균 합 ⓕ ⓘ ⓙ', round(F('f')), round(F('i')), round(F('j')))
print()
for n in 'ij':
    st,dead,_,_,_,_=per_v(n)
    tot=sum(st.values()); fish=sum(v for i,v in st.items() if names[i].startswith('어촌'))
    fa=sum(r[8] for r in R[n]['vd'] if names[r[1]].startswith('어촌'))/200; fi=sum(r[9] for r in R[n]['vd'] if names[r[1]].startswith('어촌'))/200
    pg=sum(r[14] for r in R[n]['vd'] if names[r[1]].startswith('어촌')); pf=sum(r[15] for r in R[n]['vd'] if names[r[1]].startswith('어촌'))
    print(n, '굶는 마을-날', tot, '어촌', fish, f'({100*fish/max(1,tot):.0f} %)', '· 어촌 농부 평균 합', round(fa), '어부', round(fi), '· 어촌 곡식 거둠', round(pg), '물고기', round(pf), '· 굶어 죽음 어촌', sum(v for i,v in dead.items() if names[i].startswith('어촌')))
print('어촌 수', sum(1 for x in names if x.startswith('어촌')))
