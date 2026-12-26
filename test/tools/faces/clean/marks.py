import mediapipe as mp,cv2,numpy as np,json
A=json.load(open('ang.json'));fm=mp.solutions.face_mesh.FaceMesh(static_image_mode=True,max_num_faces=1,refine_landmarks=True,min_detection_confidence=.15)
import sys
ids=sys.argv[1:] or [i for i in A if not i.startswith('zz')];out=json.load(open('fc/marks.json'));S=[]
for i in ids:
    o=cv2.imread(f'fc/fl_{i}.png');r=None
    for sc in(1.,.6,.4):
        q=cv2.copyMakeBorder(cv2.resize(o,None,fx=sc,fy=sc),*[int(200*sc)]*4,cv2.BORDER_REPLICATE);r=fm.process(q[...,::-1].copy())
        if r.multi_face_landmarks:break
    if not r.multi_face_landmarks: print('none',i);out[i]=None;S.append(cv2.resize(o,(480,480)));continue
    L=np.array([[p.x*q.shape[1]/sc-200,p.y*q.shape[0]/sc-200] for p in r.multi_face_landmarks[0].landmark]);out[i]=L.tolist();v=o.copy()
    for k,c in(((33,133,159,145,362,263,386,374),(0,255,0)),((70,105,107,336,334,300),(255,0,255)),((61,291,0,17,13,14),(0,255,255)),((152,),(255,255,0))):
        for j in k:cv2.circle(v,tuple(int(t) for t in L[j]),7,c,-1)
    cv2.putText(v,i,(10,40),0,1.2,(0,0,0),3);S.append(cv2.resize(v,(480,480)))
json.dump(out,open('fc/marks.json','w'))
while len(S)%7:S.append(S[0]*0)
cv2.imwrite('/tmp/mk.jpg',np.vstack([np.hstack(S[k:k+7]) for k in range(0,len(S),7)]))
