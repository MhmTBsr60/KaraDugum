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
sources={};manifest={'source_commit':'d20e7c4','method':'Original PNG crops; local masked text removal with OpenCV Telea (no generative art); WebP storage; original proportions retained','originals':{},'assets':{}}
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
  elif mode=='dark':m=np.where(gray<100,255,0).astype('uint8')
  else:m=np.where(gray>105,255,0).astype('uint8')
  m=cv2.dilate(m,np.ones((4,4),np.uint8));mask[t:d,l:r]=np.maximum(mask[t:d,l:r],m)
 if mask.any():crop=cv2.inpaint(crop,mask,4,cv2.INPAINT_TELEA)
 im=Image.fromarray(crop)
 if alpha=='circle':
  yy,xx=np.indices((im.height,im.width));r=min(im.width,im.height)/2
  opacity=np.clip((r-np.sqrt((xx-(im.width-1)/2)**2+(yy-(im.height-1)/2)**2))*1.5,0,1)*255
  im.putalpha(Image.fromarray(opacity.astype('uint8')))
 if rotate is not None:im=im.rotate(rotate,resample=Image.Resampling.BICUBIC,expand=False)
 f=args.output/(name+'.webp');im.save(f,'WEBP',quality=94,method=6)
 manifest['assets'][name]={'source':key,'crop':list(box),'clean_masks':[list(b) for b in clean],'alpha':alpha,'size':list(im.size),'sha256':hashlib.sha256(f.read_bytes()).hexdigest()}
def S(k,n,b,*m,**kw):save(k,n,b,m,**kw)
# SHOP: whole *individual* visual blocks, not screenshot hit regions.
S('shop','shop-header',(0,0,675,134),(484,100,530,129),(617,99,648,129))
S('shop','shop-title',(75,132,600,233),(207,151,480,205,'all'))
S('shop','shop-tab-on',(38,238,342,305),(116,251,269,285))
S('shop','shop-tab-off',(339,238,623,305),(400,250,561,285))
S('shop','shop-hero',(9,306,667,539),(393,330,608,435),(362,460,632,513))
S('shop','shop-pack',(26,547,654,653),(202,569,368,619),(526,580,598,620))
S('shop','shop-free',(26,893,231,1157),(65,911,196,966),(82,1086,150,1121))
S('shop','shop-wheel-teaser',(239,893,437,1157),(275,910,404,967))
S('shop','shop-ad',(445,893,649,1157),(478,910,616,967),(496,1086,560,1121))
S('shop','shop-footer',(0,1160,675,1280),(151,1195,530,1230))
S('shop','shop-crystal',(445,93,475,134))
S('shop','shop-ticket',(558,91,608,138))
S('shop','shop-bulb',(77,565,165,641))
# Daily login modal: source header, award/ornament, cards, button, independent frame borders.
S('daily','daily-bg',(0,0,576,250))
S('daily','daily-hero',(0,251,576,448),(94,384,482,419,'all'))
S('daily','daily-prize-crystal',(120,493,456,671),(220,623,372,653))
S('daily','daily-main-crystal',(221,502,354,618))
S('daily','daily-ticket',(181,740,243,797))
S('daily','daily-amount-plaque',(180,613,400,668),(223,625,355,654))
S('daily','daily-card',(101,685,174,832),(111,693,165,717),(148,717,169,738),(111,796,165,822),(108,739,168,794,'all'))
S('daily','daily-card-current',(22,685,100,832),(31,693,91,716),(68,717,94,741),(39,795,84,825),(29,742,93,794,'all'))
S('daily','daily-card-crystal',(112,744,169,793))
S('daily','daily-card-single',(35,743,82,795))
S('daily','daily-card-chest',(475,737,547,794))
S('daily','daily-button',(134,889,441,960),(224,909,354,941,'dark'))
S('daily','daily-bottom',(0,956,576,1007))
S('daily','daily-left',(0,450,24,950))
S('daily','daily-right',(552,450,576,950))
# Separate chest.
S('chest','chest-header',(0,0,576,154),(123,90,461,135))
S('chest','chest-hero',(0,154,576,438),(308,245,518,325))
S('chest','chest-claim',(12,439,564,628),(205,478,336,553),(383,505,517,543),(175,568,404,593))
S('chest','chest-streak',(0,641,576,771),(74,667,502,703),(247,727,323,754))
for i,(x,X) in enumerate([(5,90),(91,163),(165,239),(241,316),(319,391),(394,471),(473,571)],1):
 S('chest',f'chest-day-{i}',(x,771,X,966),(x+8,787,X-8,832),(x+9,894,X-7,945),(x+22,920,X-14,952,'all') if i==1 else (x+9,900,X-6,946))
S('chest','chest-bonus',(13,978,560,1153),(260,1028,444,1097))
S('chest','chest-return',(120,1165,458,1247),(183,1189,395,1225,'dark'))
S('chest','chest-footer',(0,1244,576,1280))
# Original wheel geometry. Remove sample values and icons, retain rim, spokes, texture, hub.
# Pointer is extracted separately; it is stationary and is excluded from rotating artwork.
S('wheel','wheel-header',(0,0,675,270),(151,151,529,212,'all'),(175,231,505,262,'all'))
S('wheel','wheel-disc',(46,258,626,838),
  (309,266,368,333,'all'),(298,395,377,442,'all'),(425,430,510,482,'all'),
  (488,547,575,606,'all'),(423,668,510,724,'all'),(265,710,411,752,'all'),
  (161,642,265,694,'all'),(122,544,204,601,'all'),(173,428,253,484,'all'),alpha='circle')
S('wheel','wheel-pointer',(312,263,365,332))
S('wheel','wheel-crystal',(301,341,367,398))
S('wheel','wheel-hint',(297,638,373,719))
S('wheel','wheel-result',(33,839,641,941),(107,864,573,912,'all'))
S('wheel','wheel-spin-off',(85,963,593,1048),(130,980,552,1024,'all'))
S('wheel','wheel-ad',(62,1054,612,1153),(220,1080,555,1125,'all'))
S('wheel','wheel-footer',(0,1150,675,1280),(207,1157,483,1191,'all'))
S('wheel','wheel-side-left',(0,267,35,1150))
S('wheel','wheel-side-right',(640,267,675,1150))
# Settings model B: source panel/frame and original individual icons.
S('settings','settings-header',(0,0,675,110),(220,46,457,90))
S('settings','settings-tab-on',(20,113,246,179),(122,133,204,159))
S('settings','settings-tab-off',(247,113,451,179),(333,133,421,159))
S('settings','settings-tab-support',(453,113,656,179),(535,133,622,159))
S('settings','settings-language',(20,210,655,296),(112,234,273,270,'all'),(368,234,600,273,'all'))
S('settings','settings-sound-card',(20,310,656,706),(217,328,453,356),(121,400,324,434),(410,399,537,441,'all'),(116,463,485,496,'all'),(534,465,618,492),(119,542,335,577),(410,540,538,583,'all'),(578,548,622,574),(130,625,386,678),(409,624,537,669,'all'))
S('settings','settings-toggle-on',(412,394,534,442),(433,406,485,427))
S('settings','settings-toggle-off',(412,394,534,442),(424,398,527,440,'all'))
S('settings','settings-theme',(22,726,654,806),(125,746,467,783))
S('settings','settings-tutorial',(22,815,654,894),(125,837,502,870))
S('settings','settings-footer',(0,901,675,1280),(139,1223,545,1254,'all'))
S('settings','settings-effects-heading',(20,310,656,374),(214,327,454,357,'all'))
S('settings','settings-audio',(20,374,656,516),(121,398,330,435,'all'),(410,393,537,443,'all'),(110,454,487,501,'all'),(520,450,635,503,'all'))
S('settings','settings-haptic',(20,516,656,604),(120,539,345,578,'all'),(411,534,641,587,'all'))
S('settings','settings-light',(20,604,656,706),(126,621,389,681,'all'),(409,620,539,674,'all'))
# Profile: preserve decorative portrait, identity/XP, panels, metrics and temple.
S('profile','profile-header',(0,0,675,225),(482,119,523,144),(612,119,648,145),(197,183,480,210))
S('profile','profile-identity',(25,227,653,405),(181,247,414,331,'all'),(469,274,591,307,'all'),(177,334,629,390,'all'),(58,246,175,363,'all'))
S('profile','profile-avatar',(57,246,178,363))
S('profile','profile-account',(26,416,649,488),(115,423,419,479,'all'),(472,439,605,474,'all'))
S('profile','profile-cloud',(26,487,649,551),(115,497,431,534,'all'),(467,499,613,535,'all'))
S('profile','profile-tab-on',(26,563,245,625),(56,577,218,610))
S('profile','profile-tab-off',(245,563,449,625),(270,577,425,610))
S('profile','profile-goal',(26,637,651,854),(239,648,446,679,'all'),(230,684,528,745,'all'),(219,750,576,775,'all'),(271,795,545,829,'all'))
for n,b,m in [('score',(27,862,335,948),(128,879,300,932)),('stars',(340,862,650,948),(443,879,629,932)),('finished',(27,953,335,1040),(128,968,302,1020)),('ratio',(340,953,650,1040),(443,968,624,1020))]:
 S('profile','profile-'+n,b,m)
S('profile','profile-levels',(27,1059,334,1152),(116,1082,282,1125))
S('profile','profile-ranking',(340,1059,652,1152),(449,1077,631,1129))
S('profile','profile-footer',(0,1165,675,1280),(221,1175,448,1202))
args.manifest.write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n')
print('Approved original images:',len(sources),'derived images:',len(manifest['assets']))
