import {init,run,stl} from './kernel.js';
import {readSTL,windowAt} from './import.js';
import {intersections} from './check.js';
let b,current,revision=-1;
onmessage=async e=>{
 const {type,id,doc}=e.data;
 const progress=s=>postMessage({type:'phase',id,s});
 try{
  if(type==='import'){
   progress('检查 STL · 焊接与三角面');
   b=readSTL(e.data.file,e.data.sha);
   progress('全件自交检查');
   if(intersections(b.V,b.F,Uint32Array.from({length:b.nf},(_,i)=>i),1).length)throw Error('原件存在自交，请修复后导入');
   postMessage({type:'custom',id,b});return
  }
  if(type==='load'){b=e.data.b;current=null;await init();postMessage({type:'ready',id});return}
  if(type==='run'){
   await init();const result=run(b,doc,progress);
   current=result;revision=id;
   const {V,F,stats}=result;
   postMessage({type:'result',id,V,F,stats});return
  }
  if(type==='export'){
   if(id!==revision||!current)throw Error('请等待当前方案计算完成');
   const buf=stl(current.V,current.F);
   postMessage({type:'file',id,buf},[buf]);return
  }
 }catch(err){postMessage({type:'error',id,s:err.message||String(err)})}
}
