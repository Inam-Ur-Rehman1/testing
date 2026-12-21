const {phonemize}=require('phonemizer');
const fs=require('node:fs');
(async()=>{
 const phones=[];
 for(const [,,,line] of require('./script.json')){
 const words=[];
 for(const token of line.split(/\s+/)){
 const clean=token.replace(/[’']/g,"'").replace(/^'|'$/g,'');
 const p=clean==='—' ? ',' : (await phonemize(clean,'en-us')).join('').replaceAll(' ','');
 const sound = ({Jean:'ʒˈɑːn',Paul:'pˈoʊl','Sartre.':'sˈɑːɹtɹ'})[clean] ?? p.replaceAll('n̩','ən');
 words.push(sound+ (/[.?!,:]$/.test(clean)?clean.slice(-1):''));
 }
 phones.push(words);
 }
 fs.writeFileSync('phones.json',JSON.stringify(phones));
})();
