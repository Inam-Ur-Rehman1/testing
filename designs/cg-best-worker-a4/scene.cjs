// Account 4 • Two Coins. World coordinates in half-resolution portrait units.
const {joints,canvas,c,ink,gold,paper,wood,mint,sin,cos,PI,clamp,mix,ease,local,paint,box,dot,line,tri,label,grad,camera}=require('../a4-stage/stage.cjs')
let t
function bills(x,y,r=0){local(x,y,1,()=>{box(-19,-9,38,17,'#328565',2,2);box(-19,-9,38,12,mint,2,1);dot(0,-3,5,'#298367');box(-3,-9,6,17,'#ffdb84');for(let i of [-13,13])dot(i,-3,1.7,'#298367')},r)}
function key(x,y,s=1){local(x,y,s,()=>{dot(0,0,6,gold,1);dot(0,0,4,ink);box(-7,4,14,22,'#dbe9ee',4,2);box(-5,6,10,18,ink,3);box(-2,12,4,4,gold);line(paper,1,[-3,19],[3,19])},.26)}
function cup(x,y){local(x,y,1,()=>{for(let k of [-1,1]){dot(k*14,-34,8,gold,1);dot(k*14,-34,5,wood)}box(-3,-29,6,21,gold);box(-15,-44,30,26,gold,10,1);box(-17,-45,34,5,'#fff18c',2,1);label('★',0,-26,15,wood);box(-24,-15,48,16,ink,2);label('BEST',0,-8,7,gold);label('WORKER',0,-2,7,gold)})}
function face(x,y,k,age=0){
 local(x,y,1,()=>{
 const sad=k===0&&(t>4.7&&t<5.35||t>=10),g=age?`rgb(${23+209*age},${37+193*age},${56+160*age})`:ink
 dot(0,0,34,paper,3,36)
 if(k!==2){for(let i=-2;i<=2;i++)dot(i*11,-25+Math.abs(i)*3,12,g);dot(-27,-7,6,g,0,14)}
 else{dot(-28,-10,6,'#8493a1',0,13);dot(28,-10,6,'#8493a1',0,13)}
 if(age){c.save();c.globalAlpha=age;for(let i=-2;i<=2;i++)dot(i*10,32-Math.abs(i)*4,10,g);for(let i of [-1,1])for(let j=0;j<3;j++)line('#b48c75',1,[i*17,7+j*3],[i*25,5+j*4]);c.restore()}
 for(let i of [-1,1]){
 let a=sin(4*t+k)>.986?1:sad?4:6
 dot(i*12,3,3.7,ink,0,a);line(ink,2.8,[i*6,sad?-10:k===0?-5:-8],[i*19,sad?-5:-10])
 if(k===0&&t>18.35){let u=ease(18.36+(i+1)*.17,19.7);dot(i*12,6,5*u,'#59cbed',0,2*u);line('#51bde3',3,[i*12,7],[i*(12+3*u),7+24*u]);dot(i*(12+3*u),7+24*u,3*u,'#96ecff',0,5*u)}
 }
 line(ink,2.5,[-9,sad?23:15],[0,sad?18:k?21:15],[9,sad?23:15])
 },k===0?(t>15?.12*ease(15,18):.06*sin(t*6)):0)
}
function body(x,y,k,walk=0){
 const color=['#2189a0','#b34838','#304967'][k]
 let p=joints({x,y:y+83,scale:.49,legF:[walk*26,9],legB:[-walk*26,9]})
 for(let l of [p.lF,p.lB]){line(ink,11,p.hip,l.k,l.ft);dot(...l.ft,10,ink,0,5)}
 box(x-25,y+24,50,64,color,15,3);tri(paper,[x-14,y+28],[x+14,y+28],[x,y+61])
 if(k)box(x-3,y+34,6,22,k===1?ink:gold,2)
 if(k===1&&t>=13)key(x+19,y+61)
 face(x,y,k,k?0:ease(9.5,11.2))
 return (side,X,Y)=>{let a=[x+side*20,y+39],b=[mix(a[0],X,.43)+side*9,Math.max(y+54,Y-4)]
 if(k===0&&t>15.7)b=[X-5,590];line(ink,14,a,b,[X,Y]);line(k===1?paper:color,9,a,b,[X,Y]);dot(X,Y,7,paper,2)}
}
function city(){
 let v=ease(9.2,9.65)-ease(10.85,11.25)
 box(-500,-500,1600,2000,grad(0,950,'#44637a','#172739','#091628'))
 box(-30,-40,338,780,grad(50,530,'#4aabc9','#ffd38c','#ff9973'),8,7)
 c.save();c.globalAlpha=v;box(-30,-40,338,780,grad(100,500,'#111f4a','#82a4be'));c.restore()
 dot(99,190+v*330,47,'#ffe8aa')
 for(let i=0;i<13;i++){let y=270+sin(i*9)*95;box(i*26-30,y,28,710-y,'#406784');for(let j=0;j<11;j++)box(i*26-24,y+j*18,9,8,j%3?gold:'#7ca5be')}
 if(v){c.save();c.globalAlpha=v;for(let i=0;i<240;i++){let x=i*71%305,y=(i*97+t*(t<10.3?590:93))%710;if(t<10.3)line('#bddde8',1,[x,y],[x-5,y+25]);else dot(x,y,2,paper)}c.restore()}
 for(let x of [54,200,300])box(x,-40,8,780,ink)
 for(let y of [160,413,690])box(-20,y,326,8,ink)
 box(-50,700,700,400,grad(700,300,"#263c50",ink));for(let i=0;i<9;i++)box(319+27*i,0,3,720,'#536777')
}
function desk(x,y,w){
 box(x+5,y,w-10,123,grad(y,120,'#562e32','#ac593a','#5e3232'),3,3)
 box(x,y,w,13,'#df8950',4,3);box(x+3,y+2,w-6,2,'#ffcd87')
 for(let j=0;j<3;j++)box(x+15,y+23+j*32,w-30,2,'#552e2b')
}
function photo(x,y){
 let turn=ease(16.05,16.65),wipe=ease(16.85,17.85)
 local(x,y,1,()=>{
 c.scale(Math.max(.025,Math.abs(1-2*turn)),1)
 box(-36,-29,72,58,wood,3,2);box(-31,-24,62,48,'#643328')
 if(turn<.5){tri(ink,[0,-4],[11,24],[-8,24]);return}
 box(-31,-24,62,48,'#ffe48c')
 for(let i=0;i<4;i++){
 let u=i?i*18-36:0,v=i?9:-11
 dot(u,v+9,8,['#e26742','#347895','#cf4c34','#408473'][i])
 dot(u,v-2,i?7:10,wood);dot(u,v,6,paper)
 for(let k of [-2,2])dot(u+k,v-1,.75,ink)
 line(ink,.8,[u-2,v+2],[u,v+3],[u+2,v+2])
 }
 if(wipe<1){box(-31+62*wipe,-24,62*(1-wipe),48,'#b5a48f');for(let j=0;j<70;j++){let u=j*37%60;if(u>62*wipe)dot(u-30,j*13%46-23,.8,'#efe1ca')}}
 })
}
function scene(f){
 t=f/60;c.resetTransform();c.scale(2,2);c.lineCap='round';c.lineJoin='round'
 let cam=t<1.8?[270,398,1]:t<3.2?[340,308,1.55]:t<4.05?[245,535,1.48]:t<4.9?[233,584,5]:t<6.3?[198,554,2.15]:t<9?[270,398,1]:t<11.5?[173,530,1.84]:t<12.55?[366,232,2]:t<13?[345,245,4]:t<14?[294,454,1.3]:t<14.95?[235,560,1.9]:t<15.75?[257,580,5]:t<16.5?[205,556,2]:t<18.35?[170,554,4.5]:[145,500,5.4]
 camera(t,cam)
 city()
 let up=ease(11.45,11.55)-ease(13,13.45),visit=ease(3.2,3.92)-ease(4.3,5.03)+ease(13.45,14.16)-ease(15.1,15.85)
 let mx=366-54*up-58*visit,my=344-142*up+161*visit
 for(let j=0;j<3;j++){let x=[45,309,252][j],y=[668,501,349][j];box(x,y,550,245,grad(y,240,"#364b5d","#152338"),4,2);box(x,y,550,7,"#708699")}
 let boss=body(396,194,2)
 desk(262,270,218)
 line(ink,35,[236,549],[306,263]);line('#536775',28,[236,549],[306,263])
 let speed=Math.min(6,t)*3+Math.max(0,Math.min(t,14)-6)*7
 for(let j=0;j<14;j++){
 let u=((j+speed)%14)/14
 if(t<6&&j%2)continue
 bills(236+70*u,549-286*u,-.05)
 }
 for(let j=0;j<Math.min(10,Math.floor(t*6));j++)bills(307+j%2*36,260-15*Math.floor(j/2))
 if(t>=6.3)for(let j=0;j<3;j++){
 let x=412+j*25,y=267-j*2
 box(x-20,y-34,42,35,'#8b4629',10,2);box(x-20,y-30,42,6,'#d98946')
 if(t>6.3+j*.25)bills(x,y-34)
 }
 const handover=t>=11.5&&t<13
 box(mx-34,my+157,68,7,"#738599",3);let mgr
 if(visit>0||up>0)desk(327,421,153)
 mgr=body(mx,my,1,Math.sin(23*t)*4*visit*(1-visit))
 if(!visit&&!up)desk(327,421,153)
 let toss=t>=6.3?7.15:1.8,u=ease(toss+.25,toss+.87),put=ease(toss+.87,toss+1.26)
 let bx=340-18*u+59*put,by=217+165*u-90*sin(PI*u)+53*put
 if(handover){
 let clap=18*(1+cos(28*t))*(1-ease(11.95,12.2)),q=ease(12.05,12.48)
 boss(-1,395-clap-50*q,244);boss(1,401+clap,244)
 mgr(1,333+12*q,245);mgr(-1,301,260);key(345+40*(1-q),245,1.4)
 }else{
 let pack=ease(6.3,6.65)-ease(6.7,7.08)
 boss(-1,340+72*pack,217-22*sin(PI*pack));boss(1,432,221)
 if(pack>0)bills(340+72*pack,214-22*sin(PI*pack))
 if(t>=toss&&t<toss+1.27)bills(bx,by,u*PI)
 if(t<3.2||t>=5.05&&t<11.5||t>=15.85){
 mgr(-1,322+59*put,382+53*put);mgr(1,402,405)
 }
 }
 if(!visit||mx<320){box(350,429,99,29,ink,3);box(350,437,99,24,wood,3,2);box(390,442,20,5,gold)}
 if(t>=3.2&&t<5.05||t>=13&&t<15.85){
 let clap=t>14.45&&t<15.1?1:0,back=t>=4.3&&t<5.05||t>=15.1
 let reach=t<6?ease(3.7,4):ease(13.85,14.35)
 let hx=mx-30-(t>13?2:57)*reach,hy=my+38+43*reach
 mgr(-1,back?mx+26:clap?mx-12-11*cos(t*32):hx,back?my+66:clap?my+47:hy)
 mgr(1,back?mx+32:clap?mx+1+11*cos(t*32):mx+27,my+(clap?47:64))
 if(t>=13&&t<14.35)cup(hx,hy+12)
 }
 let lean=9*ease(5.4,6.2),worker=body(139+lean,509+lean*.62,0)
 desk(63,598,292)
 box(206,521,35,62,ink,5);box(209,525,5,52,'#91f4f1',2);box(218,581,8,16,ink)
 box(132,590,68,8,ink,3)
 for(let j of [0,1]){
 let a=clamp((t-4-j*.1)/.18)
 if(t>=4+j*.1)dot(221+j*16*a,585+9*a*a,7,gold,1,3)
 }
 if(t>=14.35)cup(276,598)
 let pick=ease(15.78,16.35),px=96+74*pick,py=568-14*pick+28*ease(18.25,18.8)
 if(t<15.75){for(let j of [-1,1])worker(j,166+14*j,585-(4+4*j*sin(speed*PI))*(1-ease(14,14.35)))
 photo(px,py)
 }else{
 photo(px,py)
 worker(-1,px-31,py+17)
 let wipe=ease(16.85,17.85)
 let right=[px+31-62*ease(16.55,16.85)+62*wipe,py+24-24*ease(16.55,16.85)+24*wipe]
 worker(1,...right)
 photo(px,py)
 dot(px-31,py+17,7,paper,2)
 dot(...right,7,paper,2)
 }
}
if(require.main===module){
 const fs=require('fs')
 if(process.argv.length>2)for(let arg of process.argv.slice(2)){scene(+arg);fs.writeFileSync(arg+'.png',canvas.toBuffer('image/png'))}
 else for(let f=0;f<1200;f++){scene(f);fs.writeSync(1,canvas.data())}
}
