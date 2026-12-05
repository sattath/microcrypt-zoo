from PIL import Image, ImageDraw, ImageFilter
import math, random, numpy as np
wing=Image.open('art/garden/efi-copper-ivory.webp').convert('RGB')
N=360
cx,cy=wing.width*.755,wing.height*.46
base=np.asarray(wing.resize((N,N),Image.Resampling.BICUBIC,box=(cx-13,cy-13,cx+13,cy+13)),dtype=float)
pair=Image.new('RGB',(2*N,N))
for k in range(2):
 rng=random.Random(29)
 tile=Image.new('L',(720,720),80); d=ImageDraw.Draw(tile)
 dx,dy=(92,55) if k==0 else (30,145)
 for j in range(19,-5,-1):
  for i in range(-2,29):
   x=(i+(j%2)*.5)*dx+rng.uniform(-3,3)
   y=j*dy+7*math.sin(x/105)+rng.uniform(-3,3)
   w=dx*.55;h=dy*1.25
   points=[(-w,-dy*.6),(w,-dy*.6)]
   if k==0:
    cap=[(w*math.cos(t*math.pi/32),h*.30+h*.7*math.sin(t*math.pi/32)) for t in range(33)]
   else:
    cap=[(w,0),(w*.72,h*.64),(w*.15,h),(0,h*1.05),(-w*.45,h*.71),(-w,0)]
   def pos(seq):return [(int(x+a),int(y+b)) for a,b in seq]
   d.polygon(pos(points+cap), fill=rng.randint(130,185))
   d.line(pos(cap),fill=28,width=8 if k==0 else 6)
   d.line(pos([(a*.97,b-6) for a,b in cap]),fill=222,width=4)
   if k==0:
    for n in [-2,-1,0,1,2]:
     d.line(pos([(n*w*.16,-4),(n*w*.32,h*(.82-.10*abs(n)))]),fill=106,width=2)
   else:
    d.line(pos([(0,-dy*.27),(1,h*.84)]),fill=221,width=6)
    d.line(pos([(-4,-dy*.23),(-3,h*.80)]),fill=68,width=4)
 tile=tile.rotate(12 if k==0 else -48,Image.Resampling.BICUBIC).crop((180,180,540,540))
 relief=(np.asarray(tile,dtype=float)-145)/150
 # Preserve the small patch's underlying copper and ivory pigmentation.
 pigment=.76*base+.24*np.array([198,152,108])
 arr=pigment+relief[:,:,None]*np.array([146,142,124])
 pair.paste(Image.fromarray(np.uint8(np.clip(arr,0,255))),(N*k,0))
pair.save('art/garden/efi-etched-scales.webp',quality=94)
