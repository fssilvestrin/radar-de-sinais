"""Gera o ícone do app e da bandeja (1.34): radar azul com um ponto de sinal verde."""
from PIL import Image,ImageDraw
import math
BRAND=(91,140,255);BG=(10,16,32);GREEN=(47,214,123);AMBER=(245,185,74);RED=(255,93,108)
def draw(size,blip=GREEN,bg=True,ring2=True):
    S=size*8;im=Image.new('RGBA',(S,S),(0,0,0,0));d=ImageDraw.Draw(im)
    if bg:d.rounded_rectangle([0,0,S-1,S-1],radius=int(S*.22),fill=BG+(255,),outline=BRAND+(110,),width=max(1,int(S*.012)))
    c=S/2;R=S*(.36 if bg else .46);w=max(2,int(S*(.03 if bg else .07)))
    # varredura
    sw=Image.new('RGBA',(S,S),(0,0,0,0));sd=ImageDraw.Draw(sw)
    sd.pieslice([c-R,c-R,c+R,c+R],-90,-30,fill=BRAND+(95,))
    im=Image.alpha_composite(im,sw);d=ImageDraw.Draw(im)
    d.ellipse([c-R,c-R,c+R,c+R],outline=BRAND+(150,),width=w)
    if ring2:r2=R*.55;d.ellipse([c-r2,c-r2,c+r2,c+r2],outline=BRAND+(200,),width=w)
    a=math.radians(-30);d.line([c,c,c+R*math.cos(a),c+R*math.sin(a)],fill=BRAND+(255,),width=int(w*1.6))
    cr=S*.045;d.ellipse([c-cr,c-cr,c+cr,c+cr],fill=BRAND+(255,))
    bx,by=c+R*.42,c+R*.38;br=S*(.065 if bg else .11);d.ellipse([bx-br,by-br,bx+br,by+br],fill=blip+(255,))
    return im.resize((size,size),Image.LANCZOS)
big=draw(512);big.save('app/icons/icon.png')
big.save('app/icons/icon.ico',sizes=[(16,16),(24,24),(32,32),(48,48),(64,64),(128,128),(256,256)])
big.save('build/icon.ico',sizes=[(16,16),(24,24),(32,32),(48,48),(64,64),(128,128),(256,256)])
for nm,col in [('tray',GREEN),('tray-alert',RED),('tray-live',AMBER)]:
    t=draw(64,col,bg=False,ring2=False);t.save('app/icons/'+nm+'.png');t.save('app/icons/'+nm+'.ico',sizes=[(16,16),(24,24),(32,32),(48,48),(64,64)])
print('ok')
