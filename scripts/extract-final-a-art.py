#!/usr/bin/env python3
"""Extract the supplied final A decorations, removing only printed UI copy."""
import argparse
import hashlib
import json
from pathlib import Path
import cv2
import numpy as np
from PIL import Image

parser=argparse.ArgumentParser()
parser.add_argument('originals',type=Path)
parser.add_argument('--output',type=Path,default=Path('assets/final-a'))
args=parser.parse_args()
args.output.mkdir(parents=True,exist_ok=True)
manifest={'source':'KARA-DUGUM-SON-TASARIM-PAKETI.zip','originals':{},'assets':{}}
files=['01-ANA-EKRAN-A.png','02-CIKIS-A-SEFFAF.png','03-BASARIMLAR-ONERI.png']
images={}
for name in files:
    file=args.originals/name
    im=Image.open(file)
    images[name]=np.array(im.convert('RGBA'))
    manifest['originals'][name]={'sha256':hashlib.sha256(file.read_bytes()).hexdigest(),'size':list(im.size)}

def clean(source,regions):
    rgb=source[:,:,:3].copy()
    mask=np.zeros(rgb.shape[:2],np.uint8)
    for (x,y,X,Y),mode in regions:
        gray=cv2.cvtColor(rgb[y:Y,x:X],cv2.COLOR_RGB2GRAY)
        # Printed gold/white or dark glyphs, plus their outline.
        ink=np.uint8((gray>105 if mode=='light' else gray<105)*255)
        ink=cv2.dilate(ink,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(7,7)))
        mask[y:Y,x:X]=ink
    out=source.copy()
    out[:,:,:3]=cv2.inpaint(rgb,mask,5,cv2.INPAINT_TELEA)
    return out
def save(name,source,array,crop=None,regions=()):
    im=Image.fromarray(array)
    target=args.output/(name+'.webp')
    im.save(target,'WEBP',quality=96,method=6)
    manifest['assets'][name]={'source':source,'crop':crop,'clean_masks':regions,'size':list(im.size),'sha256':hashlib.sha256(target.read_bytes()).hexdigest()}

home,exit,achievement=files
h=images[home]
home_masks=[((182,484,300,525),'light'),((121,688,356,719),'light')]
home_masks += [((x,854,X,884),'light') for x,X in [(17,117),(131,235),(249,347),(366,462)]]
h=clean(h,home_masks)
save('home-scene',home,h,regions=home_masks)

e=images[exit]
exit_masks=[((300,194,1040,298),'light'),((228,347,1127,420),'light'),((276,852,548,934),'light'),((829,850,1030,933),'dark')]
e=clean(e,exit_masks)
save('exit-frame',exit,e,regions=exit_masks)

a=images[achievement]
header=a[:383].copy()
header_masks=[((205,278,649,350),'light')]
save('achievement-header',achievement,clean(header,header_masks),[0,0,841,383],header_masks)
# Reuse the source's gold rectangular frame and its interior stone grain separately.
frame=a[508:895,430:812].copy()
frame[24:-24,24:-24,3]=0
save('achievement-card-frame',achievement,frame,[430,508,812,895])
save('achievement-grain',achievement,a[535:645,455:510].copy(),[455,535,510,645])
# The same original status plaques, with all example check/lock/text removed.
for name,box in [('achievement-claimed',(108,810,338,861)),('achievement-locked',(507,810,742,861))]:
    x,y,X,Y=box
    plaque=a[y:Y,x:X].copy()
    masks=[((20,8,X-x-20,Y-y-8),'light')]
    save(name,achievement,clean(plaque,masks),list(box),masks)
# Summary medal, gift and crystal art, with a feathered source matte.
def ornament(name,box,feather=8):
    x,y,X,Y=box
    crop=a[y:Y,x:X].copy()
    yy,xx=np.indices(crop.shape[:2])
    edge=np.minimum.reduce([xx,yy,crop.shape[1]-1-xx,crop.shape[0]-1-yy])
    crop[:,:,3]=np.uint8(np.clip(edge/feather,0,1)*255)
    save(name,achievement,crop,list(box))
ornament('achievement-trophy',(98,394,199,474))
ornament('achievement-gift',(556,396,627,476))
ornament('achievement-crystal',(118,752,181,808),5)
for name,box in [
    ('first',(119,514,329,656)),('ten',(521,514,726,656)),
    ('twentyfive',(124,909,325,1049)),('fifty',(520,908,726,1051)),
    ('hundred',(126,1296,325,1434)),('onefifty',(521,1295,724,1434))
]:
    ornament('medal-'+name,box,12)
# Earlier approved wheel footer: separate the two ornaments from the live text
# field so neither line can cross a localized explanation.
footer_file=Path('assets/seven/wheel-footer.webp')
footer=np.array(Image.open(footer_file).convert('RGBA'))
manifest['originals'][str(footer_file)]={'sha256':hashlib.sha256(footer_file.read_bytes()).hexdigest(),'size':[footer.shape[1],footer.shape[0]]}
for name,y,Y in [('wheel-footer-top',0,45),('wheel-footer-texture',45,190),('wheel-footer-bottom',190,329)]:
    save(name,str(footer_file),footer[y:Y].copy(),[0,y,footer.shape[1],Y])
Path('design/final-a-art-manifest.json').write_text(json.dumps(manifest,indent=2,ensure_ascii=False)+'\n')
