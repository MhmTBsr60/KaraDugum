#!/usr/bin/env python3
"""Local cleanup of existing approved PNG-derived artwork, no generated art."""
from pathlib import Path
from PIL import Image
import cv2,numpy as np,json,hashlib
out=Path('assets/reward-polish');out.mkdir(parents=True,exist_ok=True)
manifest={}
def read(p):return np.array(Image.open(p).convert('RGBA'))
def save(name,a,source,edit):
 p=out/(name+'.webp');Image.fromarray(a).save(p,'WEBP',quality=90,method=6)
 manifest[name]={'source':str(source),'source_sha256':hashlib.sha256(Path(source).read_bytes()).hexdigest(),'edit':edit,'sha256':hashlib.sha256(p.read_bytes()).hexdigest()}
# Join the empty right-hand compartment to the same original wallet rim.
p='assets/seven/shop-header.webp';a=read(p);a[53:105,736:751]=a[53:105,708:723].copy();save('shop-header',a,p,'replace divider and its frame junctions with adjacent original empty wallet strip')
# Normalize one source card frame and one glowing source frame. Their interiors
# are transparent so every day uses real HTML text and artwork.
for name,p in [('chest-day-frame','assets/approved/chest-day-2.webp'),('chest-day-active','assets/approved/chest-day-1.webp')]:
 a=read(p);h,w=a.shape[:2];a[32:h-24,16:w-16,3]=0;save(name,a,p,'transparent interior, retain original gold frame')
# Wheel face: separate the original crystals, ticket and vortex from the disc.
p='assets/seven/wheel-face.webp';a=read(p);h,w=a.shape[:2];cx=cy=w/2
def bright_icon(name,box,mode):
 x,y,X,Y=box;img=a[y:Y,x:X].copy();rgb=img[:,:,:3].astype(float);mx=rgb.max(2);mn=rgb.min(2)
 if mode=='blue':mask=np.clip((mx-65)/115,0,1)*np.clip((rgb[:,:,2]-rgb[:,:,0]+10)/65,0,1)
 else:mask=np.clip((mx-75)/90,0,1)*np.clip((rgb[:,:,0]-rgb[:,:,2]+25)/60,0,1)
 img[:,:,3]=np.uint8(mask*255)
 save(name,img,p,'alpha extraction from original wheel face')
bright_icon('wheel-crystal',(270,45,355,123),'blue')
bright_icon('wheel-ticket',(267,451,360,539),'gold')
v=a[422:535,98:207].copy();yy,xx=np.indices(v.shape[:2]);r=np.sqrt(((xx-(v.shape[1]-1)/2)/(v.shape[1]/2))**2+((yy-(v.shape[0]-1)/2)/(v.shape[0]/2))**2);v[:,:,3]=np.uint8(np.clip((1-r)*6,0,1)*255);save('wheel-blank',v,p,'feather original blank vortex')
# Remove all icon/number patches, retaining gold spokes and centre medallion.
# The original disc is 625 square. Patch only within wedge boundaries.
rgb=a[:,:,:3].copy();mask=np.zeros((h,w),np.uint8)
for x,y,rx,ry in [(312,105,58,75),(477,150,69,70),(538,298,60,67),(476,457,64,72),(312,516,61,74),(153,492,72,78),(90,297,61,67),(152,150,70,73)]:
 cv2.ellipse(mask,(x,y),(rx,ry),0,0,360,255,-1)
yy,xx=np.indices((h,w));angle=np.degrees(np.arctan2(yy-cy,xx-cx));rad=np.sqrt((xx-cx)**2+(yy-cy)**2)
boundary=np.abs(((angle+22.5)%45)-22.5)
# Sector centres are cardinal/diagonal; leave the +/-22.5° gold separators.
dist=rad*np.sin(np.radians(22.5-boundary))
mask[(dist<9)|(rad<83)|(rad>285)]=0
# Reuse a clean stone patch from the same approved stage. Fill the
# whole wedge interiors (rather than leaving eight visible patch circles).
stage_source='assets/seven/wheel-stage.webp';stage=read(stage_source)
donor=stage[12:101,36:112,:3].copy()
tile=cv2.resize(donor,(313,313),interpolation=cv2.INTER_CUBIC)
texture=np.concatenate([np.concatenate([tile,tile[:,::-1]],axis=1),np.concatenate([tile[::-1],tile[::-1,::-1]],axis=1)],axis=0)[:h,:w]
texture=np.uint8(np.clip(texture.astype(float)*1.12,0,255))
blend=np.clip((dist-5)/5,0,1)*np.clip((rad-75)/11,0,1)
# retain the gold spokes and original central medallion, not the duplicate rim
a[:,:,:3]=np.uint8(rgb*(1-blend[:,:,None])+texture*blend[:,:,None])
save('wheel-face',a[52:-52,52:-52].copy(),p,'clean wedge interiors using original stage stone; retain spokes and medallion; crop rotating duplicate rim')
manifest['wheel-face']['texture_source']=stage_source
manifest['wheel-face']['texture_source_sha256']=hashlib.sha256(Path(stage_source).read_bytes()).hexdigest()
# Clean all original title lettering and accent remnants from the original
# plaque, keeping its laurel sprays, gold perimeter, and header atmosphere.
p='assets/seven/wheel-header.webp';a=read(p);rgb=a[:,:,:3].copy()
mask=np.zeros(rgb.shape[:2],np.uint8)
mask[367:439,181:541]=255
rgb=cv2.inpaint(rgb,mask,7,cv2.INPAINT_TELEA);a[:,:,:3]=rgb
save('wheel-header',a,p,'remove the full old printed-title region from the original plaque; retain original laurels')
p='assets/seven/wheel-stage.webp';a=read(p);save('wheel-side-left',a[:,0:27].copy(),p,'continuous original left frame strip');save('wheel-side-right',a[:,-27:].copy(),p,'continuous original right frame strip')
# Transparent medal silhouettes. The original medal and laurels stay intact,
# including dark centres; only the rectangular surrounding scene is removed.
for path in sorted(Path('assets/final-a').glob('medal-*.webp')):
 a=read(path);h,w=a.shape[:2];yy,xx=np.indices((h,w));r=np.sqrt(((xx-(w-1)/2)/(w*.51))**2+((yy-(h-1)/2)/(h*.54))**2);a[:,:,3]=np.minimum(a[:,:,3],np.uint8(np.clip((1-r)*8,0,1)*255));save(path.stem,a,path,'oval feather removes rectangular backdrop')
for name in ['profile-gift-crystal','profile-gift-moon','profile-gift-crown','profile-stat-0','profile-stat-3','profile-stat-4','profile-gift-base']:
 path=Path('assets/seven')/(name+'.webp');a=read(path);h,w=a.shape[:2];yy,xx=np.indices((h,w));r=np.sqrt(((xx-(w-1)/2)/(w*.49))**2+((yy-(h-1)/2)/(h*.49))**2);a[:,:,3]=np.minimum(a[:,:,3],np.uint8(np.clip((1-r)*8,0,1)*255));save(name,a,path,'oval feather removes rectangular backdrop')
Path('design/reward-polish-art.json').write_text(json.dumps(manifest,indent=2)+'\n')
