#!/usr/bin/env python3
"""Deterministic visual slices from owner supplied PNGs. No generated artwork.
The coordinates use the approved display reference dimensions. Text-only masks
are inpainted using neighboring source pixels; full masks remove sample data
or state-dependent content. Original aspect ratios are preserved."""
from pathlib import Path
import argparse, hashlib, json
import numpy as np
from PIL import Image
import cv2
p=argparse.ArgumentParser();p.add_argument('originals',type=Path);p.add_argument('--output',type=Path,default=Path('assets/approved'));p.add_argument('--manifest',type=Path,default=Path('design/approved-art-manifest.json'));args=p.parse_args()
args.output.mkdir(parents=True,exist_ok=True);args.manifest.parent.mkdir(parents=True,exist_ok=True)
names={'daily':'gunluk-odul-oneri','chest':'sandik-oneri','wheel':'sans-carki-oneri','shop':'magaza-oneri','settings':'ayarlar-B-onayli','profile':'oyuncu-merkezi'}
sources={};manifest={'source_commit':'d20e7c4','method':'Approved PNG crops, locally masked lettering, adjacent source texture and edge mattes. Metadata records each crop and restoration; WebP storage.','originals':{},'assets':{}}
expected={'daily':'6d34a78da60ec2204ab48786c6f74e3f6a1f1db7735e26309e30f59f86cbd3ac','chest':'bc48722c88cd288259953fd7f7e162e1ce490f711d284062993fa27ae5fea38b','wheel':'648cf9961ccad5d0025f4004dcb6f98eecebb15c0a1bfefb9b9721120d21fd75','shop':'82522bfd4cfa4966457eaaf78da97b69629035917703e1b536156b8d99572578','settings':'1469f01ce04971c98c2f16022aa50b5478fc79166eeb796163f00f5c781e200c','profile':'0ae222f4648594d021a71c672d71d8795b8634c61159b003a3b949053e7faffa'}
for key,name in names.items():
 f=args.originals/f'kara-dugum-{name}.png';h=hashlib.sha256(f.read_bytes()).hexdigest();assert h==expected[key],f
 im=Image.open(f);assert im.format=='PNG';sources[key]=np.asarray(im.convert('RGB'));manifest['originals'][key]={'file':f.name,'sha256':h,'size':list(im.size)}
def pos(key,box):
 a=sources[key];w=576 if key in ('daily','chest') else 675
 return tuple(round(v*(a.shape[1]/w if i%2==0 else a.shape[0]/1280)) for i,v in enumerate(box))
def save(key,name,box,clean=(),alpha=None,rotate=None):
 a=sources[key];x,y,X,Y=pos(key,box);crop=a[y:Y,x:X].copy()
 mask=np.zeros(crop.shape[:2],dtype=np.uint8)
 for b in clean:
  mode=b[-1] if isinstance(b[-1],str) else 'bright';coords=b[:-1] if isinstance(b[-1],str) else b
  l,t,r,d=pos(key,coords);l,t,r,d=max(0,l-x),max(0,t-y),min(X-x,r-x),min(Y-y,d-y)
  if l>=r or t>=d:continue
  patch=crop[t:d,l:r];gray=cv2.cvtColor(patch,cv2.COLOR_RGB2GRAY)
  if mode=='all':m=np.ones(gray.shape,dtype=np.uint8)*255
  elif mode=='glyph':
   # Remove the dark outline around the bright type as well as its center.
   ink=np.where(gray>90,255,0).astype('uint8')
   m=cv2.dilate(ink,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(7,7)))
  elif mode=='dark':m=np.where(gray<100,255,0).astype('uint8')
  else:m=np.where(gray>105,255,0).astype('uint8')
  m=cv2.dilate(m,np.ones((4,4),np.uint8));mask[t:d,l:r]=np.maximum(mask[t:d,l:r],m)
 if mask.any():crop=cv2.inpaint(crop,mask,4,cv2.INPAINT_TELEA)
 im=Image.fromarray(crop)
 if alpha=='frame':
  opacity=np.full(crop.shape[:2],255,dtype=np.uint8)
  opacity[16:-16,16:-16]=0
  im.putalpha(Image.fromarray(opacity))
 if alpha=='ornament':
  # Retain the photographed ornament and soften its dark navy matte.
  lab=cv2.cvtColor(crop,cv2.COLOR_RGB2LAB)[:,:,0].astype('float32')
  im.putalpha(Image.fromarray(np.uint8(np.clip((lab-22)/42,0,1)*255)))
 if alpha=='circle':
  yy,xx=np.indices((im.height,im.width));r=min(im.width,im.height)/2
  opacity=np.clip((r-np.sqrt((xx-(im.width-1)/2)**2+(yy-(im.height-1)/2)**2))*1.5,0,1)*255
  im.putalpha(Image.fromarray(opacity.astype('uint8')))
 if rotate is not None:im=im.rotate(rotate,resample=Image.Resampling.BICUBIC,expand=False)
 f=args.output/(name+'.webp');im.save(f,'WEBP',quality=94,method=6)
 manifest['assets'][name]={'source':key,'crop':list(box),'clean_masks':[list(b) for b in clean],'alpha':alpha,'size':list(im.size),'sha256':hashlib.sha256(f.read_bytes()).hexdigest()}
def S(k,n,b,*m,**kw):save(k,n,b,m,**kw)
# SHOP: whole *individual* visual blocks, not screenshot hit regions.
S('shop','shop-header',(0,0,675,238),(480,98,531,130,'glyph'),(613,99,651,131,'glyph'),(210,153,467,204,'glyph'))
S('shop','shop-title',(75,132,600,233),(208,149,473,208,'glyph'))
S('shop','shop-tab-on',(38,238,342,305),(123,251,274,282,'glyph'))
S('shop','shop-tab-off',(339,238,623,305),(400,251,558,282,'glyph'))
S('shop','shop-hero',(9,306,667,539),(391,328,571,434,'glyph'),(364,456,623,514,'glyph'))
S('shop','shop-pack',(26,547,654,653),(201,565,369,620,'glyph'),(522,580,597,617,'glyph'))
S('shop','shop-free',(26,893,231,1157),(64,910,197,971,'glyph'),(84,1091,145,1121,'glyph'))
S('shop','shop-wheel-teaser',(239,893,437,1157),(275,910,404,969,'glyph'))
S('shop','shop-ad',(445,893,649,1157),(478,910,616,966,'glyph'),(496,1091,553,1121,'glyph'))
S('shop','shop-footer',(0,1160,675,1280),(149,1197,528,1228,'glyph'))
S('shop','shop-crystal',(445,93,475,134))
S('shop','shop-ticket',(558,91,608,138))
S('shop','shop-bulb',(77,565,165,641))
# Daily login. Keep icons embedded in their day tile; only text and live status are removed.
# Transfer nearby, unlettered material from the same original into large text
# fields. Feather only their edges to avoid the bright boundary streaks that
# full-mask inpainting produces next to gilded filigree.
def restore_fields(key, fields):
 original=sources[key];out=original.copy()
 for box,donor in fields:
  l,t,r,d=pos(key,donor);x,y,X,Y=pos(key,box)
  sample=cv2.resize(original[t:d,l:r],(X-x,Y-y),interpolation=cv2.INTER_LINEAR)
  # Preserve grain but exclude isolated glints in the donor. Poisson blending
  # follows the original colour at the perimeter, including gold and navy fields.
  median=np.median(sample.reshape(-1,3),axis=0)
  sample=np.uint8(np.clip(sample,median-7,median+7))
  mask=np.full(sample.shape[:2],255,np.uint8)
  mixed=cv2.seamlessClone(sample,out,mask,((x+X)//2,(y+Y)//2),cv2.NORMAL_CLONE)
  out[y:Y,x:X]=mixed[y:Y,x:X]
 return out
daily_fields=[
 ((95,381,481,425),(81,385,95,418)),((219,623,357,654),(229,622,346,626)),
 ((124,449,456,481),(91,449,119,480))]
for x,X in [(101,174),(23,100),(247,321),(174,247),(470,552)]:
 daily_fields.extend([((x+5,690,X-6,715),(x+10,692,x+13,708)),((X-30,714,X-4,742),(x+5,718,x+12,738)),
  ((x+8,795,X-8,824),(x+8,807,x+14,821))])
sources['daily']=restore_fields('daily',daily_fields)
S('daily','daily-bg',(0,0,576,250))
S('daily','daily-hero',(0,251,576,448))
S('daily','daily-prize-crystal',(115,489,461,677))
daily_surface=sources['daily']
coupon_field=[((228,506,340,617),(208,514,227,550))]
sources['daily']=restore_fields('daily',coupon_field)
S('daily','daily-prize-coupon',(115,489,461,677))
sources['daily']=daily_surface
S('daily','daily-main-crystal',(221,502,354,618))
S('daily','daily-ticket',(180,737,242,794))
S('daily','daily-amount-plaque',(180,613,400,668),(223,625,355,654,'all'))
for name,x,X in [('daily-card',101,174),('daily-card-current',23,100),('daily-card-single',247,321),('daily-card-coupon',174,247),('daily-card-chest',470,552)]:
 S('daily',name,(x,685,X,833))
S('daily','daily-card-crystal',(110,743,169,793))
S('daily','daily-button',(134,889,441,960),(224,909,354,942,'all'))
S('daily','daily-bottom',(0,960,576,1007))
S('daily','daily-surround',(0,446,576,1007))
S('daily','daily-left',(0,450,24,950))
S('daily','daily-right',(552,450,576,950))
S('daily','daily-band',(0,448,576,489),(125,449,455,480,'all'))
S('daily','daily-week',(0,833,576,887),(122,843,452,875,'all'))
# Feather just the outer background pixels of isolated decorations. The original
# button edges and bevel stay opaque; the unrelated rectangle around them does not.
def decoration_alpha(name, key, outline=None, feather=None):
 rec=manifest['assets'][name];x,y,X,Y=pos(key,rec['crop']);f=args.output/(name+'.webp')
 im=Image.open(f).convert('RGBA')
 if outline:
  points=np.array([np.subtract(pos(key,p),(x,y)) for p in outline],dtype=np.int32)
  alpha=np.zeros((Y-y,X-x),np.uint8);cv2.fillPoly(alpha,[points],255,lineType=cv2.LINE_AA)
 else:
  yy,xx=np.indices((Y-y,X-x));alpha=(255*np.minimum(np.clip(np.minimum(xx,X-x-1-xx)/feather[0],0,1),np.clip(np.minimum(yy,Y-y-1-yy)/feather[1],0,1))).astype('uint8')
 im.putalpha(Image.fromarray(alpha));im.save(f,'WEBP',quality=94,method=6)
 rec.update(alpha=outline or {'source_edge_feather':feather},sha256=hashlib.sha256(f.read_bytes()).hexdigest())
# Clear the unused centre of the border-image so no printed sample content is
# stored underneath the modal, even in the source asset's transparent interior.
edge_file=args.output/'daily-surround.webp';edge=Image.open(edge_file).convert('RGBA')
frame_alpha=np.full((edge.height,edge.width),255,np.uint8)
frame_alpha[2:-73,34:-34]=0
edge.putalpha(Image.fromarray(frame_alpha));edge.save(edge_file,'WEBP',quality=94,method=6)
manifest['assets']['daily-surround'].update(alpha={'frame_insets':[2,34,73,34]},sha256=hashlib.sha256(edge_file.read_bytes()).hexdigest())
decoration_alpha('daily-button','daily',[(136,924),(150,915),(158,901),(185,892),(390,892),(417,905),(425,918),(439,923),(424,932),(414,946),(391,955),(185,956),(164,950),(150,932)])
decoration_alpha('daily-prize-crystal','daily',feather=(22,14))
decoration_alpha('daily-prize-coupon','daily',feather=(22,14))
decoration_alpha('daily-ticket','daily',[(181,753),(233,739),(242,776),(191,790)])
for name,rec in manifest['assets'].items():
 if rec['source']=='daily':rec['source_texture_transfers']=daily_fields+(coupon_field if name=='daily-prize-coupon' else [])
chest_fields=[
 ((201,474,334,558),(254,461,273,474)),
 ((385,503,514,538),(424,501,494,506)),
 ((174,566,405,599),(176,555,288,566)),
 ((261,1019,503,1109),(263,1106,421,1119))]
for idx,(x,X) in enumerate([(0,90),(90,166),(166,241),(241,317),(317,393),(393,470),(470,576)]):
 l,r=(x+13,X-12) if idx<6 else (x+6,X-7)
 chest_fields.extend([((l,785,r,832),(x+17,830,X-18,839)),((l,892,r,946 if idx==6 else 925),(x+16,939 if idx not in [0,6] else 943,X-17,947))])
chest_fields.append(((30,919,69,954),(19,902,32,915)))
sources['chest']=restore_fields('chest',chest_fields)
# Chest slices use contiguous full-width bands; no button or label is baked in.
S('chest','chest-header',(0,0,576,154),(123,89,461,135,'all'))
S('chest','chest-hero',(0,154,576,438),(317,242,507,328,'all'))
S('chest','chest-claim',(0,438,576,636))
S('chest','chest-streak',(0,636,576,768),(74,666,504,701,'all'),(243,728,328,755,'all'))
for i,(x,X) in enumerate([(0,90),(90,166),(166,241),(241,317),(317,393),(393,470),(470,576)],1):
 masks=[]

 S('chest',f'chest-day-{i}',(x,768,X,968),*masks)
S('chest','chest-bonus',(0,968,576,1156))
S('chest','chest-return',(0,1156,576,1280),(179,1185,397,1227,'all'))
S('chest','chest-footer',(0,1244,576,1280))
for name,rec in manifest['assets'].items():
 if rec['source']=='chest':rec['source_texture_transfers']=chest_fields
# The towers, wheel rim and pedestal form one fixed, unbroken band. The SVG rotates
# only the inset circular face. Its moving data never includes the scenery or rim.
wheel_title=[((147,150,526,218),(135,157,150,210)),((178,231,501,263),(184,225,486,232))]
sources['wheel']=restore_fields('wheel',wheel_title)
S('wheel','wheel-header',(0,0,675,265))
manifest['assets']['wheel-header']['source_texture_transfers']=wheel_title
wheel_text=[(307,392,373,440),(430,431,505,477),(484,549,553,598),(427,667,500,716),
 (275,713,396,750),(168,645,257,691),(127,548,185,592),(179,429,253,475)]
# Transfer nearby blank marble from the same wedge behind each dynamic number;
# inpainting across bright crystals used to introduce yellow strokes under the type.
wheel_donors=[(313,442,362,456),(424,477,473,487),(486,597,531,604),(425,714,473,726),
 (300,751,369,765),(177,690,240,709),(131,593,175,603),(189,476,241,486)]
original=sources['wheel'];cleaned=original.copy()
for dest,donor in zip(wheel_text,wheel_donors):
 x,y,X,Y=pos('wheel',dest);l,t,r,d=pos('wheel',donor)
 texture=cv2.resize(original[t:d,l:r],(X-x,Y-y),interpolation=cv2.INTER_LINEAR)
 yy,xx=np.indices((Y-y,X-x));blend=np.clip(np.minimum(np.minimum(xx,X-x-1-xx),np.minimum(yy,Y-y-1-yy))/4,0,1)[:,:,None]
 cleaned[y:Y,x:X]=(cleaned[y:Y,x:X]*(1-blend)+texture*blend).astype(np.uint8)
# The pointer projects over the rotating face. Restore those few face pixels
# from the diametrically opposite position under the hub's rotational symmetry.
face=cleaned.copy();cx,cy=pos('wheel',(335,546))
x,y,X,Y=pos('wheel',(310,269,363,335))
face[y:Y,x:X]=cleaned[2*cy-Y:2*cy-y,2*cx-X:2*cx-x][::-1,::-1]
sources['wheel']=face
S('wheel','wheel-disc',(46,258,626,838))
manifest['assets']['wheel-disc']['pointer_repair']={'rotate_180_about':[335,546],'rect':[310,269,363,335]}
sources['wheel']=cleaned
S('wheel','wheel-stage',(0,265,675,835))
sources['wheel']=original
for name in ['wheel-disc','wheel-stage']:
 manifest['assets'][name]['source_texture_transfers']=[{'from':a,'to':b} for a,b in zip(wheel_donors,wheel_text)]
S('wheel','wheel-pointer',(311,266,363,331))
S('wheel','wheel-crystal',(301,341,367,398))
S('wheel','wheel-hint',(297,638,373,719))
S('wheel','wheel-result',(0,835,675,951),(137,864,550,911,'all'))
S('wheel','wheel-spin-off',(0,951,675,1053),(130,980,550,1023,'all'))
S('wheel','wheel-spin-ready',(0,1053,675,1152),(139,1075,552,1130,'all'))
S('wheel','wheel-ad',(0,1053,675,1152),(218,1081,550,1127,'all'))
S('wheel','wheel-footer',(0,1152,675,1280),(212,1158,464,1188,'all'))
S('wheel','wheel-side-left',(0,267,35,1150))
S('wheel','wheel-side-right',(640,267,675,1150))
# Model B: the shared frame has no sampled controls in its rendered interior.
# Insets are rendered by CSS border-image; each real control sizes to its text.
S('settings','settings-header',(0,0,675,110),(222,45,454,88,'all'))
S('settings','settings-tab-on',(20,113,246,179),(121,130,206,162,'all'))
S('settings','settings-tab-off',(247,113,451,179),(334,130,416,162,'all'))
S('settings','settings-tab-support',(453,113,656,179),(534,130,626,162,'all'))
S('settings','settings-frame',(24,312,651,705),alpha='frame')
S('settings','settings-texture',(279,377,394,457))
S('settings','settings-globe',(46,229,96,278),alpha='ornament')
S('settings','settings-speaker',(53,393,109,439),alpha='ornament')
S('settings','settings-phone',(49,534,110,586),alpha='ornament')
S('settings','settings-trace',(44,625,124,676),alpha='ornament')
S('settings','settings-lamp',(495,402,522,430),alpha='circle')
S('settings','settings-theme',(22,726,654,806),(124,744,410,787,'all'))
S('settings','settings-tutorial',(22,815,654,894),(124,832,463,877,'all'))
S('settings','settings-footer',(0,901,675,1280),(136,1220,546,1256,'all'))
# Profile: preserve decorative portrait, identity/XP, panels, metrics and temple.
S('profile','profile-header',(0,0,675,225),(487,119,529,146,'glyph'),(613,118,647,145,'glyph'),(207,179,467,210,'glyph'))
# The identity and goal borders are sliced in CSS. All variable labels, progress bars
# and buttons live inside the frame. Borrow the blank interior texture from this PNG.
S('profile','profile-grain',(365,244,432,319))
S('profile','profile-identity',(25,227,653,405),(45,242,629,391,'all'))
# The metallic buttons have a horizontal highlight. Reconstruct the blank
# lettering field from its own clear rows, preserving the gold bevels.
def plaque(key, name, bounds, field):
 x,y,X,Y=pos(key,field)
 original=sources[key]
 clean=original.copy()
 weight=np.linspace(0,1,Y-y+2,dtype=np.float32)[1:-1,None,None]
 clean[y:Y,x:X]=np.round((1-weight)*original[y-1:y,x:X]+weight*original[Y:Y+1,x:X]).astype(np.uint8)
 sources[key]=clean
 try:
  S(key,name,bounds)
  manifest['assets'][name]['interpolated_lettering_field']=list(field)
 finally:sources[key]=original

plaque('profile','profile-level-plaque',(441,258,621,318),(475,275,591,299))
decoration_alpha('profile-level-plaque','profile',feather=(8,8))
S('profile','profile-avatar',(58,245,178,362))
S('profile','profile-account',(26,416,649,488),(115,425,421,479,'glyph'),(478,437,611,473,'glyph'))
S('profile','profile-cloud',(26,487,649,551),(114,496,430,532,'glyph'),(461,496,622,531,'glyph'))
S('profile','profile-gamepad',(54,429,109,481))
S('profile','profile-cloud-icon',(57,494,111,536))
plaque('profile','profile-sync-button',(452,494,630,537),(478,504,606,526))
S('profile','profile-tab-on',(26,563,245,625),(58,578,216,608,'glyph'))
S('profile','profile-tab-off',(245,563,449,625),(273,578,420,608,'glyph'))
S('profile','profile-goal',(26,637,651,854),(51,650,625,833,'all'))
S('profile','profile-goal-treasure',(44,672,218,830))
decoration_alpha('profile-goal-treasure','profile',feather=(20,15))
plaque('profile','profile-goal-button',(245,786,565,837),(274,797,536,820))
for n,b,m in [('score',(27,862,335,948),(126,877,276,933)),('stars',(340,862,650,948),(444,876,548,933)),('finished',(27,953,335,1040),(124,963,270,1022)),('ratio',(340,953,650,1040),(443,963,584,1022))]:
 S('profile','profile-'+n,b,(*m,'glyph'))
S('profile','profile-levels',(27,1059,334,1152),(115,1083,280,1125,'glyph'))
S('profile','profile-ranking',(340,1059,652,1152),(466,1071,625,1131,'glyph'))
S('profile','profile-footer',(0,1165,675,1280),(244,1171,429,1202,'glyph'))
# A group of slices can share a restored source bitmap. Store the potentially
# long list of source sample coordinates just once per shared revision.
groups={}
for name,record in manifest['assets'].items():
 transfers=record.pop('source_texture_transfers',None)
 if not transfers:continue
 group=next((key for key,value in groups.items() if value==transfers),None)
 if group is None:
  group=name
  groups[group]=transfers
 record['texture_transfer_group']=group
manifest['texture_transfer_groups']=groups
args.manifest.write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n')
print('Approved original images:',len(sources),'derived images:',len(manifest['assets']))
