#include <math.h>
// v: x,y,z (z toward viewer) per vertex; keep[t]; id, bary out
void raster(const float*v,const int*t,int nt,const unsigned char*keep,int W,int H,int*id,float*bc,float*zb){
 for(int k=0;k<nt;k++){ if(!keep[k])continue; const float*a=v+3*t[3*k],*b=v+3*t[3*k+1],*c=v+3*t[3*k+2];
  float den=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1]); if(fabsf(den)<1e-7f)continue;
  int x0=floorf(fminf(a[0],fminf(b[0],c[0]))),x1=ceilf(fmaxf(a[0],fmaxf(b[0],c[0]))),y0=floorf(fminf(a[1],fminf(b[1],c[1]))),y1=ceilf(fmaxf(a[1],fmaxf(b[1],c[1])));
  if(x0<0)x0=0;if(y0<0)y0=0;if(x1>W-1)x1=W-1;if(y1>H-1)y1=H-1;
  for(int y=y0;y<=y1;y++)for(int x=x0;x<=x1;x++){float px=x+.5f,py=y+.5f;float l0=((b[1]-c[1])*(px-c[0])+(c[0]-b[0])*(py-c[1]))/den,l1=((c[1]-a[1])*(px-c[0])+(a[0]-c[0])*(py-c[1]))/den,l2=1-l0-l1;
   if(l0<-1e-3f||l1<-1e-3f||l2<-1e-3f)continue; float z=l0*a[2]+l1*b[2]+l2*c[2];int i=y*W+x; if(z>zb[i]){zb[i]=z;id[i]=k;bc[3*i]=l0;bc[3*i+1]=l1;bc[3*i+2]=l2;}}}
}
