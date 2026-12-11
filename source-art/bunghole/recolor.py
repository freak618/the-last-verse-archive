import numpy as np,cv2
from PIL import Image
im=np.array(Image.open('/home/claude/the-last-verse/sheets/bunghole.webp'));rgb=im[...,:3];a=im[...,3]
m=np.load('/tmp/bh/hair.npy').astype(np.float32)
m=cv2.GaussianBlur(m,(3,3),.6)
hsv=cv2.cvtColor(rgb,cv2.COLOR_RGB2HSV).astype(np.float32)
Hh,S,V=hsv[...,0],hsv[...,1],hsv[...,2]
w=np.clip((S-35)/50,0,1)*np.clip((V-12)/30,0,1)*m
nh=np.clip(106+(Hh-57)*.35,0,179)          # green 57 -> blue 105; yellow-green highlights -> pale cyan-blue
out=hsv.copy()
# hue is circular-ish here (no wrap in this range); blend the hue by weight, nudge saturation up a touch for a rich blue
out[...,0]=Hh*(1-w)+nh*w
out[...,1]=np.clip(S*(1+.08*w),0,255)
res=cv2.cvtColor(out.astype(np.uint8),cv2.COLOR_HSV2RGB)
new=np.dstack([res,a])
Image.fromarray(new).save('/tmp/bh/bunghole_blue.png')
Image.fromarray(np.dstack([res,a])).convert('RGBA').crop((0,0,1460,950)).resize((730,475)).save('/tmp/bh/pv1.png')
c=Image.new('RGBA',(1758,5257),(255,255,255,255));c.alpha_composite(Image.fromarray(new));c.convert('RGB').resize((440,1314)).save('/tmp/bh/pv_all.png')
