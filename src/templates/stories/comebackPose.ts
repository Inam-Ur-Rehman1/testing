// Dedicated Underdog anatomy. Explicit support points make sitting/kneeling real poses.
export type Joint = readonly [number, number];
export type ComebackPose = { hip: Joint; shoulder: Joint; head: Joint; knees: readonly [Joint, Joint]; feet: readonly [Joint, Joint]; hands: readonly [Joint, Joint] };
const clamp = (v:number) => Math.max(0,Math.min(1,v));
const smooth = (t:number,a:number,b:number) => {const u=clamp((t-a)/(b-a));return u*u*(3-2*u);};
const mix = (a:Joint,b:Joint,u:number):Joint => [a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u];
function standing(x:number,floor:number,lean=0):ComebackPose {
 return {hip:[x,floor-125],shoulder:[x+lean,floor-225],head:[x+lean,floor-274],knees:[[x-28,floor-62],[x+28,floor-62]],feet:[[x-40,floor],[x+42,floor]],hands:[[x-48,floor-123],[x+48,floor-123]]};
}
function blend(a:ComebackPose,b:ComebackPose,u:number):ComebackPose {
 return {hip:mix(a.hip,b.hip,u),shoulder:mix(a.shoulder,b.shoulder,u),head:mix(a.head,b.head,u),knees:[mix(a.knees[0],b.knees[0],u),mix(a.knees[1],b.knees[1],u)],feet:[mix(a.feet[0],b.feet[0],u),mix(a.feet[1],b.feet[1],u)],hands:[mix(a.hands[0],b.hands[0],u),mix(a.hands[1],b.hands[1],u)]};
}
export function comebackPoses(t:number) {
 const returned=t>=16.6,training=t>=4.2&&!returned,day=returned?365:t>=9?100:training?30:1;
 const fall=smooth(t,13.4,13.78)*(1-smooth(t,14.1,14.75));
 const work=Math.sin(t*7), nod=Math.sin(t*12)*3;
 const base=standing(training?340:260,1230,training?16+work*4:30+nod);
 if(!training&&!returned) {base.hip=[260,1130];base.shoulder=[288+nod,1035];base.head=[302+nod,990];base.hands=[[325,1120],[432,1070]];}
 if(training) base.hands=[[450+work*15,1040+work*8],[370,1115]];
 if(day===100) {base.hip=[325,1105];base.shoulder=[305+work*4,1005];base.head=[295+work*4,956];base.knees=[[295,1165],[365,1165]];base.feet=[[265,1230],[395,1230]];base.hands=[[420+work*12,1010+work*8],[310,1090]];}
 const knee:ComebackPose={hip:[330,1165],shoulder:[385,1090],head:[398,1044],knees:[[285,1190],[385,1223]],feet:[[250,1230],[435,1230]],hands:[[437,1215],[445,1222]]};
 let hero=blend(base,knee,fall);
 let red=standing(605,890,8+nod),violet=standing(775,890,-5);
 red.hands=[[510,760+nod*2],[650,730]];violet.hands=[[710,750],[835,705+nod*2]];
 if(day===30) {
  red={hip:[605,810],shoulder:[625,725],head:[638,678],knees:[[650,825],[630,830]],feet:[[675,890],[645,890]],hands:[[658,755],[660,770]]};
  violet={hip:[775,810],shoulder:[750,730],head:[738,682],knees:[[720,825],[745,840]],feet:[[695,890],[725,890]],hands:[[708,755],[710,775]]};
 }
 if(day===100) {
  red={hip:[605,810],shoulder:[570,745],head:[548,703],knees:[[655,820],[640,840]],feet:[[690,890],[665,890]],hands:[[555,790],[620,805]]};
  violet={hip:[775,810],shoulder:[765,710],head:[752,662],knees:[[720,800],[755,840]],feet:[[695,850],[725,890]],hands:[[708,735],[710,750]]};
 }
 const connection=smooth(t,17.4,18.3),repaired=t>=18.3;
 if(returned) {
  hero=standing(490,1230,8);hero.hands=[[575+49*connection,1036],[350,1050]];
  red=standing(230,1230, repaired?8:20);red.hands=[[185,1090],[repaired?350:300,repaired?1050:1090]];
  violet=standing(775,1230,-12);violet.hands=[[720,1090],[820,1100]];
 }
 const plug:Joint=returned?[638,1036]:training?mix([base.hands[0][0]+8,base.hands[0][1]],[449,1215],fall):[440,1070];
 // On the return the plug moves with the hand into the socket, never stretching the tether free.
 const connector:Joint=returned?[hero.hands[0][0]+14,1036]:plug;
 return {day,training,returned,repaired,fall,hero,red,violet,connector,
  phones:[returned?red.hands[0]:day===1?red.hands[1]:day===100?[555,790]:red.hands[0],returned?violet.hands[0]:violet.hands[0]] as readonly Joint[]};
}
