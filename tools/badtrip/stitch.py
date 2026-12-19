import sys,glob
from PIL import Image
D='/tmp/claude-tool-results/9dbfc3f0-ad78-556b-b05f-8e2422504e06/'
out,ids=sys.argv[1],sys.argv[2:]
pos=[(0,0),(224,0),(0,64),(224,64)]
im=Image.new('RGB',(1248,832))
for (x,y),i in zip(pos,ids):
    f=glob.glob(D+'*'+i+'*.jpg')[0];t=Image.open(f).convert('RGB');assert t.size==(1024,768),t.size;im.paste(t,(x,y))
im.save(out);print(out,im.size)
