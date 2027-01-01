// Selection is a transient draft. Commit converts only untouched openings to
// independent features and records the whole edit as one undoable operation.
import * as G from './surface.js';
import {id} from './design.js?v=12';
import {group,action,tip,note,num,row} from './panels.js?v=12';
export function newBatch(b,doc){
 const claimed=new Set([...doc.hidden,...doc.items.map(t=>t.origin)]);
 const free=b.holes.map((h,i)=>i).filter(i=>!claimed.has('h:'+i));
 return {free,picked:new Set(),scale:85,du:0,dv:0,angle:0,box:null}
}
export function batchPanel(d){
 const button=(k,txt,primary=false)=>action('batch:'+k,txt,'',primary?'primary wide':'line');
 return group('框选原孔　'+d.picked.size+' / '+d.free.length,tip('在展开图拖框选孔。单击可增减单孔，按住 Shift 拖框可累加。只选未替换、未封闭的原孔。')+
 row(button('all','全选'),button('invert','反选'),button('clear','清空'))+
 row(button('left','左半区'),button('right','右半区')),'box-select')+
 group('批量调整',num(d,'scale','原孔宽度比例 %',45,140,1)+num(d,'du','整体位移 U',-48,48,.1)+num(d,'dv','整体位移 V',-48,48,.1)+num(d,'angle','各孔旋转 °',-180,180,1)+
 note('橙色为待应用轮廓，虚线为原孔。孔宽以 0.1 mm 取整。位移按展开坐标计算。')+
 button('apply','应用到 '+d.picked.size+' 个孔',true)+row(button('fill','仅封闭选中孔'),button('close','取消'))+
 note('应用后会重算并复核，可以逐孔修改。若有冲突，可一次撤销整组。预览不会写入工程或打印件。'),'scaling')
}
function item(b,i,d){
 const t=G.fromOriginal(b,'h:'+i);
 t.size=Math.round(t.size*d.scale/10)/10;
 t.uv=G.plus(t.uv,[d.du,d.dv]);t.angle=d.angle;
 return t
}
export function batchItems(b,d){
 const result=[];
 for(const i of [...d.picked].sort((a,b)=>a-b)){
  const t=item(b,i,d);
  if(t.size<3||t.size>45||t.uv.some(x=>Math.abs(x)>255))throw Error('轻量孔 '+(i+1)+' 尺寸或坐标超限，请调整比例及位移');
  result.push({...t,name:'轻量孔 '+(i+1)+' · 批量修订',id:id()})
 }
 return result
}
export function batchAction(d,b,key){
 if(key==='all')d.picked=new Set(d.free);
 else if(key==='clear')d.picked.clear();
 else if(key==='invert')d.picked=new Set(d.free.filter(i=>!d.picked.has(i)));
 else if(key==='left'||key==='right')d.picked=new Set(d.free.filter(i=>key==='left'?b.holes[i].uv[0]<0:b.holes[i].uv[0]>0));
}
export function finishBox(view,b,d){
 const {a,z,add}=d.box;d.box=null;
 if(G.dist(a,z)<5){
  const p=view.offMap(z);let i=d.free.find(i=>G.polyDist(p,b.holes[i].path)<1.8);
  if(i!==undefined){if(d.picked.has(i))d.picked.delete(i);else d.picked.add(i)}
  return
 }
 if(!add)d.picked.clear();
 for(let i of d.free){
  let p=view.onMap(b.holes[i].uv);
  if(p.every((v,k)=>v>=Math.min(a[k],z[k])&&v<=Math.max(a[k],z[k])))d.picked.add(i)
 }
}
export function drawBatch(view,c,b,d){
 if(!d||!view.flat)return;
 c.save();
 const path=(shape,fill,stroke,w,pattern=[])=>{
  c.beginPath();shape.forEach((p,i)=>{const a=view.onMap(p);i?c.lineTo(...a):c.moveTo(...a)});c.closePath();
  c.fillStyle=fill;c.fill();c.lineWidth=w;c.strokeStyle=stroke;c.setLineDash(pattern);c.stroke()
 };
 for(let i of d.picked){
  path(b.holes[i].path,'#49a29031','#126659',1.45,[4,3]);
  const t=item(b,i,d);
  try{path(G.holesOf(b,t)[0].poly,'#f194485e','#c45521',1.8)}
  catch{path(b.holes[i].path,'#d15a4e77','#a43f2f',2)}
 }
 if(d.box){
  const {a,z}=d.box;const r=[...a,...G.minus(z,a)];
  c.setLineDash([6,3]);c.strokeStyle='#1c6658';c.lineWidth=1.5;c.fillStyle='#39877024';c.fillRect(...r);c.strokeRect(...r)
 }
 c.restore()
}
