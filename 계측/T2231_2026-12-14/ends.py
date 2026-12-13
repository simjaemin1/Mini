import json,sys,glob
for fn in sys.argv[1:]:
  L=[json.loads(l) for l in open(fn)]
  E=[x for x in L if x['k']=='end']; d=[x for x in L if x['k']=='day']
  print('##',fn,'last day',d[-1]['day'] if d else None,'tot',d[-1]['tot'] if d else None)
  for e in E:
    n0=e.get('n0') or [0,0]
    print(f"W{e['id']} {e.get('atk')}→{e.get('def')} d{e['day']} why={e['why']} win={e['winner']} n0={n0} ratio={round(n0[0]/max(1,n0[1]),2)} alive={e['alive']} on={e.get('on')} t={round(e.get('t') or 0)} contact={e.get('contactT') and round(e['contactT'])} rout={e.get('rout')} fw={e.get('fw')} outMax={e.get('outMaxA')}/{e.get('outMaxB')} kill={e.get('kill')} comp={e.get('comp')}")
