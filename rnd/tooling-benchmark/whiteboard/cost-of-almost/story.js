// Board coordinates in half pixels. All poses depend only on composition time.
export const moves=[[3.40,1.10,402,0],[6.85,1.15,0,570],[15.65,1.20,-207,661]]
export function draw({stroke:s,fill,c,words:w,local:L,tick,wipe,ease,camera},t){
  const view=camera(t,moves)
  function water(y,start){
    L(0,y,1,0,()=>s('M111 0q18 -11 37 0t37 0t37 0M246 17q18 -12 37 0t37 0t37 0M342 -5q18 -10 37 0t37 0',start,.16,3))
  }
  function bridge(y,start){
    L(0,y,1,0,()=>{
      s('M61 3H342V18H61ZM384 3H479V18H384Z',start,.24,5)
      s('M77 18V99H103V18M312 18V98H333V18M430 18V102H455V18M103 78Q194 -35 312 78M107 39L132 18M271 18L310 47',start+.24,.25,4)
      water(107,start+.49)
    })
  }
  function truck(x,y,start,scale=1){
    L(x,y,scale,0,()=>{
      s('M-79 -27L-78 -105L25 -105V-27ZM25 -85H58L82 -54V-27H25M37 -75H53L67 -55H37Z',start,.29,5)
      s('M-77 -27V-18H-64M-30 -18H30M67 -18H86V-27M-27 -40C-94 -82 -47 -104 -27 -81C-8 -104 39 -82 -27 -40Z',start+.29,.14,4)
      for(const [j,k] of [-47,49].entries())L(k,-17,1,0,()=>{
        s('M0 -16a16 16 0 1 1 -.01 0M0 -5a5 5 0 1 1 -.01 0',start+.43+j*.085,.085,5)
      })
    })
  }
  L(-view.x,-view.y,1,0,()=>{
    w('3 BRIDGES',133,322,-1,0,228)
    // Show the consequence immediately. Each axle stops before its gap.
    for(let i=0;i<3;i++){
      const y=293+178*i
      L(0,y,1,0,()=>{c.scale(1,.65);bridge(0,-1)})
      const arrival=[.39,1.22,1.96][i]
      const stop=ease(t,arrival-.39,.39)
      const x=166+118*stop
      truck(x,y+2,-1,.6)
      if(stop<1)s('M'+(x-62)+' '+(y-39)+'h-33m34 15h-18',-1,0,3)
      else s('M351 '+(y-27)+'l23 -25m-23 0l23 25',arrival,.24,6)
    }
    w('90% EACH',773,300,2.23,.78,226)
    if(t>=4.48)L(402,0,1,0,()=>{
      w('CAN IT CROSS?',151,416,4.48,.48,277)
      bridge(484,4.96)
      truck(166+84*ease(t,6.21,.52),487,5.61)
      s('M360 376V420M339 426L315 397M381 426L410 397',6.73,.12,5)
      water(651,6.85)
    })
    L(402,570,1,0,()=>{
      if(t>=8 && t<11.42){
        s('M270 233C64 232 66 597 270 599C469 599 466 233 270 233M174 544L361 292',8,.62,12)
        w('DELIVERIES',672,364,8.65,.6)
        w('ALMOST',145,238,9.73,.58)
        s('M91 747Q245 738 451 746',9.5,.22,4)
        // Preserve the prior panel at the top throughout the act turn.
        c.save(); c.beginPath(); c.rect(0,112,540,800); c.clip()
        wipe(10.54,.88)
        c.restore()
      }
      if(t>=11.42){
        w('PICK ONE',166,330,11.42,.57)
        bridge(505,11.99)
        truck(136+265*ease(t,14.03,1.52),508,12.64,.88)
        s('M342 508H384V523H342ZM350 521L360 509M365 521L375 509',13.36,.56,5)
        w('100%',708,186,14.22,.59,159)
        tick(290,730,14.86,1,.25)
        for(let i=0;i<6;i++)if(t>=15.18+i*.09) L(296+12*Math.sin(i),846+i*72,1,.16*Math.sin(i),()=>{
          s('M-11 -17L1 -4L13 -17M-11 -4L1 9L13 -4',0,0,4)
        })
      }
    })
    if(t>=16.85)L(195,1231,1,0,()=>{
      w('DELIVERED',172,336,16.85,.36,244)
      // The same heart rides on the truck and reaches the recipient.
      s('M241 260C145 255 146 398 241 395C339 398 333 253 241 260ZM213 321v5M265 321v5M212 350Q240 386 268 350',17.21,.32,6)
      s('M241 396V415M241 565L210 658H181M241 565L272 658H301M154 666Q242 663 332 667',17.53,.12,6)
      s('M182 418H299V567H182ZM182 418L208 396H276L299 418M235 397L230 418V436L242 428L252 436V418L247 397',17.65,.15,5)
      s('M241 541C144 477 215 445 241 477C267 445 338 477 241 541Z',17.8,.10,5)
      s('M182 426Q121 447 185 506L201 501M299 426Q359 447 296 506L280 501',17.9,.1,6)
      if(t>=18)fill('M350 509a51 51 0 1 1 -.01 0','#fff')
      s('M350 509a51 51 0 1 1 -.01 0',18,.21,5)
      tick(350,560,18.21,1.08,.22)
      w('FINISH ONE',722,377,18.43,.75)
    })
  })
}
