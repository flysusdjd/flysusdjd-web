"""Build a layered blue journal icon for the browser and installed app."""
from pathlib import Path
from PIL import Image, ImageDraw
OUT=Path(__file__).resolve().parent.parent/'web'/'icons'
OUT.mkdir(exist_ok=True)
def make(size,mask):
    img=Image.new('RGBA',(1024,1024))
    draw=ImageDraw.Draw(img)
    for i in range(1024):
        k=i/1024
        draw.line((0,i,1024,i),fill=(int(72-43*k),int(169-93*k),int(255-28*k)))
    if not mask:
        a=Image.new('L',img.size)
        ImageDraw.Draw(a).rounded_rectangle((0,0,1024,1024),232,fill=255)
        img.putalpha(a)
    draw.rounded_rectangle((253,200,779,826),103,fill='#1144b6')
    draw.rounded_rectangle((246,183,772,811),101,fill='#d7edff')
    draw.rounded_rectangle((244,178,774,746),94,fill='white')
    draw.rounded_rectangle((294,708,768,784),38,fill='#3570df')
    draw.rounded_rectangle((342,732,771,766),17,fill='#e7f4ff')
    for j,end in [(336,650),(444,554)]:
        draw.rounded_rectangle((366,j,end,j+47),24,fill='#317af0')
    return img.resize((size,size),Image.Resampling.LANCZOS)
for s in (32,192,512):
    make(s,False).save(OUT/f'icon-{s}.png')
    if s>32:make(s,True).save(OUT/f'icon-maskable-{s}.png')
