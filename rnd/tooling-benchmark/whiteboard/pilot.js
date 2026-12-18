// Single-line hand lettering on a 6 by 10 grid.
const letters={
 A:'M0 10L3 0L6 10M1 7L5 6.7',B:'M0 10V0C7 -1 7 4 0 5C8 4 8 11 0 10',
 C:'M6 1C-2 -4 -2 14 6 9',D:'M0 10V0C8 0 8 10 0 10',E:'M6 0L0 .2V10L6 9.8M0 5H4',
 G:'M6 1C-2 -4 -2 14 6 9V5H3',H:'M0 0L.2 10M6 0V10M0 5L6 4.8',
 I:'M1 0H5M3 0V10M1 10H5',K:'M0 0V10M6 0L0 6L6 10',L:'M0 0V10L6 9.7',
 M:'M0 10V0L3 6L6 0V10',N:'M0 10V0L6 10V0',O:'M3 0C-1 0 -1 10 3 10C7 10 7 0 3 0',
 P:'M0 10V0C8 -1 8 6 0 6',R:'M0 10V0C8 -1 8 6 0 6L6 10',
 S:'M6 1C2 -2 -3 2 3 5S5 12 0 9',T:'M0 .3L6 0M3 0V10',U:'M0 0V7C0 11 6 11 6 7V0',
 W:'M0 0L1 10L3 5L5 10L6 0',Y:'M0 0L3 5L6 0M3 5V10',
 '2':'M0 2C1 -3 10 0 0 10H6','?':'M0 2C1 -2 8 0 5 4L3 6V7M3 10V10.1',
 '.':'M2 10V10.2'
};
function words(str,y,width,start,dur,x=270){
  const s=width/(8*str.length-2);
  [...str].forEach((a,i)=>{
    if(a===' ')return;
    local(x-width/2+i*8*s,y+Math.sin(i*9)*1.6,s,.045*Math.cos(i*7),
      ()=>stroke(letters[a],start+dur*i/str.length,dur/str.length,1.04))
  })
}
function tick(x,y,start,s=1,duration=.19){
  local(x,y,s,0,()=>stroke('M-24 0Q-13 9 -7 21Q9 -6 28 -26',start,duration,8))
}
function calendar(start,count=7){
  stroke('M95 322Q257 316 441 322L445 655Q230 664 94 657Z',start,.32,6);
  stroke('M95 395L442 391M97 482H442M96 571L443 569M182 395L181 658M270 394L272 658M355 394L358 656',start+.32,.3,3);
  stroke('M102 668L452 664L451 332M160 354V306Q173 282 178 305V353M359 350V306Q375 282 379 303V351',start+.62,.21,5);
  for(let i=0;i<count;i++)tick(138+87*(i%4),438+87*Math.floor(i/4),start+.83+i*.1,.85,.10)
}
function shoe(start){
  stroke('M-132 2Q-147 -23 -130 -82Q-92 -44 -48 -99L38 -43Q53 -35 100 -30Q138 -25 138 3Q58 21 -132 11ZM-134 -8Q25 3 135 -12',start,.48,6);
  stroke('M-130 -60Q-80 -31 -46 -72L15 -34M-53 -80L-33 -102M-33 -68L-13 -90M-12 -55L8 -76M9 -44L29 -64M75 -30Q101 -26 101 -10M-135 -43L-104 -35L-92 -13',start+.48,.42,4);
  stroke('M-32 -90C-103 -139 -26 -155 -32 -90C-13 -157 45 -120 -32 -90Q-69 -60 -54 -28M-32 -90Q-5 -75 -19 -30',start+.9,.42,4)
}
function sun(x,y,start){
 local(x,y,1,0,()=>{
 stroke('M-44 0C-48 -61 47 -58 44 0Q41 44 0 44Q-45 43 -44 0',start,.25);
 for(let i=0;i<12;i++)local(0,0,1,i*Math.PI/6,()=>stroke('M0 -57L1 -76',start+.25+i*.032,.032,4))
 })
}
function missed(){
  words('ONE MISSED',146,282,-1,0,242);words('RUN',213,119,-1,0,242);
  calendar(-1.6);
  stroke('M378 504L422 547M422 501L378 548',.06,.42,9);
  stroke('M391 573Q349 637 288 615L308 605M288 615L304 634',.69,.43,4);
  words('NO BIG DEAL',722,282,1.25,.91,242);
}
function tomorrow(){
  words('TOMORROW?',145,382,3.15,.85,290);
  stroke('M71 644Q234 638 469 643M132 656L300 654',4,.14,3);
  local(258,590,1.24,0,()=>shoe(4.14));
  stroke('M202 361Q196 331 220 316Q209 269 263 278Q311 245 328 295Q379 294 365 339Q359 375 322 365Q303 395 260 369Q225 387 202 361M236 394L227 410M273 397L263 418M310 396L303 411',5.46,.68,4);
  stroke('M233 339L273 299L247 344L293 296L264 349L315 296L287 346L333 311L314 343',6.14,.42,4);
}
function waiting(){
  words('WAITING',145,318,7.35,.52);
  calendar(7.87);
  for(let i=7;i<11;i++)local(138+87*(i%4),438+87*Math.floor(i/4),1,0,()=>stroke('M-20 -22L19 21M21 -21L-19 22',9.42+.16*(i-7),.16,7));
  words('BECOMES A HABIT',720,423,10.07,.72);
}
function walking(){
  words('BREAK IT',147,338,11.68,.30);
  const q=clamp((t-13.6)/2.1),a=Math.sin(q*4*Math.PI);
  stroke('M62 655Q245 649 469 654',11.98,.13,4);
  local(160+116*q,648-5*a*a,.76,0,()=>{
    stroke('M-33 -299C-135 -345 22 -469 54 -366Q72 -287 -33 -299M18 -359V-355M42 -353V-349M15 -333Q28 -318 40 -333',12.11,.43,7);
    stroke('M0 -292L-12 -143',12.54,.14,8);
    for(const k of [-1,1]){
      local(-6,-248,1,-k*a*.42,()=>stroke(k===1?'M0 0L42 54L86 36':'M0 0L-63 44L-43 89',12.68+(k+1)*.08,.16,7));
      // Plant each sole for half a cycle, then lift it through the swing.
      const phase=(q*2+(k===1 ? .5 : 0))%1;
      const reach=116/(8*.76);
      const dx=phase<.5?reach*(1-4*phase):-reach*Math.cos(2*Math.PI*(phase-.5));
      const dy=phase<.5?0:30*Math.sin(2*Math.PI*(phase-.5));
      const ankleY=5*a*a/.76-dy-5;
      stroke('M-12 -143L'+(dx*.45+dy)+' -82L'+dx+' '+ankleY,13+(k+1)*.065,.13,8);
      if(t>=13.26)local(dx,ankleY,1,0,()=>{
        const outline='M-9 4L-8 -10Q-1 -6 6 -11L17 -4Q35 -4 33 4Z';
        fill(outline,'#fff');stroke(outline,0,0,3.8);
        stroke('M-8 0H32M8 -5L12 -10M14 -3L18 -7',0,0,2.2)
      })
    }
  });
  sun(397,303,13.65);
  words('WALK 2 MIN',719,282,14.42,.68,179);
}
function today(){
  words('TODAY',144,259,16.25,.25);
  calendar(16.5,7);
  for(let i=7;i<11;i++)local(138+87*(i%4),438+87*Math.floor(i/4),1,0,()=>stroke('M-20 -22L19 21M21 -21L-19 22',18.03+.1*(i-7),.1,7));
  tick(399,615,18.43,1.12);
  local(261,0,1,0,()=>stroke('M88 621C78 540 197 555 188 620C183 682 90 671 88 621',18.68,.34,4));
  words('SHOW UP',730,240,19.02,.52)
 }

// One world coordinate system. All camera coordinates denote the top left corner.
function camera(time){
  function glide(start,seconds){
    const u=clamp((time-start)/seconds);
    return u*u*(3-2*u);
  }
  const right=glide(2.17,1.00);
  const down=glide(6.31,1.10);
  const diagonal=glide(15.10,1.23);
  return {x:390*right-190*diagonal,y:536*down+660*diagonal};
}

function trail(){
  // Two staggered rows of tread marks link the walking ground to the calendar.
  for(let i=0;i<7;i++){
    if(t<14.125+i*.2625)continue;
    local(308+16*(i%2 ? 1 : -1)+7*Math.sin(i),825+64*i,.84,.24*Math.cos(i),()=>{
      stroke('M-9 8Q-20 32 0 33Q19 33 10 8ZM-9 1L-8 -11H9L10 1Z',0,0,3.8);
      stroke('M-9 16L9 19M-8 24L7 27',0,0,2.6)
    })
  }
}

function scene(time){
  const view=camera(time);
  local(-view.x,-view.y,1,0,()=>{
    if(view.y<790)missed();
    if(time>=3.15 && view.y<660)local(390,0,1,0,tomorrow);
    local(390,536,1,0,()=>{
      if(time>=7.35 && time<11.68){
        c.save();
        c.beginPath();c.rect(0,130,540,810);c.clip();
        waiting();
        wipe(10.82,.86);
        c.restore()
      }
      if(time>=11.68){
        walking();
        trail()
      }
    });
    if(time>=16.25)local(200,1196,1,0,today);
  });
}
