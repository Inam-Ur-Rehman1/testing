const {scene}=require('./classroom.cjs'),{render,W,H}=require('./raster.cjs'),{lines}=require('./performance.json'),fs=require('fs'),{createCanvas}=require('@napi-rs/canvas');
const dir=process.env.FRAMES||'work/film';fs.mkdirSync(dir,{recursive:true});
let cache=new Map();
function caption(label,w,h,fg,size,bg){
 let key=label+fg+size+bg;if(cache.has(key))return cache.get(key);
 let c=createCanvas(w,h),q=c.getContext('2d');
 q.textBaseline='middle';q.textAlign='center';q.font='bold '+size+'px Arial';q.lineJoin='round';
 if(bg){q.fillStyle=bg;let b=Math.min(w,q.measureText(label).width+size*.9);q.beginPath();q.roundRect((w-b)/2,1,b,h-2,h*.24);q.fill()}
 else {q.strokeStyle='#131522';q.lineWidth=size*.146;q.strokeText(label,w*.5,h*.5,w*.94)}
 q.fillStyle=fg;q.fillText(label,w*.5,h*.5,w*.94);
 let im=q.getImageData(0,0,w,h);cache.set(key,im);return im
}
function titles(t,p){
 let F=W/1080;
 function paint(label,y,size,fg,bg){
 let w=Math.round(816*F),h=Math.ceil(size*1.48*F),x=Math.round((W-w)*.49),im=caption(label,w,h,fg,Math.round(size*F),bg),start=Math.floor(y*F),rgba=im.data;
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
 let a=4*(j*w+i),alpha=rgba[a+3]/255;if(!alpha)continue;
 let b=((start+j)*W+x+i)*3;
 for(let k=0;k<3;k++)p[b+k]=p[b+k]*(1-alpha)+rgba[a+k]*alpha
 }}
 let live=lines.find(v=>t>=v.start-.04&&t<v.end+.07);
 let tagline=t<2.08?'LOSER BUYS LUNCH':t<4.62?'EGO':t<9.24?'TALENT':t<11.46?'THE BET IS ON':t<14.51?'THE TARGET':t<16?'YOUR TURN':t<17.36?'LOCK IT IN':t<20?'CHECK IT':t<22.38?'NEXT ONE':t<27.45?'60 IN 60   /   TIME LAPSE':t<29.19?'PRACTICE SCORE':t<32.49?'ONE MORE CHAPTER':t<35.02?'THE TARGET':t<36.82?'RETEST':t<38.29?'TALENT':t<39.44?'EGO':'WHAT DRIVES YOU?';
 if(t>=7.74&&t<9.24)tagline='5 LUNCHES';if(t>=14.51&&t<16.3)tagline='YOUR TURN';if(t>=16.3&&t<17.36)tagline='RIGHT OR WRONG?';let gold=tagline==='TALENT'||tagline==='5 LUNCHES';
 paint(tagline,240,tagline.length>17?50:62,gold?'#ffdd67':'#fff6da','#111d30');
 if(t>=14.6&&t<17.36){
 let len=Math.round(576*F*(1-(t-14.6)/2.76));
 for(let y=Math.round(350*F);y<Math.round(359*F);y++)for(let x=0;x<len;x++){let a=(y*W+Math.round(252*F)+x)*3;p[a]=255;p[a+1]=190;p[a+2]=63}
 }
 if(live)paint(live.line,t>=35.02&&t<38.29?1580:1483,55,'#ffdf55','#101a28d9');
}
(async()=>{await require('./heads.cjs').load();await require('./wardrobe.cjs').load();let list=process.argv.slice(3),start=Date.now(),j=0,preview=list[0]!=='all';
 if(!preview){let a=+list[1],step=+list[2];list=[];for(let i=a;i<2430;i+=step)list.push(i)}
 for(let i of list){let f=preview?Math.round(+i*60):i;const path=dir+'/'+(preview?'t'+i:('0000'+f).slice(-4))+'.jpg'; if(!preview&&fs.existsSync(path))continue;scene(f);
 await render(p=>titles(f/60,p)).jpeg({quality:94,chromaSubsampling:'4:4:4'}).toFile(path+'.part');fs.renameSync(path+'.part',path);
 if(++j%50===0)console.log(j,Date.now()-start)}
 console.log(j,(Date.now()-start)/1000)
})()
