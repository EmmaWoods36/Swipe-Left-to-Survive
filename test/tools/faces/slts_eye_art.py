from slts_face_photos import *
C=dict(millionaire=('millionaire_2',395,100),malik=('malik_gf_3',404,135),min=('min_gf',269,151),jade=('jade',359,139),chloe=('chloe',392,190),mia=('mia',330,180),xavier=('xavier_2',414,128),james=('james_2',365,122),andrew=('andrew_2',319,142),christy=('christy_2',359,115),two_am=('two_am',402,145),preference=('preference',379,133),house_date=('house_date_2',394,139),broke_dreamer=('broke_dreamer',415,94),coworker=('coworker',384,112),body_bag=('body_bag_2',427,113),dark_humor=('dark_humor',372,99),old_young=('old_young',385,157),lucien_reservation_mirage=('lucien_reservation_mirage_2',432,105),nico_boundary_pusher=('nico_boundary_pusher',424,118),blake_disruptor=('blake_disruptor',428,90),julian_softboi_savior=('julian_softboi_savior_2',405,92),love_bomber=('love_bomber_2',379,150),normal_fake=('normal_fake',404,105),ivy_mercer=('ivy_mercer_vs',414,80),simone_brooks=('simone_brooks_vs',385,115),camila_reyes=('camila_reyes_2',324,129))
def art(i): f,x,y=C[i];im=cv2.imread(R+'assets/cutins/eyes/%s.webp'%f,-1);return im[...,:3],(int(x*2.236)-130,int(y*2.236)-120)   # crop 260x200 from here
if __name__=='__main__':
    T=[]
    for i in C:
        im,(x,y)=art(i);p=cv2.copyMakeBorder(im,200,200,200,200,cv2.BORDER_CONSTANT)[y+200:y+400,x+200:x+460];c=cv2.resize(p,(1040,800),interpolation=cv2.INTER_CUBIC)
        for g in range(0,260,20):
            cv2.line(c,(g*4,0),(g*4,800),(255,255,0),1);cv2.putText(c,str(g),(g*4+2,12),0,.45,(255,255,255),1,16)
        for g in range(0,200,20): cv2.line(c,(0,g*4),(1040,g*4),(255,255,0),1);cv2.putText(c,str(g),(2,g*4+14),0,.45,(255,255,255),1,16)
        cv2.putText(c,i,(300,780),2,1,(255,255,255),2,16);T.append(c)
    for k in range(0,26,4):
        g=T[k:k+4];g+=[np.zeros_like(T[0])]*(4-len(g));cv2.imwrite('ar%d.jpg'%(k//4),np.vstack([np.hstack(g[:2]),np.hstack(g[2:])]))
