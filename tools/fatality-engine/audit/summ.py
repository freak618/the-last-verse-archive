import json,collections,sys
R=json.load(open(sys.argv[1]))
K=['skull','ribcage','spine','pelvis','heart','brain','jaw','tongue','lungs','liver']
by=collections.defaultdict(list)
for r in R:
    if not r.get('err'):by[r['n']].append(r)
flag={}
for n,rs in by.items():
    f=set()
    for r in rs:
        for k in K:
            if r['max'][k][0]>=1.6:f.add(k)
        if r['max']['eye'][0]>=2.6:f.add('eye')
        if r['skh']>=4:f.add('skull+head')
    if f:flag[n]=sorted(f)
print(len(by),'finishers;',len(flag),'flagged; errs',sum(1 for r in R if r.get('err')),'warn',[(r['n'],r['warn']) for r in R if r.get('warn')][:5])
print(collections.Counter(x for v in flag.values() for x in v))
json.dump(flag,open(sys.argv[2],'w'))
