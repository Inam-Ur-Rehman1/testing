const {createCanvas}=require('@napi-rs/canvas')
const {joints}=require('./joints.cjs')
const canvas=createCanvas(1080,1920), c=canvas.getContext('2d')
const ink='#172538',gold='#ffc34a',paper='#fff4dc',wood='#95492e',mint='#80e2b0'
const {sin,cos,PI}=Math, clamp=x=>Math.max(0,Math.min(1,x)),mix=(a,b,u)=>a+(b-a)*u
let t
function ease(a,b){let u=clamp((t-a)/(b-a));return u*u*(3-2*u)}
function local(x,y,s,fn,r=0){c.save();c.translate(x,y);c.rotate(r);c.scale(s,s);fn();c.restore()}
function paint(col,w){c.fillStyle=col;c.fill();if(w){c.strokeStyle=ink;c.lineWidth=w;c.stroke()}}
function box(x,y,w,h,col,r=0,b=0){c.beginPath();c.roundRect(x,y,w,h,r);paint(col,b)}
function dot(x,y,r,col,b=0,h=r){c.beginPath();c.ellipse(x,y,r,h,0,0,2*PI);paint(col,b)}
function line(col,w,...p){c.beginPath();c.moveTo(...p.shift());for(let q of p)c.lineTo(...q);c.strokeStyle=col;c.lineWidth=w;c.stroke()}
function tri(col,...p){c.beginPath();for(let q of p)c.lineTo(...q);c.closePath();paint(col,0)}
function label(s,x,y,size,col){c.fillStyle=col;c.font='bold '+size+'px DejaVu Sans';c.textAlign='center';c.fillText(s,x,y)}
function grad(y,h,...a){let g=c.createLinearGradient(0,y,0,y+h);a.forEach((v,i)=>g.addColorStop(i/(a.length-1),v));return g}
function camera(time,cam){t=time; let [cx,cy,z]=cam;c.translate(260,413);z*=1+.017*sin(t*3);c.scale(z,z);c.translate(-cx,-cy)
}
module.exports={joints,canvas,c,ink,gold,paper,wood,mint,sin,cos,PI,clamp,mix,ease,local,paint,box,dot,line,tri,label,grad,camera}
