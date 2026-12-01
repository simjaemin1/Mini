#!/usr/bin/env python3
# 하네스 글자 닻 훑기 — scripts/test-*.js 의 문자열 · 정규식 리터럴이 제품 파일(바뀐 것)에서 몇 번 맞는지 base ↔ new 로 견준다.
# 쓰는 법: anchor-scan.py <repo> <base-rev> <파일>...   (new = 작업 트리)
import sys, re, subprocess, os, glob
repo, base, files = sys.argv[1], sys.argv[2], sys.argv[3:]
def git_show(rev, f):
    try: return subprocess.run(['git','-C',repo,'show',f'{rev}:{f}'],capture_output=True,check=True).stdout.decode('utf-8','replace')
    except subprocess.CalledProcessError: return ''
B = {f: git_show(base, f) for f in files}
N = {f: open(os.path.join(repo,f),encoding='utf-8',errors='replace').read() for f in files}
def lits(src):
    out=[]; i=0; n=len(src); prev=''
    while i<n:
        c=src[i]
        if src.startswith('//',i): j=src.find('\n',i); i=n if j<0 else j; continue
        if src.startswith('/*',i): j=src.find('*/',i+2); i=n if j<0 else j+2; continue
        if c in '\'"`':
            q=c; j=i+1; buf=[]; tpl=False
            while j<n and src[j]!=q:
                if src[j]=='\\' and j+1<n: buf.append(src[j:j+2]); j+=2; continue
                if q=='`' and src.startswith('${',j): tpl=True
                buf.append(src[j]); j+=1
            s=''.join(buf)
            if not tpl: out.append(('s',s))
            i=j+1; prev='x'; continue
        if c=='/' and prev in '(,=:[!&|?{};' :
            j=i+1; cls=False; ok=False
            while j<n and src[j]!='\n':
                if src[j]=='\\': j+=2; continue
                if src[j]=='[': cls=True
                elif src[j]==']': cls=False
                elif src[j]=='/' and not cls: ok=True; break
                j+=1
            if ok:
                k=j+1
                while k<n and src[k].isalpha(): k+=1
                out.append(('r',src[i+1:j],src[j+1:k])); i=k; prev='x'; continue
        if not c.isspace(): prev=c
        i+=1
    return out
def unesc(s):
    try: return bytes(s,'utf-8').decode('unicode_escape').encode('latin-1').decode('utf-8')
    except Exception: return s.replace("\\'","'").replace('\\"','"').replace('\\\\','\\').replace('\\n','\n')
def cnt(kind, lit, text, flags=''):
    if kind=='s': return text.count(lit)
    try:
        f=0
        if 'i' in flags: f|=re.I
        if 'm' in flags: f|=re.M
        if 's' in flags: f|=re.S
        p=re.sub(r'\(\?<([A-Za-z_]\w*)>',r'(?P<\1>',lit)
        return len(re.findall(p,text,f))
    except re.error: return None
def diffparts(f):
    out=subprocess.run(['git','-C',repo,'diff','-U0',base,'--',f],capture_output=True).stdout.decode('utf-8','replace')
    rm=[];ad=[]
    for ln in out.split('\n'):
        if ln.startswith('---') or ln.startswith('+++'): continue
        if ln.startswith('-'): rm.append(ln[1:])
        elif ln.startswith('+'): ad.append(ln[1:])
    return '\n'.join(rm), '\n'.join(ad)
DP={f: diffparts(f) for f in files}
bad=0; tot=0; cand=0
for t in sorted(glob.glob(os.path.join(repo,'scripts','test-*.js'))):
    src=open(t,encoding='utf-8',errors='replace').read()
    for L in lits(src):
        kind=L[0]; lit=L[1]; flags=L[2] if kind=='r' else ''
        if kind=='s':
            lit=unesc(lit)
            if len(lit)<6: continue
        else:
            if len(lit)<4: continue
        for f in files:
            rm,ad=DP[f]
            c1=cnt(kind,lit,rm,flags); c2=cnt(kind,lit,ad,flags)
            if not c1 and not c2: continue
            cand+=1
            b=cnt(kind,lit,B[f],flags); nn=cnt(kind,lit,N[f],flags)
            if b is None or nn is None: continue
            if b>0: tot+=1
            if b!=nn and b>0:
                bad+=1; print(f'{os.path.basename(t)} · {f} · {kind} · base {b} → new {nn} · {lit[:120]!r}')
print(f'바뀐 줄에 닿는 닻 {cand} · 그 가운데 base 에 있던 것 {tot} · 바뀐 닻 {bad}')
