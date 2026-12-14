from pathlib import Path
import subprocess,json,re,hashlib
out=Path(__file__).resolve().parent
def read(ref,f):return subprocess.check_output(['git','show',ref+':'+f],text=True)
base=subprocess.check_output(['git','merge-base','HEAD','origin/main'],text=True).strip()
a,o,t=[json.loads(read(r,'scripts/ci-class.json'))['rows'] for r in (base,'HEAD','origin/main')];rows={};bad=[]
for k in sorted(set(a)|set(o)|set(t)):
 b,x,y=a.get(k),o.get(k),t.get(k)
 if x==y or y==b:v=x
 elif x==b:v=y
 else:bad.append(k);continue
 if v is not None:rows[k]=v
assert not bad,bad
proof={'base':base,'baseRows':len(a),'ourRows':len(o),'mainRows':len(t),'mergedRows':len(rows),'semanticConflicts':bad,'oursOnly':sorted(set(o)-set(t)),'mainOnly':sorted(set(t)-set(o))}
d=json.loads(read('origin/main','scripts/ci-class.json'));d['rows']=rows;Path('scripts/ci-class.json').write_text(json.dumps(d,ensure_ascii=False,indent=1)+'\n');(out/'class-merge.json').write_text(json.dumps(proof,ensure_ascii=False,indent=2)+'\n')
Path('.github/workflows/regress-unit.yml').write_text(read('origin/main','.github/workflows/regress-unit.yml'))
pat=re.compile(r'<<<<<<< HEAD\n(.*?)=======\n(.*?)>>>>>>> origin/main\n',re.S)
f=Path('server/villages.js');s=f.read_text();n=0
for m in list(pat.finditer(s))[::-1]:
 x,y=m.group(1),m.group(2)
 if 'o.bodyExit = _t1608ExitPack' in x:
  z=y.replace('o.$at = C.at;', 'o.bodyExit = _t1608ExitPack(vil, C); o.$at = C.at;')
 elif '_t1608ExitRestore' in x:z=x+y
 elif x.strip()=='try {' and '_t2200Pend' in y:z=x+y
 else:raise AssertionError((x,y))
 s=s[:m.start()]+z+s[m.end():];n+=1
assert n==3;f.write_text(s)
f=Path('server/zone.js');s=f.read_text();ms=list(pat.finditer(s));assert len(ms)==1;m=ms[0];x,y=m.group(1),m.group(2);assert 'beginNpcRebuild' in x and '_t2002Drop' in y;z=x+'    _t2002Drop();   // Keep main floor-cache invalidation after the selective NPC row rebuild.\n';s=s[:m.start()]+z+s[m.end():];f.write_text(s)
f=Path('server/zone-local-db.js');s=f.read_text();ms=list(pat.finditer(s));assert len(ms)==1;m=ms[0];x,y=m.group(1),m.group(2);assert s[m.end():].startswith('}\n');h=x[x.index('// No migration:'):];z=y+'}\n'+h+'}\n';s=s[:m.start()]+z+s[m.end()+2:];f.write_text(s)
# No changes to S4's early body installation or ore/vein binding blocks.
def section(s,a,b):i=s.index(a);return s[i:s.index(b,i)]
checks={}
for name,f,a,b in [('prepareBodies','server/war-snapshot-host.js','function prepareBodies(','\nfunction restore('),('oreVein','server/zone.js',"if (process.env.T1340_RESUME_EXACT !== '0') SimVillages.t742Bind('zone.t1382OreOff'", "if (process.env.T1340_RESUME_EXACT !== '0') SimVillages.t742Bind('zone.t1382Ord'")]:
 value=section(Path(f).read_text(),a,b);assert value==section(read('origin/main',f),a,b),name;checks[name]={'matchesMain':True,'sha256':hashlib.sha256(value.encode()).hexdigest()}
(out/'protected-main-regions.json').write_text(json.dumps(checks,indent=2)+'\n');print('resolved; class rows',len(rows),'meaning conflicts0; S4 regions match main')
