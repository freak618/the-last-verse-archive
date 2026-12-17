# Kryptik Karmin: green braid colour from the --green-art build, everything else (glows, blast, edges) from the normal build
import json,numpy as np
from PIL import Image
i='kryptikkarmin';A=json.load(open(f'{i}/{i}.json'));B=json.load(open(f'{i}_g/{i}.json'))
bad=[k for k in A['frames'] if (A['frames'][k]['frame']['w'],A['frames'][k]['frame']['h'],A['frames'][k]['anchor'])!=(B['frames'][k]['frame']['w'],B['frames'][k]['frame']['h'],B['frames'][k]['anchor'])]
assert not bad,bad
N=np.asarray(Image.open(f'{i}/{i}_lossless.webp').convert('RGBA')).copy();G=np.asarray(Image.open(f'{i}_g/{i}_lossless.webp').convert('RGBA'))
out=N.copy();tot=0
for k,v in A['frames'].items():
    ra=v['frame'];rb=B['frames'][k]['frame']
    n=N[ra['y']:ra['y']+ra['h'],ra['x']:ra['x']+ra['w']].astype(int);g=G[rb['y']:rb['y']+rb['h'],rb['x']:rb['x']+rb['w']]
    gi=g.astype(int)
    m=(gi[...,1]>gi[...,0]+15)&(gi[...,1]>gi[...,2]+15)&(n[...,3]>=230)&(gi[...,3]>=230)&(n[...,:3].max(2)<190)
    o=out[ra['y']:ra['y']+ra['h'],ra['x']:ra['x']+ra['w']];o[m]=g[m];tot+=m.sum()
Image.fromarray(out).save(f'kkm/{i}_lossless.webp',lossless=True,quality=100,method=6,exact=True)
Image.fromarray(out).save(f'kkm/{i}_q95.webp',quality=95,method=6)
json.dump(A,open(f'kkm/{i}.json','w'));print('pixels from green-art build:',int(tot))
