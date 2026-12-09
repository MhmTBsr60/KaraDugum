#!/usr/bin/env python3
"""Extract original A-model decorations. No new raster artwork or puzzle pixels."""
import argparse,hashlib,json
from pathlib import Path
import cv2
import numpy as np
from PIL import Image
p=argparse.ArgumentParser();p.add_argument('game',type=Path);p.add_argument('result',type=Path);a=p.parse_args()
out=Path('assets/gameplay-a');out.mkdir(parents=True,exist_ok=True)
sources={a.game.name:np.array(Image.open(a.game).convert('RGBA')),a.result.name:np.array(Image.open(a.result).convert('RGBA'))}
manifest={'originals':{f.name:{'sha256':hashlib.sha256(f.read_bytes()).hexdigest(),'size':list(Image.open(f).size)} for f in [a.game,a.result]},'assets':{}}
def crop(name,source,box,masks=(),alpha=None):
 x,y,X,Y=box;arr=sources[source][y:Y,x:X].copy()
 if masks:
  rgb=arr[:,:,:3].copy();mask=np.zeros(arr.shape[:2],np.uint8)
  for (l,t,r,b),mode in masks:
   gray=cv2.cvtColor(rgb[t:b,l:r],cv2.COLOR_RGB2GRAY)
   ink=np.full(gray.shape,255,np.uint8) if mode=='all' else np.uint8((gray>107 if mode=='light' else gray<125)*255)
   mask[t:b,l:r]=cv2.dilate(ink,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(5,5)))
  arr[:,:,:3]=cv2.inpaint(rgb,mask,5,cv2.INPAINT_TELEA)
 if alpha:alpha(arr)
 f=out/(name+'.webp');Image.fromarray(arr).save(f,'WEBP',quality=96,method=6)
 manifest['assets'][name]={'source':source,'crop':box,'clean_masks':masks,'size':[arr.shape[1],arr.shape[0]],'sha256':hashlib.sha256(f.read_bytes()).hexdigest()}
g,r=a.game.name,a.result.name
# Original temple columns and floor without any sample counters, board or controls.
crop('game-left',g,(13,3,77,711))
crop('game-right',g,(513,3,576,711))
crop('game-top',g,(77,0,514,21))
crop('game-floor',g,(13,805,576,828))
crop('game-texture',g,(200,213,260,230))
# Original frame: exclude the entire illustrative tile area. Nine-slice
# rendering only uses the outer margin, never the interior pixels.
def frameAlpha(arr):arr[37:-36,24:-24,3]=0
crop('game-board-frame',g,(83,220,510,656),alpha=frameAlpha)
# Button surfaces retain the actual frame and metallic texture. Printed icons
# and strings are removed, so all four existing buttons render live labels.
for name,box,mode in [('game-gold-button',(432,713,558,801),'dark'),('game-blue-button',(169,713,294,801),'light')]:
 x,y,X,Y=box;crop(name,g,box,[((14,9,X-x-13,Y-y-12),mode)])
# Crop the bulb separately from the source, then remove its surrounding gold
# fill by alpha feathering (the original dark bulb pixels are retained).
def bulbAlpha(arr):
 rgb=arr[:,:,:3].astype(float);gray=rgb.mean(axis=2);arr[:,:,3]=np.uint8(np.clip((175-gray)/70,0,1)*255)
crop('game-bulb',g,(83,723,117,763),alpha=bulbAlpha)
# Success artwork. The brand is fixed identity, not a sample game statistic.
crop('win-header',r,(8,0,452,183))
def compactHeader(arr):
 # The same symmetrical column ornament is mirrored from the left of the
 # original, replacing only the printed X in the compact header.
 arr[48:98,382:433]=arr[48:98,11:62][:,::-1]
crop('win-header-compact',r,(8,0,452,183),alpha=compactHeader)
manifest['assets']['win-header-compact']['source_patch']={'from':[11,48,62,98],'to':[382,48,433,98],'mirrored':True}
crop('win-close',r,(391,49,441,99))
crop('win-side-left',r,(10,183,61,963))
crop('win-side-right',r,(404,183,451,963))
crop('win-footer',r,(8,961,452,1048))
crop('win-texture',r,(94,590,128,665))
# Three stars use the one original star silhouette; dim unearned stars in CSS.
def starAlpha(arr):
 gray=cv2.cvtColor(arr[:,:,:3],cv2.COLOR_RGB2GRAY);mask=np.uint8((gray>95)*255)
 contours,_=cv2.findContours(mask,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_SIMPLE)
 filled=np.zeros_like(mask);cv2.drawContours(filled,[max(contours,key=cv2.contourArea)],-1,255,-1)
 arr[:,:,3]=cv2.GaussianBlur(filled,(3,3),0)
crop('win-star',r,(190,261,279,349),alpha=starAlpha)
crop('win-laurel-left',r,(72,281,109,371))
crop('win-laurel-right',r,(361,281,388,371))
crop('win-ribbon',r,(136,366,331,412),[((23,7,174,40),'light')])
for name,box in [('score',(62,425,130,532)),('moves',(133,425,199,532)),('time',(202,425,267,532)),('xp',(269,425,335,532)),('crystal',(337,425,404,532))]:
 x,y,X,Y=box;crop('win-stat-'+name,r,box,[((8,53,X-x-8,Y-y-5),'light')])
# Border only: conditions and congratulatory text are real strings.
def checkFrame(arr):arr[21:-18,22:-22,3]=0
crop('win-check-frame',r,(63,545,399,708),alpha=checkFrame)
crop('win-check',r,(135,564,165,593))
crop('win-congrats-left',r,(87,717,139,781))
crop('win-congrats-right',r,(335,716,375,781))
crop('win-ad',r,(51,791,413,864),[((96,12,342,59),'dark')])
crop('win-replay',r,(61,879,224,955),[((25,9,144,65),'light')])
crop('win-next',r,(232,879,405,955),[((24,9,143,65),'light')])
Path('design/gameplay-result-a-art.json').write_text(json.dumps(manifest,indent=2)+'\n')
