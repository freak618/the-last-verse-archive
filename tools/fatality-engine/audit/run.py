import asyncio,json,sys,time,base64,os
from playwright.async_api import async_playwright
ns=[int(x) for x in sys.argv[1].split(',')] if sys.argv[1]!='all' else None
seeds=[int(x) for x in sys.argv[2].split(',')]
out=sys.argv[3];keep=json.loads(sys.argv[4]) if len(sys.argv)>4 else None
KEEPN=keep if isinstance(keep,dict) else None
DRV=open('/home/claude/fat/audit/drv.js').read()
async def page(b):
    pg=await b.new_page(viewport={'width':960,'height':540});pg._w=[]
    pg.on('console',lambda m:pg._w.append(m.text) if 'fatality' in m.text else None)
    pg.on('pageerror',lambda e:pg._w.append('PAGEERR '+str(e)))
    await pg.goto('http://localhost:8767/_a_index.html?test=1');await pg.wait_for_timeout(6000);await pg.keyboard.press('Enter');await pg.wait_for_timeout(1200)
    T=lambda e:pg.evaluate("(()=>window.__TEST__.call(%s))()"%json.dumps(e))
    await T("TEST_API.commands.fight(CHARS.findIndex(c=>c.id=='mic'),CHARS.findIndex(c=>c.id=='kutty'),2,{})");await pg.wait_for_timeout(2500)
    await T("(G.f1.ai=null,G.f2.ai=null,G.lock=0,G.banner=null,FATAL.preload(),1)");await pg.wait_for_timeout(2500)
    if os.environ.get('NOMAG'):await pg.evaluate('window.__NOMAG=1')
    print(await T(DRV),flush=True);return pg,T
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--disable-gpu'])
        pg,T=await page(b)
        lst=ns or [x['n'] for x in await T("FATAL.list()")]
        res=[];t0=time.time()
        for k,n in enumerate(lst):
            if k and k%40==0:
                await pg.close();pg,T=await page(b)
            for sd in seeds:
                pg._w.clear()
                kp=KEEPN.get(str(n)) if KEEPN else keep
                try:r=await T(f"__runFin({n},{sd},{json.dumps(kp)})")
                except Exception as e:r={'n':n,'err':str(e)[:200]}
                r['seed']=sd;r['warn']=pg._w[:3]
                if keep and r.get('shots'):
                    for i,u in r['shots'].items():
                        open(f'{out}_{n}_{sd}_{i}.jpg','wb').write(base64.b64decode(u.split(',')[1]))
                r.pop('shots',None);res.append(r)
            if k%10==0:print(k,n,round(time.time()-t0),flush=True);json.dump(res,open(out+'.json','w'))
        json.dump(res,open(out+'.json','w'));print('done',len(res),round(time.time()-t0))
        await b.close()
asyncio.run(main())
