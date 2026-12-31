import random, json
# ---- sudoku with a unique solution ----
def cand(g,i):
    r,c=divmod(i,9); used=set(g[r*9:r*9+9])|set(g[c::9])|{g[(r//3*3+a)*9+c//3*3+b] for a in range(3) for b in range(3)}
    return [n for n in range(1,10) if n not in used]
def solve(g,limit,out,rnd=None):
    best=None
    for i in range(81):
        if not g[i]:
            cs=cand(g,i)
            if best is None or len(cs)<len(best[1]): best=(i,cs)
    if best is None: out.append(g[:]); return
    i,cs=best
    if rnd: rnd.shuffle(cs)
    for n in cs:
        g[i]=n; solve(g,limit,out,rnd); g[i]=0
        if len(out)>=limit: return
def sudoku(seed,clues=40):
    rnd=random.Random(seed); out=[]; solve([0]*81,1,out,rnd); sol=out[0]; p=sol[:]
    order=list(range(81)); rnd.shuffle(order)
    for i in order:
        if sum(1 for x in p if x)<=clues: break
        k=p[i]; p[i]=0; o=[]; solve(p[:],2,o)
        if len(o)!=1: p[i]=k
    o=[]; solve(p[:],2,o); assert len(o)==1 and o[0]==sol
    return ''.join(map(str,p)),''.join(map(str,sol))
# ---- crossword ----
CLUES={'INVOICE':'The bill you send after a job','REFERRAL':'A new customer sent by a happy one','CLIENT':'Someone who pays for your service','PROFIT':'What is left after costs','QUOTE':'A price given before work starts','BRAND':'Your name, look and reputation','SALES':'Turning interest into income','SOLAR':'Power from the sun','NETWORK':'Your circle of useful contacts','RAND':'South Africa’s money','LEAD':'A possible new customer'}
def place(seed,clues,retry=False):
    rnd=random.Random(seed); words=list(clues); rnd.shuffle(words); words.sort(key=len,reverse=True)
    g={}; placed=[]
    def ok(w,r,c,d):
        dr,dc=(0,1) if d=='a' else (1,0); x=0
        if (r-dr,c-dc) in g or (r+dr*len(w),c+dc*len(w)) in g: return -1
        for i,ch in enumerate(w):
            p=(r+dr*i,c+dc*i)
            if p in g:
                if g[p]!=ch or any(q[3]==d and p in q[4] for q in placed): return -1
                x+=1
            elif (p[0]+dc,p[1]+dr) in g or (p[0]-dc,p[1]-dr) in g: return -1
        return x
    def add(w,r,c,d):
        cells=[(r+(i if d=='d' else 0),c+(i if d=='a' else 0)) for i in range(len(w))]
        for p,ch in zip(cells,w): g[p]=ch
        placed.append((w,r,c,d,set(cells)))
    add(words[0],0,0,'a')
    queue=words[1:]; left=[]
    for w in queue:
        opts=[]
        for (pr,pc),ch in list(g.items()):
            for i,x in enumerate(w):
                if x==ch:
                    for d in 'ad':
                        r,c=(pr,pc-i) if d=='a' else (pr-i,pc)
                        if ok(w,r,c,d)>0:
                            rs=[p[0] for p in g]+[r,r+(len(w)-1 if d=='d' else 0)]; cs=[p[1] for p in g]+[c,c+(len(w)-1 if d=='a' else 0)]
                            h,wd=max(rs)-min(rs)+1,max(cs)-min(cs)+1
                            if wd<=11 and h<=13: opts.append((h*wd,rnd.random(),r,c,d))
        if opts:
            _,_,r,c,d=rnd.choice(opts) if retry else min(opts); add(w,r,c,d)
            if retry and left: queue.extend(left); left.clear()  # a new word may open a crossing
        else: left.append(w)
    return placed,g
def crossword(clues=None):
    clues=clues or CLUES
    best=max((place(s,clues) for s in range(600)),key=lambda t:(len(t[0]),-len(t[1])))
    if len(best[0])<len(clues):  # second attempt only when needed, so earlier editions keep their layout
        best=max((place(s,clues,True) for s in range(4000)),key=lambda t:(len(t[0]),-len(t[1])))
    placed,g=best; r0=min(p[0] for p in g); c0=min(p[1] for p in g)
    starts=sorted({(r-r0,c-c0) for _,r,c,_,_ in placed})
    num={p:i+1 for i,p in enumerate(starts)}
    words=[{'w':w,'r':r-r0,'c':c-c0,'d':d,'n':num[(r-r0,c-c0)],'clue':clues[w]} for w,r,c,d,_ in placed]
    H=max(p[0] for p in g)-r0+1; W=max(p[1] for p in g)-c0+1
    grid=[[g.get((r+r0,c+c0),'') for c in range(W)] for r in range(H)]
    # every run of 2+ letters must be a listed word
    listed={(x['d'],x['r'],x['c'],x['w']) for x in words}
    for d,lines in (('a',grid),('d',[list(z) for z in zip(*grid)])):
        for i,line in enumerate(lines):
            j=0
            while j<len(line):
                if line[j]:
                    k=j
                    while k<len(line) and line[k]: k+=1
                    if k-j>1: assert (d,i,j,''.join(line[j:k]) ) in listed if d=='a' else (d,j,i,''.join(line[j:k])) in listed
                    j=k
                else: j+=1
    return {'grid':grid,'words':sorted(words,key=lambda x:(x['d'],x['n']))}

# ---- word search ----
def positions(grid,word):
    """(row, col, direction) of every across/down occurrence, 1-based."""
    out=[]
    for d,lines in (('a',grid),('d',[''.join(z) for z in zip(*grid)])):
        for i,line in enumerate(lines):
            j=line.find(word)
            while j>=0:
                out.append((i+1,j+1,d) if d=='a' else (j+1,i+1,d)); j=line.find(word,j+1)
    return out
def wordsearch(words,seed,size=10):
    rnd=random.Random(seed)
    for _ in range(500):
        g=[['']*size for _ in range(size)]; good=True
        for w in sorted(words,key=len,reverse=True):
            opts=[]
            for d in 'ad':
                for r in range(size if d=='a' else size-len(w)+1):
                    for c in range(size-len(w)+1 if d=='a' else size):
                        cells=[(r+(i if d=='d' else 0),c+(i if d=='a' else 0)) for i in range(len(w))]
                        if all(g[a][b] in ('',ch) for (a,b),ch in zip(cells,w)): opts.append(cells)
            if not opts: good=False; break
            for (a,b),ch in zip(rnd.choice(opts),w): g[a][b]=ch
        if not good: continue
        grid=[''.join(x or rnd.choice('ABCDEFGHIJKLMNOPQRSTUVWXYZ') for x in row) for row in g]
        if all(len(positions(grid,w))==1 for w in words): return grid
    raise ValueError('could not fit the words in a %dx%d grid'%(size,size))
