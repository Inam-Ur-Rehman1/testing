// Composition time is absolute so parallel Remotion workers paint identical poses.
export const moves=[[3.48,1.1,420,0],[6.85,1.15,0,595],[13.12,1.25,-275,610]]
export function draw({stroke:s,fill,c,words:w,local:L,wipe,ease,camera},time){
 const t=Math.min(time,19.2), view=camera(t,moves)
 const ink='#202226',paper='#fff', grey='#e3e4e3'
 const line=(d,width=5)=>s(d,0,0,width)
 function shape(d,color=paper,width=5){fill(d,color);line(d,width)}
 function drop(x,y,k){
   L(x,y,k,0,()=>shape('M0 -16Q17 8 0 9Q-16 9 0 -16Z',grey,3))
 }
 function rain(x,y,width,h,n){
   for(let i=0;i<n;i++){
     const v=(t*1.52+i*.317)%1
     L(x+width*((i*.618)%1)-12*v,y+h*v,1,0,()=>{
       line('M0 0l-4 13',2.8)
     })
   }
 }
 // The asymmetric ear and eye patch identify one puppy throughout.
 function dog(rest,hit){
   const breath=Math.sin(t*4)*rest
   shape('M-69 -7Q-99 -68 0 -68Q100 -68 70 -7Z')
   for(const side of [-1,1])L(side*48,-13,1,0,()=>{
     shape('M-26 7Q-29 -20 0 -19Q25 -19 26 5Q18 16 -26 7Z')
     line('M-9 7v-8M7 7v-8',3)
   })
   L(2*Math.sin(t*55)*(1-rest),-92+45*rest+breath+hit*9,1,.035*Math.sin(t*5)*(1-rest)-.11*rest,()=>{
     shape('M-73 -29Q-53 -75 0 -67Q64 -74 76 -9Q91 53 0 55Q-90 56 -73 -29Z')
     shape('M-52 -53Q-84 -69 -104 -8Q-115 30 -86 28Q-66 24 -52 -53Z',ink)
     shape('M52 -51Q87 -65 102 -6Q112 28 83 25Q66 19 52 -51Z',grey)
     fill('M-57 -17Q-45 -56 -20 -36Q-5 -25 -19 4Q-49 25 -57 -17Z',grey)
     for(const side of [-1,1])L(side*34,-12,1,0,()=>{
       const open=(1-rest)*(1-hit)
       if(open>.08)L(0,0,1,0,()=>{
         c.scale(1,open);fill('M0 -11a9 11 0 1 0 .01 0',ink);fill('M-2 -8a3 3 0 1 0 .01 0',paper)
       })
       else line('M-12 -2Q0 9 12 -2',4)
       if(rest<.55){c.scale(side,1);line('M-9 -34Q-5 -28 11 -27',4)}
     })
     fill('M-15 10Q-15 2 0 3Q25 2 11 16Q0 32 -15 10Z',ink)
     line('M0 20V25M-15 '+(33-11*rest)+'Q-6 '+(23+12*rest)+' 0 25Q8 '+(23+12*rest)+' 15 '+(33-11*rest),3.5)
   })
 }
 function kennel(x,y,size,puppy=false,repair=false){
   L(x,y,size,0,()=>{
     const closed=repair && t>=15.24
     const rest=repair?ease(t,16.38,1.18):0
     const phase=((t-.48)%1+1)%1
     const hit=closed?0:Math.max(0,1-Math.abs(phase-.63)/.13)
     rain(-170,-445,365,97,20)
     line('M-207 0Q-11 3 205 0',5)
     line('M-158 -220V0M158 -220V0M-121 0V-115C-121 -259 121 -259 121 -115V0')
     for(const side of [-1,1])L(0,0,1,0,()=>{
       c.scale(side,1)
       shape('M30 -335L196 -226L182 -204L30 -303Z',grey)
       line('M47 -306L160 -231M140 -205V-53M132 -43V-25',2.5)
       if(puppy&&!closed){
         line('M'+(111+hit*4)+' -135l8 -11m-9 23l9 -2',3)
       }
     })
     if(repair){
       const plank='M-30 -335L0 -355L30 -335V-303L0 -323L-30 -303Z'
       if(closed)fill(plank,ink)
       s(plank,14.55,.69,6)

     }
     if(!closed){
       if(phase<.62)drop(0,-337+phase*phase*446,1.08)
       else if(phase<.83)for(const side of [-1,1])L(0,-158,1,0,()=>{
         c.scale(side,1);L((phase-.62)*170,-(phase-.62)*147,1,0,()=>line('M0 0l9 -8',3))
       })
     }else{
       for(const side of [-1,1])L(0,0,1,0,()=>{
         c.scale(side,1);drop(202,-210+190*((t*1.8)%1),.76)
       })
     }
     if(puppy)dog(rest,hit)
   })
 }
 L(-view.x,-view.y,1,0,()=>{
   kennel(139,353,.44);kennel(361,353,.44)
   kennel(250,738,.78,true)
   for(const [i,x,y] of [[0,139,212],[1,361,212],[2,250,481]]){
     L(x,y,i===2?1.18:.84,0,()=>s('M-4 -31C-49 -36 -44 37 3 31C48 28 47 -35 -4 -31',1.68+.46*i,.35,4))
   }
   w('ALMOST',784,240,.17,.86,250)
   L(420,0,1,0,()=>{
     w('DRY?',139,187,4.59,.55,300)
     kennel(305,717,.94,true)
     s('M218 748Q277 760 383 745M256 776Q315 782 358 773',5.29,.49,4)
   })
   L(420,595,1,0,()=>{
     if(t<11.42){
       w('3 STARTED',234,350,6.86,.85)
       w('0',350,126,8,.49)
       w('FINISHED',612,364,8.52,.69)
       s('M88 698Q291 684 451 697',9.46,.41,6)
       if(t>10.54){
         c.save();c.beginPath();c.rect(0,194,540,750);c.clip();wipe(10.54,.88);c.restore()
       }
     }else{
       w('PICK ONE',243,345,11.42,.56)
       for(let i=0;i<3;i++)L(116+i*154,496,.48,0,()=>{
         s('M-112 -35V100H112V-35M-141 -42L-24 -129V-98L-128 -24ZM24 -129L141 -42L128 -24L24 -98ZM-46 100V44a46 46 0 1 1 92 0V100',11.98+.22*i,.22,10)
       })
       s('M112 391C-9 392 4 599 118 591C241 587 230 387 112 391',12.64,.47,6)
       s('M116 598Q116 820 -25 898L-26 859M-25 898L14 895',13.12,.72,5)
     }
   })
   if(t>=13.12)L(145,1205,1,0,()=>{
     kennel(250,688,.96,true,true)
     if(t>=15.24 && t<15.63)L(250,351,1,0,()=>{
       line('M-28 -18l-13 -17M0 -29v-22M28 -18l13 -17',4)
     })
     w('Z',543,10,17.49,.19,261)
     w('Z',516,12,17.68,.21,277)
     w('Z',488,14,17.89,.23,283)
     w('FINISH ONE',750,375,18.15,1.03,250)
   })
 })
}
