import json,re,sys
S='/mnt/project-files/'
R=[("T2493 첫","T2493/run-autumn"),("T2493 둘","T2493/run-autumn2"),("T2493 옛 판틀","T2493/run-autumnold"),("T2493 겨울 첫","T2493/run-winter"),("T2493 겨울 둘","T2493/run-winter2"),("T2496 겨울 둘","T2496/run-winter2"),("T2496 겨울 셋","T2496/run-winter3"),("T2498 가을 첫","T2498/run-autumn1"),("T2498 가을 둘","T2498/run-autumn2"),("T2498 겨울 첫","T2498/run-winter1"),("T2498 겨울 둘","T2498/run-winter2"),("T2500 앞머리 첫","T2500/run-before1"),("T2500 앞머리 둘","T2500/run-before2"),("T2500 겨울 첫","T2500/run-winter1"),("T2500 겨울 둘","T2500/run-winter2"),("T2500 겨울 셋","T2500/run-winter3")]
for v in ("임업1","어촌1","광산4","임업2"):
  print('\n'+v)
  for n,f in R:
    try: G=json.load(open((S+f)+'/run.json'))['guests']
    except Exception: continue
    for g in G:
      if g['vname']!=v: continue
      b=[s['body'] for s in g['segs']]; m=g['ms']; ms=lambda k:round(m[k]/60,1) if k in m else '없음'
      back=0; segs=g['segs']
      for i in range(1,len(segs)):
        if '마을로 가기' in segs[i-1]['item'] and '마을로 가기' not in segs[i]['item'] and re.search('배가 고픕|목이 마릅|몸이 춥|배를 더',segs[i]['guide']): back+=1
      print(f"  {n}: 부탁 {ms('부탁 채움')} 집터 {ms('집터')} 움집 {ms('움집')} 추위최고 {max([x['cold'] for x in b]+[x.get('cold') or 0 for x in g['gauges']]):.3f} 체력 {min(x['hp'] for x in b)} 허기최저 {min(x['hunger'] for x in b)} 목마름최저 {min(x['thirst'] for x in b)} 길끊김 {back}")
