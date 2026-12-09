#!/usr/bin/env python3
"""Extract only approved decorative areas; no printed example data is reused.
Coordinates are on a 640px-wide inspection image of each 1345px original."""
from PIL import Image, ImageDraw
from pathlib import Path
import hashlib, sys, json
src=Path(sys.argv[1]); out=Path('assets/remaining-approved');out.mkdir(exist_ok=True)
files=sorted(src.glob('*.png'))
assert len(files)==4
manifest={}
def crop(i,name,box):
 p=files[i]; im=Image.open(p).convert('RGB'); ratio=im.width/640
 im=im.crop(tuple(round(v*ratio) for v in box))
 path=out/(name+'.webp');im.save(path,quality=94,method=6)
 manifest[path.name]={'source':p.name,'source_sha256':hashlib.sha256(p.read_bytes()).hexdigest(),'crop_640':box,'sha256':hashlib.sha256(path.read_bytes()).hexdigest()}
# Artwork, not the sample puzzle or its result data: the hub illustration is decorative.
crop(0,'daily-hero',(68,94,282,191))
crop(0,'daily-victory',(65,282,107,317))
crop(0,'daily-chain',(68,389,94,420))
crop(0,'daily-calendar',(186,389,214,420))
crop(0,'workshop-gear',(472,103,587,193))
for row,y in enumerate([262,409]):
 for col,x in enumerate([350,430,510]):
  crop(0,f'workshop-{row*3+col+1}',(x,y,x+72,y+57))
# Nine-slice: corners and rails of the original star dialog (text-free perimeter).
crop(1,'dialog-frame',(63,149,278,434))
# Account and support icons and original temple lower scene.
for name,box in [('account',(50,165,86,197)),('games',(50,227,86,259)),('cloud',(50,289,86,321)),('privacy',(49,349,86,379)),('policy',(350,122,386,152)),('review',(350,184,386,214))]:
 crop(3,name,box)
crop(3,'settings-temple',(334,229,606,537))
# The first and last decorative regions only, preserving original region illustrations already approved.
for name,box in [('shortcut-daily',(69,424,103,451)),('shortcut-workshop',(158,424,192,451)),('shortcut-goal',(247,424,281,451))]:
 crop(2,name,box)
crop(0,'hub-header',(41,5,308,93))
# Clean only title text, retain the original plaque, emblem, and back decoration.
import cv2, numpy as np
p=files[0]; a=Image.open(p).convert('RGB'); r=a.width/640
a=a.crop(tuple(round(v*r) for v in (41,5,308,93)))
arr=np.array(a); mask=np.zeros(arr.shape[:2],np.uint8); mask[111:148,119:457]=255
path=out/'hub-header.webp'; Image.fromarray(cv2.inpaint(arr,mask,4,cv2.INPAINT_TELEA)).save(path,quality=94)
manifest[path.name]['sha256']=hashlib.sha256(path.read_bytes()).hexdigest()
manifest[path.name]['processing']='printed title removed by inpainting; branded header and back icon preserved'
path=out/'dialog-frame.webp'; im=Image.open(path).convert('RGBA'); w,h=im.size
ImageDraw.Draw(im).rectangle((30,26,w-30,h-25),fill=(0,0,0,0)); im.save(path,lossless=True)
manifest[path.name]['sha256']=hashlib.sha256(path.read_bytes()).hexdigest()
manifest[path.name]['processing']='transparent interior; only perimeter rendered by nine-slice'
Path('design/remaining-approved-manifest.json').write_text(json.dumps(manifest,indent=2,ensure_ascii=False)+'\n')
