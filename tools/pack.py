import os,numpy as np;from PIL import Image
N=['fa','zhong','bai','wan','dong','tay','tong5','suo5','tong2','suo3','tong1','wild','scatter','shadow'];N+=['G'+n for n in N[:11]];O='../img/';os.makedirs(O,exist_ok=True)
S=Image.new('RGBA',(312*7,1440))
for i,n in enumerate(N):
    im=Image.open(f'out/{n}.png').convert('RGBA')
    if n=='shadow':
        a=np.asarray(im).copy();h,w=a.shape[:2];y,x=np.mgrid[:h,:w];f=np.clip(np.minimum.reduce([x,y,w-1-x,h-1-y])/45,0,1);a[...,3]=(np.clip((a[...,3]/255.-.08)/.92,0,1)*f*255).astype('uint8');im=Image.fromarray(a)
    if n[0]=='G': # dấu thỏi vàng nhỏ ở chân quân vàng
        w=Image.open('out/ingot.png').convert('RGBA'); w=w.crop(w.getbbox()); w=w.resize((60,round(60*w.height/w.width)),Image.LANCZOS); im.alpha_composite(w,(208-30,405-w.height))
    S.paste(im.resize((312,360),Image.LANCZOS),(i%7*312,i//7*360))
S.save(O+'tiles.webp',quality=90,method=6)
for n,z in(('btn',300),('wheel',300)): Image.open(f'out/{n}.png').resize((z,z),Image.LANCZOS).save(O+n+'.webp',quality=90)
f=Image.open('out/frame.png').convert('RGB');c=round(f.width*.18);f.crop((0,0,f.width,c)).save(O+'bar.webp',quality=92);f.crop((0,c,f.width,f.height)).save(O+'frame.webp',quality=86)
Image.open('out/bg.png').convert('RGB').save(O+'bg.jpg',quality=82)
i=Image.open('out/scatter.png').convert('RGBA');b=Image.new('RGBA',i.size,(120,8,10,255));b.alpha_composite(i);b.crop((40,52,376,388)).resize((180,180),Image.LANCZOS).convert('RGB').save('../icon.png')
os.system('ls -la '+O)
