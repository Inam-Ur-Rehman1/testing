import {KokoroTTS} from 'kokoro-js';
import {env} from '@huggingface/transformers';
import fs from 'node:fs';
env.localModelPath=process.cwd()+'/';env.allowRemoteModels=false;
const tts=await KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX',{dtype:'q8',device:'cpu'});
const lines=[
[.10,0,"Loser buys lunch?"],
[2.19,0,"I got a C?"],
[3.49,0,"What did you get?"],
[5.14,1,"Me?"],
[6.14,1,"Oh. A plus."],
[7.74,1,"Make it a whole week."],
[9.55,0,"You're on."],
[11.7,0,"One point above an A plus."],
[14.67,0,"Seven times eight."],
[16.32,0,"Fifty-four."],
[17.37,0,"No, wait."],
[18.55,0,"Fifty-six."],
[20.26,0,"Square root of one forty-four."],
[22.53,0,"Sixty questions. One minute."],
[25.49,0,"Come on. One more."],
[27.75,0,"Sixty out of sixty."],
[30.17,0,"That's just practice."],
[32.81,0,"Now for the real thing."],
[35.49,0,"A double plus."],
[37.23,1,"A whole week?"],
[38.69,0,"Extra chips, please."]];
fs.mkdirSync('takes',{recursive:true});fs.writeFileSync('takes/lines.json',JSON.stringify(lines));
for(let [i,[t,id,line]] of lines.entries()){
let a=await tts.generate(line,{voice:id?'am_liam':'am_eric',speed:id?1.08:1.1});await a.save('takes/'+i+'.wav');console.log(i,line,a.audio.length/24000)
}
