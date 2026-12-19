// Full cranial surfaces with fitted profiles, separate jaw, oral cavity, ears and eyelids.
const {T,ball,group}=require('./stage.cjs');
const {createCanvas,Image}=require('@napi-rs/canvas'),fs=require('fs');
let atlas;
async function load(){
 let f=require('sharp')(__dirname+'/cast-map.png');
 let {data,info}=await f.ensureAlpha().raw().toBuffer({resolveWithObject:true});
 atlas={data,width:info.width,height:info.height}
}
const contours=[
 [[23,5,8,-26],[35,70,79,-19],[61,121,129,-7],[103,162,168,2],[158,193,192,7],[208,202,205,8],[267,198,209,8],[305,193,205,7],[346,181,190,10],[383,183,195,12],[418,179,192,16],[472,171,179,22],[525,167,162,33],[556,155,148,43],[580,132,132,55],[605,104,111,72],[633,78,86,98],[650,49,54,124],[658,7,12,141]],
 [[15,6,9,-12],[36,94,101,-10],[63,148,166,-3],[97,198,206,0],[139,220,218,9],[173,230,224,10],[221,223,216,12],[259,211,204,9],[297,196,194,8],[337,180,184,11],[375,177,192,16],[413,170,185,23],[472,165,175,27],[511,161,169,29],[549,156,149,39],[572,139,133,53],[602,99,104,76],[628,68,77,101],[641,39,49,121],[646,5,12,143]]
];
let cache=[null,null],mat=new T.MeshBasicMaterial();
const sq=x=>x*x,gauss=(x,y,w,h)=>Math.exp(-sq(x/w)-sq(y/h));
function create(id){
 let points=[],uv=[],index=[],C=contours[id],eye=id?335:347,lip=id?511:535,center=id?1343:445,N=96;
 let levels=C.map(x=>x[0]);
 for(let y=120;y<630;y+=9)if(!levels.includes(y)&&Math.abs(y-lip)>6)levels.push(y);
 levels.push(lip,lip);levels.sort((a,b)=>a-b);
 for(let j=0;j<levels.length;j++){
 let y=levels[j],i=Math.max(1,C.findIndex(r=>r[0]>=y)),prev=C[i-1],next=C[i];
 let [_,w,d,offset]=prev.map((v,k)=>v+(next[k]-v)*(y-prev[0])/(next[0]-prev[0]));
 for(let h=0;h<=N;h++){
 let u=2*Math.PI*(h/N-.5),sn=Math.sin(u),cs=Math.cos(u),x=w*sn,ax=Math.abs(x),front=Math.max(0,cs),nose=id?432:459,lower=y>lip||levels[j-1]===lip;
 let z=offset+d*cs;
 let cheek=gauss(ax-99,y-eye-66,54,56);
 z+=front*(21*cheek-17*gauss(ax-87,y-eye,59,24)+14*gauss(ax-95,y-eye+32,60,31)+55*gauss(x,y-nose+9,37,31)+28*gauss(x,y-nose+67,27,70)+18*gauss(x,y-lip,84,31)+13*gauss(x,y-lip-74,64,41));
 if(id&&y<239)z+=front*(5*Math.sin(x*.077+y*.018)+4*Math.cos(y*.089));
 let tx=center+x+front*(id?3:4);
 if(cs<0)tx=center+Math.sign(sn)*w*.985;
 let ty=y;
 if(cs<-.2&&y>eye)ty=eye+(y-eye)*.17;
 if(id&&y<129)tx=center+(tx-center)*.89;
 if(!id&&y<200)tx=center+(tx-center)*.99;
 let mouth=front*Math.max(0,1-sq(ax/77)),fy=y-lip;
 let M=mouth*Math.exp(-Math.abs(fy)/(lower?118:32));
 let smile=front*gauss(ax-67,fy,38,37);
 let lid=front*gauss(ax-85,y-eye,38,23);
 let eyebrow=front*gauss(ax-88,y-eye+37,68,23);
 let upperLip=lip+(id?-.06:-.027)*ax;
 if(y===lip)ty=upperLip+(lower?1:-1)*mouth;
 points.push({x,y,z,tx,ty,lower,M,smile,lid,eyebrow,mouth,eye,front});
 let n=j*(N+1)+h;
 if(j&&h&&levels[j-1]!==y)index.push(n-N-2,n-1,n-N-1,n-N-1,n-1,n);
 }}
 let g=new T.BufferGeometry();
 let xyz=new T.BufferAttribute(new Float32Array(points.length*3),3),st=new T.BufferAttribute(new Float32Array(points.length*2),2);
 g.setAttribute('position',xyz);g.setAttribute('uv',st);g.setIndex(index);
 g.boundingSphere=new T.Sphere(new T.Vector3(),.37);
 return {g,points,xyz,st}
}
function face(p,id,open,jaw,smile,gaze,brow,round){
 const {g,points,xyz,st}=cache[id]??=create(id);
 let scale=.000682,lip=id?511:535,span=jaw*(1-Math.min(.47,round));
 for(let i=0;i<points.length;i++){
 let {x,y,z,tx,ty,lower,M,smile:S,lid,eyebrow,mouth,eye,front}=points[i];
 let sy=338-y+(lower?-41:9)*M*span+smile*S*18+brow*eyebrow*(x>0?17:11);
 let sx=x*(1+M*(smile*.058-round*.28));
 xyz.setXYZ(i,sx*scale,sy*scale,(z-8-(lower?span*M*8:0))*scale);
 if(lid>.04){
  let h=y-eye;
  if(Math.abs(h)<20&&Math.abs(Math.abs(x)-87)<48){
    tx-=gaze*720*lid;
    if(open<.6)ty=eye+(h<0?-1:1)*(17+Math.abs(h)*.26);
  }
 }
 st.setXY(i,tx/1773,1-ty/886)
 }
 g.computeVertexNormals();let m=new T.Mesh(g,mat);m.tex=atlas;m.col=0xffffff;p.add(m);
 // Teeth and tongue occupy the recessed space between moving lips.
 let q=group(p,0,(338-lip-13*span)*scale,id?.122:.122);
 let h=.002+span*.019;
 ball(q,0x3a1421,0,0,-.007,.048,h,.012);
 if(span>.24){ball(q,0xf5dfcd,0,h*.37,.005,.033,h*.21,.002);ball(q,0x9d3f43,0,-h*.46,.002,.034,h*.29,.002)}
 for(let s of [-1,1]){
 let sc=id?0xaf6540:0xd98b6d;
 ball(p,sc,s*.125,-.037,.001,.026,.051,.019);
 ball(p,id?0x8d482d:0xc97857,s*.132,-.037,.012,.012,.03,.006);
 ball(p,id?0x85412c:0xad5c44,s*.135,-.036,.016,.007,.017,.004,true);if(id)ball(p,0xf9e6b9,s*.129,-.077,.017,.007,.007,.006)
 }
}
module.exports={face,load}
