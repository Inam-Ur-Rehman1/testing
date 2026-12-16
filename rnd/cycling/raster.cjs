const T=require('three'), sharp=require('sharp'),fs=require('fs');
const W=+process.argv[2],H=W*16/9,N=W*H,clamp=x=>Math.min(1,Math.max(0,x));
let pix=Buffer.alloc(N*3),Z=new Float32Array(N),world=new T.Scene(),cam=new T.PerspectiveCamera(28,W/H,.03,100);
let pos=new Float32Array(100000),mat=new T.Matrix4(),norm=new T.Matrix3(),view=new T.Matrix4(),cv=new T.Vector3(),fr=new T.Frustum();
const dll=process.env.PIXELS&&require('koffi').load(process.env.PIXELS);
const fill=dll?.func('void fillMesh(int,int,void*,void*,void*,void*,int,void*,int,int,void*)');
const finish=dll?.func('void finish(int,int,void*,void*)');
function draw(o){
 if(!o.isMesh||!fr.intersectsObject(o))return;
 let g=o.geometry,xyz=g.attributes.position.array,no=g.attributes.normal.array,ids=g.index.array,m=mat.multiplyMatrices(view,o.matrixWorld).elements,n=norm.getNormalMatrix(o.matrixWorld).elements;
 let c=o.col,r=c>>16,b=c&255,gr=(c>>8)&255;
 let v=pos,tex=o.tex,tx=tex?.data,uv=g.attributes.uv?.array;
 for(let i=0,j=0;i<xyz.length;i+=3,j+=6){
 let x=xyz[i],y=xyz[i+1],z=xyz[i+2],d=1/(m[3]*x+m[7]*y+m[11]*z+m[15]);
 v[j]=W*.5*(1+(m[0]*x+m[4]*y+m[8]*z+m[12])*d);v[j+1]=H*.5*(1-(m[1]*x+m[5]*y+m[9]*z+m[13])*d);v[j+2]=d;
 x=no[i];y=no[i+1];z=no[i+2];
 let a=n[0]*x+n[3]*y+n[6]*z,l=n[1]*x+n[4]*y+n[7]*z,k=n[2]*x+n[5]*y+n[8]*z,s=1/(Math.sqrt(a*a+l*l+k*k)||1);
 a*=s;l*=s;k*=s;
 let sun=Math.max(0,-a*.72+l*.56+k*.38),rim=Math.max(0,a*.8+l*.3-k*.24)**3,highlight=Math.max(0,-a*.45+l*.37+k*.814)**18;
 let ambient=.74+l*.115,gloss=highlight*(o.shine||11);
 v[j+3]=r*(ambient+.48*sun)+rim*94+gloss;
 v[j+4]=gr*(ambient+.397*sun)+rim*70+gloss;
 v[j+5]=b*(ambient+.32*sun)+rim*42+gloss+(1-sun)*7; if(o.flat){v[j+3]=r;v[j+4]=gr;v[j+5]=b}
 }
 if(fill&&ids.BYTES_PER_ELEMENT===2)return fill(W,H,pix,Z,v,ids,ids.length,tx||null,tex?.width||0,tex?.height||0,uv||null);
 for(let i=0;i<ids.length;i+=3){
 let A=ids[i]*6,B=ids[i+1]*6,C=ids[i+2]*6;
 let ax=v[A],ay=v[A+1],bx=v[B],by=v[B+1],cx=v[C],cy=v[C+1],za=v[A+2],zb=v[B+2],zc=v[C+2];
 if(za<=0||zb<=0||zc<=0)continue;
 let l=Math.max(0,Math.ceil(Math.min(ax,bx,cx))),h=Math.min(W-1,Math.max(ax,bx,cx)|0),t=Math.max(0,Math.ceil(Math.min(ay,by,cy))),u=Math.min(H-1,Math.max(ay,by,cy)|0);
 if(l>h||t>u)continue;
 let dx=bx-ax,dy=by-ay,ex=cx-ax,ey=cy-ay,area=dx*ey-dy*ex;if(area>=-.00001)continue;
 let s=ey/area,f=-ex/area,q=-dy/area,p=dx/area;
 let ra=v[A+3],ga=v[A+4],ba=v[A+5],rb=v[B+3]-ra,gb=v[B+4]-ga,bb=v[B+5]-ba,rc=v[C+3]-ra,gc=v[C+4]-ga,bc=v[C+5]-ba;
 for(let y=t;y<=u;y++){
 let a=(l-ax)*s+(y-ay)*f,b=(l-ax)*q+(y-ay)*p;
 for(let x=l,o=y*W+l;x<=h;x++,o++,a+=s,b+=q){
 if(a<-.00001||b<-.00001||a+b>1.00001)continue;
 let d=za+a*(zb-za)+b*(zc-za);if(d<=Z[o])continue;Z[o]=d;let j=o*3;
 if(tex){
 let I=A/3,J=B/3,K=C/3;let U=((1-a-b)*uv[I]*za+a*uv[J]*zb+b*uv[K]*zc)/d,V=((1-a-b)*uv[I+1]*za+a*uv[J+1]*zb+b*uv[K+1]*zc)/d;
 let O=4*((clamp(U)*(tex.width-1)|0)+tex.width*(clamp(1-V)*(tex.height-1)|0));
 pix[j]=tx[O];pix[j+1]=tx[O+1];pix[j+2]=tx[O+2];continue}
 pix[j]=Math.min(255,ra+a*rb+b*rc);pix[j+1]=Math.min(255,ga+a*gb+b*gc);pix[j+2]=Math.min(255,ba+a*bb+b*bc)
 }}}
}
function render(overlay){
 Z.fill(0);
 for(let y=0;y<H;y++){let f=y/H;for(let j=y*W*3;j<(y+1)*W*3;j+=3){pix[j]=5+f*12;pix[j+1]=10+f*24;pix[j+2]=28+f*42}}
 world.updateMatrixWorld();cam.updateMatrixWorld();view.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);fr.setFromProjectionMatrix(view);
 world.traverseVisible(draw);if(finish){finish(W,H,pix,Z)}else{
 let points=[-1,1,W,-W,-4,4,-4*W,4*W,9+7*W,9-7*W,-9-7*W,-9+7*W,18*W,-18*W,-18,18];
 for(let i=0,j=0;i<N;i++,j+=3){
 let z=Z[i],a=0;if(z>.04){for(let k=0;k<16;k++){let d=(Z[i+points[k]]-z)/(z*z);if(d>.003+k*.0018&&d<.26)a+=1-d*3}}
 let f=1-.024*a-.13*((i%W/W-.5)**2+(i/N-.5)**2),fog=.45*clamp(1-z*7),noise=(((Math.imul(i,16807)^Math.imul(i,13891))&255)/255-.5)*4;
 for(let k=0;k<3;k++)pix[j+k]=Math.max(0,Math.min(255,pix[j+k]*f*(1-fog)+fog*(186+k*18)+noise))
 }
 } if(overlay)overlay(pix);return sharp(pix,{raw:{width:W,height:H,channels:3}})
}
module.exports={render,world,cam,T,clamp,W,H};
