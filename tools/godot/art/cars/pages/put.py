import cv2,sys,json,os
S=os.environ['PAGES']+'/out/';D='godot/catalogue/'
for p in json.load(open('godot/data/catalogue.json'))['pages']:
    if p.startswith('page_'): continue
    f=S+(p if p.startswith('index') else p[4:])+'.png'
    if os.path.exists(f) and (not os.path.exists(D+p+'.webp') or os.path.getmtime(f)>os.path.getmtime(D+p+'.webp')): cv2.imwrite(D+p+'.webp',cv2.imread(f),[cv2.IMWRITE_WEBP_QUALITY,95]);print(p,end=' ')
