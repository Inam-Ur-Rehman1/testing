const {T,world}=require('./raster.cjs'),{createCanvas}=require('@napi-rs/canvas');
const V=(...a)=>new T.Vector3(...a),up=V(0,1,0),cube=new T.BoxGeometry(),orb=new T.SphereGeometry(1,20,14),small=new T.SphereGeometry(1,10,7),plane=new T.PlaneGeometry(1,1),tube=new T.CylinderGeometry(1,1,1,14),cache=new Map();
function group(p,x=0,y=0,z=0){let g=new T.Group();p.add(g);g.position.set(x,y,z);return g}
function mesh(p,g,c,x,y,z,w=1,h=1,d=1){let o=new T.Mesh(g,material);o.col=c;o.position.set(x,y,z);o.scale.set(w,h,d);p.add(o);return o}
const material=new T.MeshBasicMaterial();
function box(p,c,x,y,z,w,h,d){return mesh(p,cube,c,x,y,z,w,h,d)}
function ball(p,c,x,y,z,w,h,d,low=false){return mesh(p,low?small:orb,c,x,y,z,w,h,d)}
function rod(p,c,a,b,r){let u=V(...a),v=V(...b),m=u.clone().lerp(v,.5),o=mesh(p,tube,c,m.x,m.y,m.z,r,u.distanceTo(v),r);o.quaternion.setFromUnitVectors(up,v.sub(u).normalize());return o}
function arc(p,c,points,r){for(let i=1;i<points.length;i++){rod(p,c,points[i-1],points[i],r);if(i+1<points.length)ball(p,c,...points[i],r,r,r,true)}}
function loft(p,c,rows){
 let key=JSON.stringify(rows),g=cache.get(key);
 if(!g){let xs=[],ids=[],N=28;
 for(let [i,[y,w,d,z=0]] of rows.entries())for(let j=0;j<N;j++){
 let f=j*2*Math.PI/N;xs.push(w*Math.sin(f),y,z+d*Math.cos(f));let a=i*N+j,b=i*N+(j+1)%N;
 if(i>0)ids.push(a-N,b-N,a,b-N,b,a)}
 g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(xs,3));g.setIndex(ids);g.computeVertexNormals();cache.set(key,g)}
 return mesh(p,g,c,0,0,0)
}
function panel(p,x,y,z,w,h,label,bg='#fff7e3',fg='#13293e',mode=''){
 let key=[label,bg,fg,mode,Math.round(h/w*100)].join(';'),tex=cache.get(key);
 if(!tex){let W=440,H=Math.round(W*h/w),canvas=createCanvas(W,H),q=canvas.getContext('2d');
 q.fillStyle=bg;q.fillRect(0,0,W,H);q.textAlign='center';q.textBaseline='middle';
 let size=H*.72;
 if(mode==='paper'){
 q.fillStyle='#ccd4d0';for(let i=0;i<10;i++)q.fillRect(32,106+i*48,W-64,3);
 q.fillStyle='#223952';q.font='bold 24px Arial';q.fillText('MATHEMATICS',W/2,54);
 q.fillRect(30,83,W-60,5);size=H*.46;
 q.strokeStyle=fg;q.lineWidth=7;q.beginPath();q.ellipse(W/2,H*.53,189,139,-.09,0,6.284);q.stroke()
 }
 if(mode==='book'){q.fillStyle='#777566';for(let i=0;i<11;i++)q.fillRect(35,53+i*H/13,345-i%3*20,6)}
 q.fillStyle=fg;q.font='900 '+Math.round(size)+'px Arial';q.fillText(label,W/2,H*.525,W*.80);
 if(mode.startsWith('strike')){let f=Number(mode.slice(6))/20;q.strokeStyle='#e43736';q.lineWidth=15;q.beginPath();q.moveTo(30,H*.81);q.lineTo(30+370*f,H*(.81-.63*f));q.stroke()}
 tex=q.getImageData(0,0,W,H);cache.set(key,tex)}
 let o=mesh(p,plane,0xffffff,x,y,z,w,h,1);o.tex=tex;return o
}
module.exports={T,world,V,group,box,ball,rod,arc,loft,panel}
