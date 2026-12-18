# puts the fatality engine (fat/src.js + sheet metadata) into the game between the FATAL markers; writes the light2 test copy
import json, sys, os, shutil
D = os.path.dirname(os.path.abspath(__file__))
REPO = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/the-last-verse/index.html'
TEST = '/home/claude/light2'
P, GR, RP, XP = (json.load(open(f'{D}/{n}.json')) for n in ('props', 'gore', 'rprops', 'xprops'))
src = open(f'{D}/src.js').read()
bundle = ('/*FATAL-BEGIN*/\nconst PROP_FILE=' + json.dumps(P['file']) + ',PROP_META=' + json.dumps(P['meta'], separators=(',', ':')) + ';\nconst GORE_FILE=' + json.dumps(GR['file']) + ',GORE_Q=' + str(GR['scale']) + ',GORE_META=' + json.dumps(GR['meta'], separators=(',', ':')) + ';\nconst RP_FILE=' + json.dumps(RP['file']) + ',RP_META=' + json.dumps(RP['meta'], separators=(',', ':')) + ';\nconst XP_FILE=' + json.dumps(XP['file']) + ',XP_META=' + json.dumps(XP['meta'], separators=(',', ':')) + ';\n'
          + src + '\n/*FATAL-END*/\n')
h = open(REPO).read()
a = h.index('/*FATAL-BEGIN*/'); b = h.index('/*FATAL-END*/\n') + len('/*FATAL-END*/\n')
h = h[:a] + bundle + h[b:]
if '--check' in sys.argv:
    print('identical' if h == open(REPO).read() else 'DIFFERENT'); sys.exit()
open(REPO, 'w').write(h)
if os.path.isdir(TEST):
    if os.path.exists(TEST + '/index.html'): os.remove(TEST + '/index.html')
    shutil.copy(REPO, TEST + '/index.html')
    t = h.replace('/*FATAL-END*/\n', '/*FATAL-END*/\nsetTimeout(()=>{window.__TEST__.call=s=>eval(s)},0);\n', 1)
    open(TEST + '/_t_index.html', 'w').write(t)
print('ok', len(bundle) // 1024, 'KB bundle')
