const {T,world,cam,W,H,render}=require('./raster.cjs')
const {state,ramp,sin,cos,clamp}=require('./geom.cjs')
const {sprint,after,mod,rand}=require('./road.cjs')
const {createCanvas,GlobalFonts}=require('@napi-rs/canvas')
const {once}=require('node:events')
GlobalFonts.registerFromPath('/usr/share/fonts/opentype/urw-base35/NimbusSansNarrow-BoldOblique.otf','Sprint')
const canvas=createCanvas(W,H),ctx=canvas.getContext('2d')
let time=0
function overlay(rgb){
 const t=time,c=ctx
 c.resetTransform();c.clearRect(0,0,W,H);c.scale(W/1080,H/1920)
 for(let [m,size,col] of state.lights){
  const a=m.getWorldPosition(new T.Vector3()),d=a.distanceTo(cam.position);a.project(cam)
  if(Math.abs(a.x)>1.36||Math.abs(a.y)>1.35||a.z>1)continue
  let x=(a.x+1)*540,y=(1-a.y)*960,r=Math.min(440,29000*size/d)
  const g=c.createRadialGradient(x,y,0,x,y,r),color='#'+col.toString(16).padStart(6,'0')
  g.addColorStop(0,color+'aa');g.addColorStop(.27,color+'45');g.addColorStop(1,color+'00')
  c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
 }
 if(t>=21&&t<24){
  c.lineWidth=2
  for(let i=0;i<274;i++){
   let x=mod(rand(i)*1150-t*1950,1150),y=mod(rand(i+419)*1960+t*2290,1960),a=10+rand(i+654)*43
   c.strokeStyle='rgba(175,219,255,'+(.12+rand(i+800)*.35)+')'
   c.beginPath();c.moveTo(x,y);c.lineTo(x-a*.84,y+a);c.stroke()
  }
 }
 if(t>=38)for(let i=0;i<113;i++){
  let x=rand(i)*1130+42*sin(t*3+i),y=mod(rand(i+145)*1950+t*(191+rand(i+307)*226),1950)
  c.fillStyle=['#ffb51c','#ff613e','#80f6ed','#fff5c4'][i%4]
  c.save();c.translate(x,y);c.rotate(t*5+i);c.fillRect(0,0,9*cos(t*7+i),24);c.restore()
 }
 function title(top,word,col='#ffb122',base=205,size=210){
  c.save();c.textAlign='center';c.textBaseline='top';c.lineJoin='round';c.lineWidth=14;c.strokeStyle='#080f21'
  function line(y,txt,px,color){
   c.font=px+'px Sprint'
   c.strokeText(txt,540,y,948);c.fillStyle=color;c.fillText(txt,540,y,948)
  }
  let g=c.createLinearGradient(0,base+103,0,base+size+90)
  g.addColorStop(0,col==='#ffb122'?'#ffe972':'#adffff');g.addColorStop(.78,col);g.addColorStop(1,col==='#ffb122'?'#ff7719':'#10a4df')
  line(base,top,104,'#f4faff');line(base+102,word,size,g)
  c.restore()
 }
 if(t<2.9)title('I WANT TO','WIN','#13e0ff',138,184)
 if(t>=21&&t<26)title('I NEED TO','WIN')
 if(t>=26&&t<28){title('I WANT TO','WIN','#13e0ff',131,142);c.save();c.translate(-211,-62);title('I NEED TO','WIN','#ffb122',1477,140);c.restore()}
 if(t>=6&&t<8)title('MY BIKE BROKE.','I NEED A NEW ONE.','#ffb122',176,117)
 if(t>=8&&t<9)title("DON’T WORRY,","SON.",'#ffb122',171,138)
 if(t>=15&&t<16.65)title('MOM, AREN’T','YOU EATING?','#ffb122',156,128)
 if(t>=16.65&&t<18)title('I’M NOT HUNGRY.','YOU NEED ENERGY TO TRAIN.','#ffb122',158,105)
 if(t>=41.44){c.fillStyle='rgba(0,0,0,'+ramp(t,41.44,41.642)+')';c.fillRect(0,0,1080,1920)}
 const data=c.getImageData(0,0,W,H).data
 for(let i=3,j=0;i<data.length;i+=4,j+=3)if(data[i]){
   let f=data[i]/255
   for(let k=0;k<3;k++)rgb[j+k]+=f*(data[i-3+k]-rgb[j+k])
 }
}
function scene(t){
 world.clear();state.cast=[];state.lights=[];time=t
 if(t>=6&&t<21)require('./home.cjs')(t)
 else if(t<34)sprint(t)
 else after(t)
 if(state.cast.length>2)throw Error('More than two characters at '+t)
 return state.cast
}
module.exports={scene}
async function main(){
 if(process.argv[3]==='stream'){
  for(let f=+process.argv[4];f<+process.argv[5];f++){
   scene(f/60)
   const data=await render(overlay).raw().toBuffer()
   if(!process.stdout.write(data))await once(process.stdout,'drain')
   if(f%120===0)console.error('frame '+f,new Date().toISOString())
  }
 }else for(let a of process.argv.slice(3)){
  scene(+a);await render(overlay).png().toFile('/tmp/f'+a+'.png')
 }
}
if(require.main===module)main()
