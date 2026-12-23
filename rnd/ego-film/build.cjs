// Offline build. A content key prevents old faces or captions from reappearing after edits.
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),crypto=require('node:crypto');
process.chdir(__dirname);
const hash=crypto.createHash('sha256');
for(const file of fs.readdirSync('.').filter(x=>/\.(cjs|png|json|cpp)$/.test(x)).sort())hash.update(fs.readFileSync(file));
hash.update(process.env.PIXELS?'native':'portable');
const frames=path.resolve('cache',hash.digest('hex').slice(0,16));
fs.mkdirSync(frames,{recursive:true});
process.env.FRAMES=frames;
console.log('Checkpoint folder',frames);
cp.execFileSync(process.execPath,['resume.cjs'],{stdio:'inherit'});
for(let i=0;i<2430;i++)if(!fs.existsSync(path.join(frames,String(i).padStart(4,'0')+'.jpg')))throw Error('Missing frame '+i);
const dest=process.env.FILM_OUT||path.resolve('../../public/ego-review/Ego-vs-Talent.mp4');
fs.mkdirSync(path.dirname(dest),{recursive:true});
cp.execFileSync(process.env.FFMPEG||'ffmpeg',['-hide_banner','-loglevel','error','-y','-framerate','60','-i',path.join(frames,'%04d.jpg'),'-i','mix.wav','-c:v','libx264','-preset','veryfast','-crf','16','-pix_fmt','yuv420p','-threads','6','-af','aresample=192000,volume=9.1dB,alimiter=limit=0.77:attack=5:release=50:level=0:latency=1,aresample=48000','-ar','48000','-c:a','aac','-b:a','192k','-movflags','+faststart',dest],{stdio:'inherit'});
console.log(dest)
