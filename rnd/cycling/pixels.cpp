// Optional native acceleration for the same perspective-correct depth buffer as raster.cjs.
#include <cmath>
#include <algorithm>
#include <cstdint>
using namespace std;
using byte_t=unsigned char;
#ifdef _WIN32
#define API extern "C" __declspec(dllexport)
#else
#define API extern "C"
#endif
API void fillMesh(int W,int H,byte_t* pix,float* Z,float* v,uint16_t* ids,int len,byte_t* tx,int tw,int th,float* uv){
 for(int i=0;i<len;i+=3){
 auto A=v+6*ids[i],B=v+6*ids[i+1],C=v+6*ids[i+2];
 float ax=*A,ay=A[1],bx=*B,by=B[1],cx=*C,cy=C[1],za=A[2],zb=B[2],zc=C[2];
 if(min({za,zb,zc})<=0)continue;
 int l=max(0,(int)ceil(min({ax,bx,cx}))),h=min(W-1,int(max({ax,bx,cx}))),t=max(0,(int)ceil(min({ay,by,cy}))),u=min(H-1,int(max({ay,by,cy})));
 if(l>h||t>u)continue;
 float dx=bx-ax,dy=by-ay,ex=cx-ax,ey=cy-ay,area=dx*ey-dy*ex;if(area>=-.00001f)continue;
 float s=ey/area,f=-ex/area,q=-dy/area,p=dx/area;
 for(int y=t;y<=u;y++){
 float a=(l-ax)*s+(y-ay)*f,b=(l-ax)*q+(y-ay)*p;
 for(int x=l,o=y*W+l;x<=h;x++,o++,a+=s,b+=q){
 if(a<-.00002f||b<-.00002f||a+b>1.00002f)continue;
 float d=za+a*(zb-za)+b*(zc-za);if(d<=Z[o])continue;Z[o]=d;auto out=pix+o*3;
 if(tx){
 int I=2*ids[i],J=2*ids[i+1],K=2*ids[i+2];float U=((1-a-b)*uv[I]*za+a*uv[J]*zb+b*uv[K]*zc)/d,V=((1-a-b)*uv[I+1]*za+a*uv[J+1]*zb+b*uv[K+1]*zc)/d;
 int O=4*(int(clamp(U,0.f,1.f)*(tw-1))+tw*int(clamp(1-V,0.f,1.f)*(th-1)));
 for(int j=0;j<3;j++)out[j]=tx[O+j];
 }else for(int j=0;j<3;j++)out[j]=(byte_t)min(255.f,A[j+3]+a*(B[j+3]-A[j+3])+b*(C[j+3]-A[j+3]));
 }}}
}
API void finish(int W,int H,byte_t* pix,float* Z){
 int R=max(1,W/400),N=W*H;
 int pts[]={-1,1,W,-W,-3*R,3*R,-3*W*R,3*W*R,(6+5*W)*R,(6-5*W)*R,(-6-5*W)*R,(-6+5*W)*R,13*W*R,-13*W*R,-13*R,13*R};
 for(int i=0;i<N;i++){
 float z=Z[i],a=0;
 if(z>.04f&&i>=13*W*R&&i<N-13*W*R){float inv=1/(z*z);
 for(int k=0;k<16;k++){float d=(Z[i+pts[k]]-z)*inv;if(d>.003f+k*.0018f&&d<.26f)a+=1-d*3;}}
 float x=float(i%W)/W-.5f,y=float(i)/N-.5f;
 float f=1-.029f*a-.26f*(x*x+y*y),fog=.12f*clamp(1-z*7,0.f,1.f),noise=(((uint32_t(i)*16807^uint32_t(i)*13891)&255)/255.f-.5f)*1.1f;
 for(int k=0;k<3;k++)pix[i*3+k]=(byte_t)clamp(pix[i*3+k]*f*(1-fog)+fog*(9+k*16)+noise,0.f,255.f);
 }
}
