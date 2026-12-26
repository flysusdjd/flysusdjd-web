"""Procedural alpine sunrise for the ledger interface. Requires NumPy and Pillow."""
from pathlib import Path
from PIL import Image, ImageDraw
import numpy as np
web=Path(__file__).resolve().parent.parent/'web'
rng=np.random.default_rng(72)
W,H=2400,1500
x=np.arange(W,dtype='f')[None,:]/W
y=np.arange(H,dtype='f')[:,None]/H
def noise(w,h):
    z=Image.fromarray(rng.normal(size=(h,w)).astype('f'))
    return np.asarray(z.resize((W,H),Image.Resampling.BICUBIC))
def rgb(h):
    return np.array(list(bytes.fromhex(h)),dtype='f')
def layer(color,alpha):
    global field
    a=np.clip(alpha,0,1)[...,None]
    field=field*(1-a)+color*a
def ramp(stops):
    return np.stack([np.interp(y,list(stops),v) for v in np.array([rgb(s) for s in stops.values()]).T],axis=-1).astype('f')
field=ramp({0:'335698',.22:'7799dd',.39:'c2c9f1',.49:'ffe2ce',.61:'ffc0a0',1:'334678'})
cx,cy=.455,.465
dist=np.hypot((x-cx)*1.6,y-cy)
layer(rgb('ffae91'),.61*np.exp(-9*dist**1.58))
layer(rgb('fff5c7'),.95*np.exp(-26*dist**1.46))
clouds=noise(5,32)+.44*noise(17,104)+.2*noise(48,260)
layer(rgb('ffe9db'),(clouds-.45)*.115*np.exp(-30*(y-.32)**2))
layer(rgb('fff9e8'),np.exp(-32*dist)*.9)
layer(rgb('fffee6'),(.025-dist)*H)
horizon=960
def ridge(points,amp):
    a=np.interp(x[0],np.linspace(0,1,len(points)),points)*H
    for size in [18,37,72,150,350,720,1500]:
        a+=np.interp(x[0],np.linspace(0,1,size),rng.normal(size=size))*amp*(18/size)**.72
    return a.astype('f')
def trees(img,ys,height,tone):
    pen=ImageDraw.Draw(img)
    for i in range(0,W,max(1,int(height/10))):
        length=rng.uniform(.16,1.1)*height
        j=ys[i]+4
        w=length*.13
        pen.line((i,j,i,j-length),fill=tone,width=1)
        for k in range(1,13):
            a=k/12
            r=w*a*rng.uniform(.52,1.18)
            p=j-length+a*length
            pen.polygon([(i-r,p),(i,p-length*.26),(i+r,p),(i,p-r*.45)],fill=tone)
for j,(p,amp,c1,c2,h) in enumerate([
    ([.36,.4,.32,.437,.42,.5,.52,.49,.432,.46,.34,.35,.23],16,'a399c8','ffd8c4',0),
    ([.41,.35,.434,.402,.513,.498,.556,.509,.501,.43,.4,.365,.325],12,'737ec0','ecbfc1',0),
    ([.34,.452,.423,.496,.508,.58,.563,.589,.516,.49,.424,.44,.4],11,'516bb3','ddc3d2',0),
    ([.416,.435,.526,.54,.584,.594,.633,.577,.56,.51,.46,.407,.37],8,'3e5fa3','b3badc',6),
    ([.44,.501,.538,.61,.627,.664,.64,.604,.584,.531,.495,.492,.435],5,'274989','6983bc',12),
    ([.506,.532,.603,.627,.67,.677,.681,.659,.63,.601,.583,.511,.498],4,'14376e','466298',25),
    ([.528,.583,.632,.71,.74,.77,.76,.721,.694,.64,.602,.584,.549],4,'10295a','213d76',44)]):
    r=ridge(p,amp)
    edge=y*H-r
    mask=Image.fromarray((edge>=0).astype('uint8')*255)
    if h:trees(mask,r,h,255)
    fog=np.clip((y*H-(635+j*40)+noise(12,60)*10)/260,0,1)[...,None]
    color=rgb(c1)*(1-fog)+rgb(c2)*fog
    lit=(np.exp(-((x-cx)/(.175-j*.01))**2)*(.85-j*.105))[...,None]
    layer(color*(1-lit)+lit*rgb('ffcead'),np.asarray(mask,dtype='f')/255)
# Reflect the actual ridgelines with a fine wind ripple.
v=(np.arange(H-horizon)[:,None]/(H-horizon)).astype('f')
ripple=noise(44,970)[horizon:]+.52*noise(6,280)[horizon:]
mirror=(horizon-1-v*510+ripple*(2+9*v)).astype(int).clip(0,horizon-1)
lake=field[mirror,np.arange(W)]
lake=lake*.60+ramp({0:'ffd9cd',.36:'9eafe0',1:'233e76'})[:H-horizon]*.12+rgb('466cb4')*.28
lake+=ripple[...,None]*(2+1.2*v[...,None])
lake+=np.exp(-((x-cx)/(.055+.11*v))**2)[...,None]*rgb('ffad79')*.20
lake+=np.clip((ripple+.42)*np.exp(-((x-cx)/(.009+.05*v))**2),0,1)[...,None]*rgb('ffdf96')*.39
field[horizon:]=lake*(1-v[...,None]*.66)+rgb('183571')*v[...,None]*.66
for k in range(3):
    r=ridge([[.58,.64,.73,.79,.84,.91,.95,.95,.87,.80,.74,.66,.64],[.66,.72,.806,.87,.95,1.08,1.2,1.1,.99,.9,.83,.78,.749],[.73,.85,.9,.987,1.1,1.2,1.3,1.2,1.15,1.04,.92,.86,.81]][k],6)
    base=[.717,.813,1.18][k]*H
    a=(y*H>=r)&(y*H<=base)
    mask=Image.fromarray(a.astype('uint8')*255)
    trees(mask,np.where(r<=base,r,2400),[51,100,205][k],255)
    opacity=np.asarray(mask,dtype='f')/255
    tone=rgb(['193a73','102b59','091d41'][k])
    layer(tone,opacity)
    ref=(2*base-y*H+noise(20,600)*5).astype(int).clip(0,H-1)
    layer(tone,opacity[ref,np.arange(W)]*.69*(y*H>base))
field+=rng.normal(0,1.4,size=(H,W,1)).astype('f')
im=Image.fromarray(field.clip(0,255).astype('uint8'))
pen=ImageDraw.Draw(im)
for xx,yy,s in [(1220,542,17),(1266,518,12),(1300,531,9),(1247,564,9),(1195,558,7)]:
    pen.line([(xx-s,yy-s*.28),(xx-s*.45,yy-s*.25),(xx,yy),(xx+s*.32,yy-s*.45),(xx+s*.72,yy-s*.6)],fill='#4d5982',width=2)
# A small sail and its glint
i,j=1355,1102
pen.polygon([(i-23,j),(i+19,j),(i+11,j+5),(i-16,j+5)],fill='#182e5b')
pen.polygon([(i-18,j-4),(i+2,j-53),(i+2,j-5)],fill='#fff4dd')
pen.polygon([(i+5,j-4),(i+5,j-43),(i+17,j-6)],fill='#f7cba7')
for t in range(16):
    a=i+rng.integers(-5,5)
    pen.line((a-12+t*.65,j+8+t*2,a+10-t*.6,j+8+t*2),fill='#c6bada',width=1)
im.save(web/'lake.webp',quality=89,method=6)
