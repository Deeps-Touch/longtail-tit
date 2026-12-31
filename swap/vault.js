const storeKey='shell-access-16';
function session(value){
 return new Promise((resolve,reject)=>{
  const req=indexedDB.open(storeKey,1);
  req.onupgradeneeded=()=>req.result.createObjectStore('visits');
  req.onerror=()=>reject(req.error);
  req.onsuccess=()=>{
   const db=req.result,tx=db.transaction('visits',value?'readwrite':'readonly'),s=tx.objectStore('visits');
   const result=value?s.put(value,'key'):s.get('key');
   tx.oncomplete=()=>{db.close(); resolve(result.result)};
   tx.onabort=()=>{db.close(); reject(tx.error)};
  }
 })
}
async function valid(){
 const v=await session();
 return v&&v.until>Date.now()?v.key:null
}
const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const decrypt=(data,key,tag)=>crypto.subtle.decrypt({name:'AES-GCM',iv:data.slice(0,12),additionalData:new TextEncoder().encode(tag)},key,data.slice(12));


// Read the same encrypted session as the site's access worker.
import {meta} from './meta.js';
export async function readAsset(id) {
 const legacy=/^(hz|zh)10\.(glb|stl|3mf)$/.test(id);
 const path=legacy?'/longtail-tit/swap/v1/'+id.replace('10.','.')+'.bin':'/longtail-tit/swap/files/'+id+'.bin';
 const key=await valid();if(!key)throw Error('请刷新后重新验证');
 const r=await fetch(path);if(!r.ok)throw Error('加载失败 '+r.status);
 const raw=await decrypt(new Uint8Array(await r.arrayBuffer()),key,path);
 return new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
}
document.addEventListener('click',async e=>{
 const a=e.target.closest('a[href^="#asset-"]');if(!a)return;
 e.preventDefault();if(a.ariaBusy==='true')return;
 const label=a.innerHTML;a.ariaBusy='true';a.textContent='正在准备…';
 try{const file=a.getAttribute('href').slice(7),data=await readAsset(file);
 const url=URL.createObjectURL(new Blob([data])),link=document.createElement('a');link.href=url;link.download=a.download||file;link.click();setTimeout(()=>URL.revokeObjectURL(url),60000)
 }catch{alert('暂时无法下载，请刷新后重试')}finally{a.ariaBusy='false';a.innerHTML=label}
});
export async function assembly(loader,src,item,progress){
 const read=async f=>loader.parseAsync(await readAsset(f),'');
 const [shell,locks]=await Promise.all([read(src),read(item.model+'locks.glb')]);
 shell.scene.traverse(n=>{if(n.isMesh){n.name='Shell';if(!src.includes('_lite'))n.geometry.translate(0,0,item.model==='hz'?.105:.111694)}});
 shell.scene.add(locks.scene);return shell
}
