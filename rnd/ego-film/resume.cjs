const fs=require('fs'),{spawn}=require('child_process'),path=require('path');
const jobs=+process.env.JOBS||7;
let left=jobs,fail=false;
for(let i=0;i<jobs;i++){
 const child=spawn(process.execPath,[path.join(__dirname,'film.cjs'),'1080','all',i,jobs],{stdio:'inherit',windowsHide:true});
 child.on('exit',code=>{if(code!==0)fail=true;if(--left===0)process.exitCode=fail?1:0})
}
