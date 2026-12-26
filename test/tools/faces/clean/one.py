# close view of several cleaned faces: python3 fc/one.py out.jpg id id ...
from playwright.sync_api import sync_playwright
import cv2,numpy as np,sys
r=[]
with sync_playwright() as p:
  for i in sys.argv[2:]:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']);pg=b.new_page(viewport={'width':1400,'height':700});pg.set_default_timeout(150000)
    pg.goto('http://127.0.0.1:8011/f.html?s=700');pg.wait_for_function('window.ready');pg.evaluate("([i,g])=>{window.DY=.012;return go(i,g,4.0)}",[i,f'/c_{i}.glb']);x=cv2.imdecode(np.frombuffer(pg.screenshot(),np.uint8),1);b.close();cv2.imwrite(f'fc/one_{i}.png',x);r.append(x)
cv2.imwrite(sys.argv[1],np.vstack(r),[1,93])
