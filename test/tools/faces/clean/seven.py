# every expression side by side: python3 fc/seven.py out.jpg [yaw] id id ...
from playwright.sync_api import sync_playwright
import cv2,numpy as np,sys
r=[];S=400;yaw=float(sys.argv[2])
with sync_playwright() as p:
  for i in sys.argv[3:]:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']);pg=b.new_page(viewport={'width':S*7,'height':S});pg.set_default_timeout(150000);er=[];pg.on('pageerror',lambda e:er.append(str(e)))
    pg.goto(f'http://127.0.0.1:8011/e.html?s={S}');pg.wait_for_function('window.ready');n=pg.evaluate("([i,g,y])=>{window.DY=.004;window.YAW=y;return go(i,g,3.3)}",[i,f'/e_{i}.glb',yaw]);x=cv2.imdecode(np.frombuffer(pg.screenshot(),np.uint8),1);b.close();r.append(x);print(i,n,er)
cv2.imwrite(sys.argv[1],np.vstack(r),[1,92])
