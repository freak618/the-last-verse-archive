# puts the fatality engine into the game: the code between markers, plus a few small hooks
import json, re, shutil, sys, os
REPO = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/the-last-verse/index.html'
P = json.load(open('/home/claude/fat/props.json'))
GR = json.load(open('/home/claude/fat/gore.json'))
RP = json.load(open('/home/claude/fat/rprops.json'))
XP = json.load(open('/home/claude/fat/xprops.json'))
src = ''.join(open('/home/claude/fat/' + f).read() for f in ('core.js', 'runner.js', 'e1.js', 'e2.js', 'e3.js', 'e4.js', 'e5.js', 'e6.js', 'e7.js', 'e8.js', 'e9.js', 'e10.js', 'e12.js', 'e11.js', 'e13.js', 'e14.js', 'e15.js', 'e16.js', 'e17.js', 'e18.js', 'e19.js', 'e20.js', 'e21.js', 'e22.js', 'e23.js', 'e24.js', 'e25.js', 'e26.js', 'e27.js', 'e28.js', 'e29.js', 'e30.js', 'e31.js', 'e32.js', 'e33.js', 'e35.js', 'e36.js', 'e37.js', 'e38.js', 'e39.js', 'e41.js', 'api.js'))
bundle = ('/*FATAL-BEGIN*/\nconst PROP_FILE=' + json.dumps(P['file']) + ',PROP_META=' + json.dumps(P['meta'], separators=(',', ':')) + ';\nconst GORE_FILE=' + json.dumps(GR['file']) + ',GORE_Q=' + str(GR['scale']) + ',GORE_META=' + json.dumps(GR['meta'], separators=(',', ':')) + ';\nconst RP_FILE=' + json.dumps(RP['file']) + ',RP_META=' + json.dumps(RP['meta'], separators=(',', ':')) + ';\nconst XP_FILE=' + json.dumps(XP['file']) + ',XP_META=' + json.dumps(XP['meta'], separators=(',', ':')) + ';\n'
          + src + '\n/*FATAL-END*/\n')
h = open(REPO).read()
if '/*FATAL-BEGIN*/' in h:
    a = h.index('/*FATAL-BEGIN*/'); b = h.index('/*FATAL-END*/\n') + len('/*FATAL-END*/\n'); h = h[:a] + bundle + h[b:]
else:
    i = h.index('function startFinisher(att,def){'); h = h[:i] + bundle + h[i:]
def rep(old, new, must=True):
    global h
    if new in h: return
    if old not in h:
        if must: sys.exit('MISSING: ' + old[:80])
        return
    assert h.count(old) == 1, 'NOT UNIQUE: ' + old[:80]
    h = h.replace(old, new)
rep("  if(!S.finishers){launchFinished(att,def);endFinisher(att);return}\n  G.fin={att,def,t:0};att.finPose=true;sfx('fin');crowdEvent('super',def.x,1);",
    "  if(!S.finishers){launchFinished(att,def);endFinisher(att);return}\n  {const F=FATAL.start(att,def);if(F){G.fin=F;sfx('fin');crowdEvent('super',def.x,1);return}}\n  G.fin={att,def,t:0};att.finPose=true;sfx('fin');crowdEvent('super',def.x,1);")
rep("  const F=G.fin;F.t++;\n  if(F.t===50)launchFinished(F.att,F.def);",
    "  const F=G.fin;F.t++;\n  if(F.fat){if(FATAL.update(F)){const d=F.def;d.hp=0;d.ko=true;d.koT=99;d.stun=999;crowdEvent('ko',d.x,1);endFinisher(F.att);G.roundEnd.fat=1}return}\n  if(F.t===50)launchFinished(F.att,F.def);")
rep("  for(const f of order){drawFighterLit(f,stateOf(f));useCam(1);drawHeld(f)}",
    "  if(!FATAL.drawWorld())for(const f of order){drawFighterLit(f,stateOf(f));useCam(1);drawHeld(f)}")
rep("    if(G.fin)drawFin();", "    if(G.fin&&!G.fin.fat)drawFin();")
rep("    postPass(stg);ENV.drawScreen();", "    postPass(stg);ENV.drawScreen();FATAL.drawScreen();")
rep("  const word=r.text==='K.O.'?'K.O.':r.text==='Time'?'TIME OVER':r.text.toUpperCase();\n  bannerWord(",
    "  const word=r.text==='K.O.'?'K.O.':r.text==='Time'?'TIME OVER':r.text.toUpperCase();\n  if(!r.fat)bannerWord(")
rep("  if(G.fin){tz=1.36;tx=(G.fin.att.x+G.fin.def.x)/2;if(G.fin.t===50)GL.barrelKick=.12}",
    "  if((G.fin&&G.fin.fat)||(G.roundEnd&&G.roundEnd.fat&&G.f1)){tz=cam.z;tx=(G.f1.x+G.f2.x)/2}\n  else if(G.fin){tz=1.36;tx=(G.fin.att.x+G.fin.def.x)/2;if(G.fin.t===50)GL.barrelKick=.12}")
rep("  const sh=G.shake&&!reduceMotion&&S.fx?G.shake:0;cam.sx=", "  const sh0=G.shake+FATAL.shake(),sh=sh0&&!reduceMotion&&S.fx?sh0:0;cam.sx=")
rep("    case'win':return pick('win',sp(f.anim,9)%L('win').length);",
    "    case'win':return pick('win',sp(f.anim,9)%L('win').length);\n    case'fpose':{const P=FATAL.pose();return pick(P.an,P.k)}")
rep("function startRound(){\n", "function startRound(){\n  FATAL.reset();FATAL.preload();\n")
open(REPO, 'w').write(h)
for root in ('/home/claude/the-last-verse', '/home/claude/light'):
    os.makedirs(root + '/stages', exist_ok=True); shutil.copy('/home/claude/fat/props.webp', root + '/' + P['file']); shutil.copy('/home/claude/fat/gore.webp', root + '/' + GR['file']); shutil.copy('/home/claude/fat/rprops.webp', root + '/' + RP['file']); shutil.copy('/home/claude/fat/xprops.webp', root + '/' + XP['file'])
if REPO != '/home/claude/light/index.html': shutil.copy(REPO, '/home/claude/light/index.html')
_t = open('/home/claude/light/index.html').read().replace('/*FATAL-END*/\n', '/*FATAL-END*/\nsetTimeout(()=>{window.__TEST__.call=s=>eval(s)},0);\n', 1)
open('/home/claude/light/_t_index.html', 'w').write(_t)
print('ok', len(bundle) // 1024, 'KB bundle')
