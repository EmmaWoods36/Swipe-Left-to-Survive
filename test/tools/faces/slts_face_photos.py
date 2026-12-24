import sys,base64,cv2,numpy as np,glob,os
from playwright.sync_api import sync_playwright
W=__import__('os').environ.get('SLTS_FACE_WORK','/home/claude/w/');R='/home/claude/swipe-left-to-survive/'
IDS='malik min jade chloe mia xavier james andrew christy two_am preference house_date broke_dreamer millionaire coworker body_bag dark_humor old_young lucien_reservation_mirage nico_boundary_pusher blake_disruptor julian_softboi_savior love_bomber normal_fake ivy_mercer simone_brooks camila_reyes'.split()
def dec(u): return cv2.imdecode(np.frombuffer(base64.b64decode(u.split(',')[1]),np.uint8),1)
def ref(i,h=460,pick=None):
    c=[pick] if pick else [R+'test/assets/portraits/talk_additions/%s/neutral.webp'%i,R+'assets/portraits/talk_additions/%s/neutral.webp'%i]+sorted(glob.glob(R+'test/assets/portraits/talk/%s/neutral*.webp'%i))+sorted(glob.glob(R+'assets/portraits/talk/%s/neutral*.webp'%i))
    f=[x for x in c if os.path.exists(x)][0];im=cv2.imread(f,-1)
    if im.shape[2]==4: a=im[...,3:]/255.;im=(im[...,:3]*a+np.array([184,160,184])*(1-a)).astype(np.uint8);m=a[...,0]>.5
    else: m=np.ones(im.shape[:2],bool)
    ys=np.where(m.any(1))[0];xs=np.where(m[ys[0]:ys[0]+int(.12*len(ys))].any(0))[0];cx=(xs[0]+xs[-1])//2
    return f,im,ys[0],len(ys),cx
def boot(p):
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']);pg=b.new_page();pg.on('pageerror',lambda e:print('E',e))
    pg.route('**/h.html',lambda r:r.fulfill(path=W+'h.html',content_type='text/html'));pg.route('**/items.js',lambda r:r.fulfill(body='export const ITEMS=[]',content_type='text/javascript'))
    pg.goto('http://127.0.0.1:8010/h.html');pg.wait_for_function('window.ready',timeout=120000);return pg
