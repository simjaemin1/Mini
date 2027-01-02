import json,glob,os
for n in sorted(glob.glob('/home/user/t2503/run-s*'),key=os.path.getmtime):
  try: d=json.load(open(n+'/run.json'))
  except Exception: print(n[-6:],'?',os.listdir(n)); continue
  g=[g for g in d['guests'] if g['vname']=='광산4'][0]
  sw=next((round(s['start']) for s in g['segs'] if '돌도끼' in s['item'] or '흑요석' in s['item']),None)
  go=next((round(s['start']) for s in g['segs'] if '어촌' in s['item']),None)
  print(n[-6:],'이웃길',go,'흑요석',sw,'ores',(g.get('lat')or{}).get('ores'),'tree',(g.get('lat')or{}).get('tree'),'끝',round(g['segs'][-1]['start']),g['segs'][-1]['item'])
