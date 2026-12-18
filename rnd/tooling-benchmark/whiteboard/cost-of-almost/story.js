import {travel} from "./travel.js"
// One world, in half-resolution board units. No shared state between frames.
export const moves=[[3.28,1.12,404,0],[6.84,1.16,0,594],[13.25,1.18,-305,594]]
export function draw({stroke:s,fill,words:w,local:L,tick,wipe,ease,camera,c},t){
 const ink='#202226', view=camera(t,moves)
 const line=(d,k=5)=>s(d,0,0,k)
 function logo(x,y,i,size,from=-1,duration=.48){
   L(x,y,size,0,()=>{
     const a=from<0?0:duration/2
     s('M57 -29A64 64 0 1 1 29 -57',from,a,7)
     const mark=[
       'M-35 -9H24Q24 30 -5 30Q-34 30 -35 -9ZM25 -6Q52 -9 33 10L22 12M-35 37H35M-12 -19C-3 -28 -22 -29 -11 -41M3 -20C13 -31 -6 -29 5 -38',
       'M-46 22L-12 -34L5 -3L18 -23L45 22ZM-24 -13L-13 -7L-6 -15M5 -3L-8 20M-33 32H33M17 -45a6 6 0 1 1 -.01 0',
       'M-45 13H43L29 31H-29ZM-4 3V-47L-38 3ZM6 -34L32 2H6ZM-37 40Q-29 34 -20 40T-1 40T18 40T37 40'
     ][i]
     s(mark,from+a,a,5.7)
   })
 }
 function price(x,y,size,amount,at,dur){
   L(x,y,size,0,()=>{
     s('M-8 -20C-24 -33 -49 -12 -23 -2C6 8 -12 31 -35 19M-22 -34V34',at,dur*.32,5)
     w(amount,-24,amount.length===1?30:106,at+dur*.32,dur*.68,amount.length===1?17:56)
   })
 }
 function lock(x,y,r,opened=0){
   L(x,y,r,0,()=>{
     L(18,0,1,0,()=>{
       c.scale(1-opened,1)
       if(opened<1)line('M0 0V-14Q0 -34 -18 -34Q-36 -34 -36 -14V0',6)
     })
     if(opened>0)L(18,0,opened,0,()=>line('M0 0V-14Q0 -34 18 -34Q36 -34 36 -14V-9',6))
     fill('M-28 0H28V42H-28Z',ink)
     fill('M0 8a7 7 0 1 0 .1 0M-3 17H3L5 32H-5Z','#fff')
   })
 }
 function wallet(x,y,r,paid){
   L(x,y,r,0,()=>{
     line('M-117 -47Q-122 -78 -87 -79L87 -80V-47M-91 -64H69',6)
     if(paid>0)L(-20,-48-75*paid,1,-.15,()=>{
       fill('M-73 0H73V90H-73Z','#fff')
       line('M-73 0H73V90H-73ZM-59 14H59V77H-59Z',5)
       price(-18,37,.49,'100',-1,0)
     })
     fill('M-117 -47H116V75H-117Z','#fff')
     line('M-117 -47H108Q119 -47 119 -37V65Q119 77 107 77H-105Q-117 77 -117 64ZM117 -5H62Q38 14 62 32H117M72 13h1',6)
     line('M-102 -31V60H99',2.6)
   })
 }
 L(-view.x,-view.y,1,0,()=>{
   w('3 LOGOS',135,287,-1,0,240)
   for(let i=0;i<3;i++){
     const y=322+i*183, a=.12+i*.48
     L(0,y,1,0,()=>{
       logo(116,0,i,.91)
       line('M197 18H372V45H197Z',4)
       const done=ease(t,a,.42)
       c.fillStyle=ink;c.fillRect(202,23,148.5*done,17)
       w('90%',-53,110,1.58+i*.48,.41,282)
       lock(413,-3-7*Math.sin(Math.PI*done),.92)
     })
   }
   L(404,0,1,0,()=>{
     w('PER LOGO',160,308,4.37,.43,267)
     price(200,322,1.92,'100',4.95,.52)
     w('ON DELIVERY',432,336,5.60,.55,262)
     s('M94 499Q252 487 430 499',6.26,.21,4)
     wallet(291,652,1.04,0)
     // The wallet stays in frame while the board drops to the balance.
     L(0,594,1,0,()=>{
       if(t<11.42){
         w('EARNED',242,283,7.31,.63)
         price(328,486,3.55,'0',8,.68)
         w('ALMOST',635,283,9,.58)
         s('M115 708Q259 689 423 704',9.73,.26,6)
         c.save();c.beginPath();c.rect(0,161,540,790);c.clip()
         wipe(10.54,.88);c.restore()
       }else{
         w('START ANOTHER?',218,391,11.42,.43,240)
         for(let i=0;i<3;i++)logo(102+i*92,402,i,.62,11.96+.125*i,.11)
         s('M353 351H429V450H353ZM371 400H410M390 380V421',12.37,.13,5)
         s('M337 349L437 458M435 345L338 457',12.53,.23,9)
         s('M103 340C23 341 20 469 101 466C183 464 186 337 103 340',12.89,.33,6)
         s('M102 466Q103 634 -65 719L-55 682M-65 719L-23 720',13.29,.40,5)
       }
     })
   })
   L(99,1188,1,0,()=>{
     logo(166,294,0,1.39)
     L(166,294,1.39,0,()=>s('M29 -57A64 64 0 0 1 57 -29',15.55,.65,7))
     for(let i=1;i<3;i++){
       const x=230+i*82
       logo(x,287,i,.52,13.88+.40*(i-1),.17)
       w('90%',341,65,14.09+.40*(i-1),.105,x)
     }
     if(t<16.3)w('90%',419,111,-1,0,166)
     else w('100%',419,147,16.30,.58,166)
     lock(330,436,.76,ease(t,17.05,.15))
     const sent=ease(t,17.20,.48)
     if(sent>0 && sent<1)L(190+79*sent+83*Math.sin(sent*Math.PI),484+35*sent,.78,.53+sent*1.5,()=>{
       fill('M-23 -21L36 0L-23 21L-11 0Z','#fff')
       line('M-23 -21L36 0L-23 21L-11 0ZM-11 0H36',4)
     })
     wallet(243,568,.84,ease(t,17.68,.22))
     if(t>=17.90){
       w('PAID',658,120,17.90,.31,119)
       price(248,678,.91,'100',18.28,.38)
       tick(391,678,18.73,.72,.25)
     }
     s('M416 715Q208 708 61 716',19.04,.15,5)
   })
 })
}
draw.travel=travel
