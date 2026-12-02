from PIL import Image, ImageDraw, ImageFont, ImageFilter
import numpy as np
im=Image.open('/tmp/fb/football_sky.png').convert('RGB')
x0,y0,x1,y1=1400,667,1722,790; S=4; w,h=(x1-x0)*S,(y1-y0)*S
f=Image.new('RGB',(w,h),(7,8,11)); d=ImageDraw.Draw(f)
# faint LED matrix texture
for yy in range(0,h,10):
    for xx in range(0,w,10): d.ellipse((xx+3,yy+3,xx+6,yy+6),fill=(14,15,19))
B='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
F1=ImageFont.truetype(B,15*S); F2=ImageFont.truetype(B,9*S)
def ct(txt,cx,cy,fn,col):
    bb=d.textbbox((0,0),txt,font=fn);d.text((cx*S-(bb[2]-bb[0])/2-bb[0],cy*S-(bb[3]-bb[1])/2-bb[1]),txt,font=fn,fill=col)
ct('HOME',52,16,F1,(232,228,214)); ct('GUEST',270,16,F1,(232,228,214))
ct('TIME',161,12,F2,(200,196,184)); ct('ROUND',161,82,F2,(200,196,184))
# divider lines
d.line((104*S,8*S,104*S,(h//S-8)*S),fill=(30,32,38),width=S); d.line((218*S,8*S,218*S,(h//S-8)*S),fill=(30,32,38),width=S)
f=f.resize((x1-x0,y1-y0),Image.LANCZOS)
im.paste(f,(x0,y0))
# clean the frame: a light steel band like a real board edge
d2=ImageDraw.Draw(im); d2.rectangle((1388,657,1733,799),outline=(78,86,96),width=3); d2.rectangle((1395,663,1726,794),outline=(22,24,28),width=4)
im.save('/tmp/fb/football_final.png')
im.crop((1340,600,1780,860)).resize((880,520)).save('/tmp/fb/boardp.png')
