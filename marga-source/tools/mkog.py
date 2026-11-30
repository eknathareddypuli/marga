#!/usr/bin/env python3
"""Draws src/app/og.png (1200x630 link-preview card). Evergreen text only, no counts."""
from PIL import Image, ImageDraw, ImageFont
W,H=1200,630
im=Image.new('RGB',(W,H),'#0B2B2E'); d=ImageDraw.Draw(im)
F='/usr/share/fonts/truetype/dejavu/'
b=lambda s:ImageFont.truetype(F+'DejaVuSans-Bold.ttf',s)
r=lambda s:ImageFont.truetype(F+'DejaVuSans.ttf',s)
m=lambda s:ImageFont.truetype(F+'DejaVuSansMono.ttf',s)
d.rectangle([0,0,14,H],fill='#2FBF9B')
d.text((70,60),'MARGA',font=b(46),fill='#2FBF9B'); d.text((290,74),'by EknathaLabs',font=r(28),fill='#9CC4BF')
y=170
for line in ['Learn to fix production','before production breaks.']:
    d.text((70,y),line,font=b(68),fill='#F4F6FA'); y+=88
d.text((70,y+20),'Free. Offline. No sign-up.',font=b(38),fill='#2FBF9B')
d.text((70,y+78),'DevOps, cloud and SRE lessons, plans and labs',font=r(28),fill='#C8DDD9')
# terminal card
d.rounded_rectangle([760,372,1140,590],14,fill='#06191B',outline='#2FBF9B',width=3)
for i,c in enumerate(['#E5736B','#E8C25A','#5BC27A']): d.ellipse([782+i*28,392,798+i*28,408],fill=c)
for i,(t,c) in enumerate([('$ df -h /var/log/app','#F4F6FA'),('100%  /var/log/app','#E5736B'),('$ rm app.log.1','#F4F6FA'),('PASS  volume under 50%','#2FBF9B')]):
    d.text((782,430+i*36),t,font=m(23),fill=c)
d.text((70,570),'marga.eknathalabs.com',font=m(26),fill='#9CC4BF')
im.save('src/app/og.png',optimize=True)
