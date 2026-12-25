import fs from "node:fs";
import ts from "typescript";

const read = file => fs.readFileSync(new URL(file, import.meta.url), "utf8");
const dialogue=JSON.parse(read("dialogue.json"));
const {widths}=JSON.parse(read("../../../src/templates/viral/inter-metrics.json"));
const code=ts.transpileModule(read("performance.ts"), {
  compilerOptions:{target:ts.ScriptTarget.ES2020, module:ts.ModuleKind.CommonJS},
}).outputText;
const api={};
new Function("exports","require",code)(api, name=>{
  if(name!=="./dialogue.json") throw Error(name);
  return {default:dialogue};
});

function audit(dialogue, pose, captions, widths) {
  function check(condition, reason) {
    if (!condition) throw Error(reason);
  }
  check(dialogue.length===32, "turn count");
  let total=0;
  dialogue.forEach((c,i)=>{
    check(c.speaker===(i%2 ? "B":"A") && c.voice===(i%2 ? "bm_george":"am_michael"), c.file);
    check(c.at>=0 && c.at+c.dur <= (dialogue[i+1]?.at ?? 98), "overlapping turns");
    check(c.scene_id===String(i+1).padStart(2,"0") && c.tts_text===c.text && c.caption_text===c.text && c.at===c.start && c.duration_sec===c.dur && c.visual_cue.length>0, "lock "+i);
    check((dialogue[i+1]?.at??98)-c.at-c.dur >= (i===31?1.5:0.3)-1e-6,"gap "+i);
    check(c.words.length<=28,"turn pacing "+c.scene_id);
    check(c.words.map(w=>w[0]).join(" ")===c.text, "missing text");
    for (const [j,[word,start,end]] of c.words.entries()) {
      check(start >= (c.words[j-1]?.[2] ?? 0) && start<end && end<=c.dur,word);
      total++;
    }
  });
  const displayed = captions.flatMap(p=>p.rows.flat());
  check(displayed.map(w=>w.word).join(" ")===dialogue.map(c=>c.text).join(" "), "caption order");
  let maxWidth=0;
  for(const page of captions){
    check(page.rows.length<=3 && page.size>=54 && page.until>page.at, "caption fit");
    for(const row of page.rows){
      const line = row.map(w=>w.word).join(" ");
      const width = [...line].reduce((a,c)=>a+(widths[c]??.68)*page.size,0);
      maxWidth=Math.max(width,maxWidth);
      check(width<=750,line);
    }
  }
  let tears=0, wet=false;
  const seen=new Set();
  for(let frame=0;frame<5880;frame++){
    const t=frame/60;
    const a=pose(frame,true,1), b=pose(frame,false,1);
    const current=dialogue.find(c=>c.words.some(([,s,e])=>t>=c.at+s && t<c.at+e));
    check(a.open===Number(current?.speaker==="A") && b.open===Number(current?.speaker==="B"),"lip gate "+frame);
    check(!pose(frame,true,0).open && !pose(frame,false,0).open,"quiet gate");
    const word=displayed.find(w=>w.from<=t && t<w.to);
    if(word)seen.add(word);
    check(!b.drop && Object.values(a).concat(Object.values(b)).every(Number.isFinite),"pose "+frame);
    if (!wet && a.drop) tears++;
    wet=a.drop>0;
    if(wet)check([12,30].some(i=>t>=dialogue[i].at && t<dialogue[i].at+dialogue[i].dur+dialogue[i].buffer_sec),"tear timing");
  }
  check(tears===2 && total===230 && seen.size===total, "performance coverage");
  return {frames:5880,tears,words:total,pages:captions.length,maxWidth};
}

console.log(audit(dialogue, api.pose, api.captions, widths));

const events=dialogue.filter(c=>c.sip);
if(events.length!==1) throw Error("Expected one mug gesture");
for(const c of events){
  const s=c.sip;
  if(c.speaker!=="A" || s.listener!=="B" || s.start<c.at+c.words[0][1] ||
      s.return+.31>c.at+c.words.at(-1)[2] || s.sound+.34>s.return ||
      Math.abs(s.sound-s.start-.98)>.001) throw Error("sip timing");
  for(let f=Math.ceil(s.start*60); f<=(s.return+.31)*60; f++){
    if(api.pose(f,false,1).open) throw Error("listener talking "+f);
  }
}
console.log("Listener gesture and SFX window passed");
