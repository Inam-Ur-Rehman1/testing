const {T,V}=require('./stage.cjs');
const mat=new T.MeshBasicMaterial(),cache=new Map();
let tex;
async function load(){
 const {data,info}=await require('sharp')(__dirname+'/wardrobe.png').ensureAlpha().raw().toBuffer({resolveWithObject:true});
 tex={data,width:info.width,height:info.height};
}
function lathe(p,key,rows,detail){
 let g=cache.get(key);
 if(!g){
 const xyz=[],uv=[],idx=[],N=48;
 for(let i=0;i<rows.length;i++){
 let [y,w,d,u,v,width]=rows[i];
 for(let j=0;j<=N;j++){
 let phi=Math.PI*2*(j/N-.5),s=Math.sin(phi),c=Math.cos(phi);
 let x=w*s,z=d*c;
 if(detail&&c>0)z+=.044*Math.exp(-(((Math.abs(x)-.101)/.055)**2+((y-.511)/.064)**2));
 xyz.push(x,y,z);uv.push((u+s*width)/1773,1-v/886);
 let a=i*(N+1)+j;
 if(i&&j)idx.push(a-N-2,a-N-1,a-1,a-1,a-N-1,a)
 }}
 g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();cache.set(key,g)
 }
 const o=new T.Mesh(g,mat);o.col=0xffffff;o.tex=tex;p.add(o);return o
}
function shirt(p,id){
 let u=id?1332:445;
 const rows=[
 [-.089,.174,.113,u,829,id?230:206],[.065,.183,.128,u,662,id?247:189],[.224,.196,.131,u,477,id?225:196],[.351,.225,.152,u,317,id?245:214],
 [.421,.236,.158,u,226,id?247:224],[.468,.247,.15,u,163,id?255:216],
 [.501,.251,.142,u,127,id?257:216],[.539,.232,.128,u,94,id?221:208],
 [.565,.178,.118,u,67,id?155:174],[.597,.133,.111,u,39,id?122:122],
 [.617,.102,.094,u,20,id?88:84],[.627,.077,.072,u,7,77]];
 lathe(p,'body'+id,rows,id)
}
function sleeve(p,id,s,a,b,lower){
 let u=id?1331:446,rows=[];
 let v=lower?[445,467,518,628,710,767,805]:[168,179,191,258,312,362,418];
 for(let i=0;i<7;i++){
 let width=lower?[.07,.076,.078,.069,.059,.055,.054][i]:[.078,.085,.087,.084,.078,.074,.071][i];
 let delta=(id?[275,280,290,311,315,316,320,313,310,313,324,337,345,348]:[288,290,292,295,310,319,326,325,337,347,365,370,374,370])[i+(lower?7:0)];
 rows.unshift([-.16666667*i,width,width,u+s*delta,v[i],i===0?22:lower?42:50]);
 }
 // Keep the outer sleeve samples inside the garment silhouette at the shoulder and cuff.
 if(!id)for(const row of rows){row[5]=Math.min(row[5],row[4]<135?15:26)}
 else for(const row of rows){row[5]=Math.min(row[5],row[4]<140?16:30)}
 // Round the cap with the same atlas patch so the underlying joint never cuts a ring.
 if(!lower){
   const [, , ,u,v,w]=rows.at(-1);
   for(const [height,radius] of [[.09,.077],[.18,.06],[.235,.03],[.252,.001]])
     rows.push([height,radius,radius,u,v,w*radius/.078]);
 }
 let o=lathe(p,'arm'+[id,s,lower].join(','),rows,false);
 let p1=V(...a),p2=V(...b);o.position.copy(p1);o.scale.y=p1.distanceTo(p2);o.quaternion.setFromUnitVectors(V(0,-1,0),p2.sub(p1).normalize());
}
module.exports={shirt,sleeve,load}
