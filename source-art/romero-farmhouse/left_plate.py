import numpy as np,cv2
SX,SY=2048/2576,1156/1438
Q={'L1b':[(23,323),(305,330),(308,404),(27,410)],'L1d':[(22,452),(310,578),(302,622),(28,512)],'L1e':[(23,737),(303,643),(307,710),(30,810)],
   'L2a':[(363,250),(527,313),(523,343),(363,280)],'L2b':[(353,355),(535,470),(522,518),(360,410)],'L2c':[(363,693),(533,643),(533,688),(373,737)],
   'L3a':[(577,327),(690,367),(687,397),(577,363)],'L3b':[(563,393),(700,463),(693,497),(567,433)],'L3c':[(553,520),(703,470),(707,507),(567,577)],
   'L3d':[(560,548),(707,603),(707,632),(567,585)],'L3e':[(560,710),(703,640),(707,677),(570,753)]}
bg=cv2.imread('/tmp/romero/romero.webp')
m=np.zeros((1156,2048),np.uint8)
for q in Q.values():cv2.fillPoly(m,[np.array([[x*SX,y*SY] for x,y in q],np.int32)],255)
m=cv2.GaussianBlur(m,(3,3),.7)
x0,y0,x1,y1=0,120,572,724
plate=np.dstack([bg[y0:y1,x0:x1],m[y0:y1,x0:x1]])
cv2.imwrite('/tmp/romero/romero_boardsL.webp',plate,[cv2.IMWRITE_WEBP_QUALITY,101])
# check: show the mask over the picture
pv=bg[y0:y1,x0:x1].copy();pv[m[y0:y1,x0:x1]>128]=(pv[m[y0:y1,x0:x1]>128]*.5+np.array([0,0,120])).astype(np.uint8);cv2.imwrite('/tmp/romero/maskL.png',pv)
print(plate.shape)
