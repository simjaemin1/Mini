import json,glob,os,collections
for n in sorted(glob.glob('/home/user/t2503/run-s*[1-9]*[1-9]'),key=os.path.getmtime):
  try: d=json.load(open(n+'/run.json'))
  except Exception: continue
  G=d['guests']; t0=min(a[0] for g in G for a in g['asks'])
  print('==',os.path.basename(n))
  for g in G:
    A=[((t-t0)/1000,k) for t,k in g['asks']]
    sw=next((round(s['start']) for s in g['segs'] if '돌도끼' in s['item'] or '흑요석' in s['item']),None)
    print(' ',g['vname'],'40초까지 물음',dict(collections.Counter(k for t,k in A if t<40 and k[0]!='<')),'ores',[(round(t,1),k) for t,k in A if 'ores' in k][:8],'새칸 묻기',len(g['here']),'첫',round((g['here'][0]-t0)/1000,1) if g['here'] else None,'바꿈',sw)
