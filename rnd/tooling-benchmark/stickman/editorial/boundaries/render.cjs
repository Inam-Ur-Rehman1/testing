const {Resvg}=require('@resvg/resvg-js');
const {renderToStaticMarkup}=require('react-dom/server');
const {Lamp}=require('./Boundaries');
const fs=require('node:fs');
const {once}=require('node:events');
const font={loadSystemFonts:false,fontFiles:['/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf']};
function raster(xml){return new Resvg(xml,{font}).render()}
async function main(){
 const xml=renderToStaticMarkup(Lamp({frame:0}));
 const cut=xml.indexOf('<g transform="translate(290 ');
 if(cut<0) throw Error('Missing figure');
 const dir=process.argv[2];
 fs.writeFileSync(dir+'/set.png',raster(xml.slice(0,cut)+'</svg>').asPng());
 for(const frame of (process.argv.length>3 ? process.argv.slice(3).map(Number) : Array.from({length:6600},(_,i)=>i))){
   const src=renderToStaticMarkup(Lamp({frame}));
   const body=src.slice(src.indexOf('<g transform="translate(290 '));
   const layer=raster('<svg xmlns="http://www.w3.org/2000/svg" width="960" height="880" viewBox="10 520 960 880">'+body);
   if(!process.stdout.write(layer.pixels))await once(process.stdout,'drain');
 }
}
main().catch(e=>{console.error(e);process.exitCode=1});
