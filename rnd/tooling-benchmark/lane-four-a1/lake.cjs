// Coordinates are in a 405 x 720 storyboard. The source boat stays rigid.
const {createCanvas,loadImage}=require('@napi-rs/canvas');
const {spawn}=require('node:child_process');
const {once}=require('node:events');
const fs=require('node:fs');
const {seconds}=require('./timeline.json');
const rows=require('./dialogue.json');
const sip=rows[15].sip;
const {sin,cos,PI}=Math;
const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
const canvas=createCanvas(1080,1920), c=canvas.getContext('2d');
const ink='#061416';
function line(x,y,u,v,width,color){
  c.beginPath(); c.moveTo(x,y); c.lineTo(u,v);
  c.strokeStyle=color;c.lineWidth=width;c.lineCap='round';c.stroke();
}
function oval(x,y,a,b,color){
  c.fillStyle=color;c.beginPath();c.ellipse(x,y,a,b,0,0,2*PI);c.fill();
}
function pool(t){
  // Two old floating lane ropes diverge toward the camera.
  for(const side of [-1,1]){
    let x=202+side*104,y=468;
    for(let j=1;j<=32;j++){
      const d=j/32, u=202+side*(104+98*d*d),v=468+235*d*d+sin(3*t+j)*d;
      line(x,y,u,v,.4+d,'#132a2eb0');
      const a=.4+5*d*d;
      oval(u,v+2*a,a,a*.38,'#091f2655');
      oval(u,v,a,a*.65,j%6<3?'#ab6442':'#bdbca2');
      oval(u-.1*a,v-.25*a,a*.75,a*.22,'#ffdda195');
      x=u;y=v;
    }
  }
  // Sagging finish cord, faded pennants responding to the same breeze.
  let y=x=>106+48*sin(PI*x/405)+2*sin(t*.58+x/90);
  for(let x=0;x<405;x+=5) line(x,y(x),x+5,y(x+5),1,'#11292bc9');
  for(let x=8;x<405;x+=30){
    const wind=sin(t*1.6+x/60);
    c.beginPath();c.moveTo(x,y(x));c.lineTo(x+19,y(x+19));c.lineTo(x+4+5*wind,y(x+8)+26+2*wind);
    c.fillStyle=x%60===8?'#733f32b5':'#213e41cb';c.fill();
  }
}
function action(t){
  const pass=smooth((t-rows[18].at-3.1)/1.7);
  const lift=smooth((t-sip.start)/.88)-smooth((t-sip.sound-.37)/.95);
  const grip=smooth((t-sip.start+.65)/.65)-smooth((t-sip.return)/.64);
  // Right forearm and enamel cup pivot about the elbow.
  const cx=223+13*lift,cy=424-67*lift;
  const handX=253+(cx+6-253)*grip,handY=414+(cy-4-414)*grip;
  line(266,398,handX,handY,12,ink);
  c.save();c.translate(cx,cy);c.rotate(-.33*lift);
  oval(5,-5,4,4,ink);oval(5,-5,2.5,2.5,'#a9895b');
  c.fillStyle=ink;c.fillRect(-5,-10,10,10);
  line(-5,-10,5,-10,.9,'#e8b86e');c.restore();
  oval(handX,handY,4,4,ink);
  const x=249-65*pass,y=403-10*sin(PI*pass)-16*pass;
  const reach=smooth((pass-.42)/.58);
  line(263,398,(x+10)*(1-reach)+246*reach,(y+3)*(1-reach)+408*reach,7,ink);
  if(pass>.42)line(159,388,159+reach*(x-170),388+reach*(y-385),6,ink);
  c.save();c.translate(x,y);c.rotate(.21-.52*pass+.024*sin(4*t));
  c.fillStyle='#ead091';c.fillRect(-13,-8,26,16);
  for(let k=-4;k<6;k+=3) line(-10,k,7+2*sin(k),k,.55,'#916a46aa');
  line(0,-8,0,8,.8,'#ffedb9');
  oval(pass>.6?-11:11,4,3,3,ink);c.restore();
}
function frame(img,t){
  c.save();c.scale(1080/405,1080/405);
  const zoom=1.018+.042*smooth(t/seconds);
  c.translate(202+2*sin(t*.19),400);c.scale(zoom,zoom);c.translate(-202,-400);
  c.drawImage(img,0,0,405,720);
  // Surface waves refract only the reflected light below the waterline.
  for(let y=461;y<720;y+=2){
    const dx=(.4+1.2*sin((y-461)*.012))*sin(.22*y-t*2.1);
    c.drawImage(img,0,y*1024/720,576,2*1024/720,dx,y,405,2.08);
  }
  pool(t);
  action(t);
  const glow=c.createRadialGradient(202,418,0,202,418,48+2*sin(3*t));
  glow.addColorStop(0,'#ffd27a52');glow.addColorStop(1,'#ffaa4300');
  c.fillStyle=glow;c.fillRect(150,365,106,106);
  for(let i=0;i<44;i++){
    const x=202+172*sin(i*331+t*.015),y=235+220*(.5+.5*sin(i*54+t*.05));
    oval(x,y,.65,.65,'rgba(255,239,181,'+(.33+.28*sin(t+i))+')');
  }
  c.restore();
}
async function main(){
  const img=await loadImage(__dirname+'/lake.jpg');
  if(process.argv[3]){
    frame(img,Number(process.argv[3]));
    fs.writeFileSync(process.argv[2],canvas.toBuffer('image/png'));return;
  }
  const out=spawn('ffmpeg',['-v','error','-n','-f','rawvideo','-pix_fmt','rgba','-s','1080x1920','-r','60','-i','-',
    '-vf','scale=out_color_matrix=bt709,format=yuv420p','-c:v','libx264','-preset','veryfast','-crf','16',process.argv[2]],
    {stdio:['pipe','inherit','inherit']});
  const done=once(out,'close');
  const sample=process.env.LANE_SMOKE==="1";
  for(let f=0;f<(sample?90:seconds*60);f++){
    frame(img,(sample?sip.start:0)+f/60);
    if(!out.stdin.write(canvas.data()))await once(out.stdin,'drain');
  }
  out.stdin.end();if((await done)[0]!==0)throw Error('Encoding failed');
}
main().catch(e=>{console.error(e);process.exitCode=1});
