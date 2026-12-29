import {zip} from './print/export.js';
const official=[['zhuoliang','外壳与定位环标','244 / 0001'],['inside','内侧和连接座','230 / 0031'],['fitting','侧面金属锁座','244 / 0031'],['rear','后缘开口','244 / 0061']];
const formats=['image/jpeg','image/png','image/webp','image/avif'];
function database(){return new Promise((ok,no)=>{const r=indexedDB.open('longtail-tit-photos',1);r.onupgradeneeded=()=>r.result.createObjectStore('shots',{keyPath:'id'});r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)})}
async function db(fn,mode='readonly'){const d=await database();try{return await new Promise((ok,no)=>{const t=d.transaction('shots',mode),req=fn(t.objectStore('shots'));t.oncomplete=()=>ok(req?.result);t.onerror=t.onabort=()=>no(t.error)})}finally{d.close()}}
export function album({main,lead,btn,icon,msg,redraw,dialog,esc,dlg}){
 let ended=false,urls=[],rows=[];
 const $=s=>main.querySelector(s);
 main.innerHTML=`<div class="wrap sub">${lead('FIELD ALBUM','实物相册','对照灼凉原件的内腔、外壁与五金，按项目收集自己的试印和试装照片。')}
 <div class="photoGrid stock">${official.map(([key,name,c],j)=>`<button class="photo" data-stock="${j}"><img src="assets/${key}.webp" alt="${name}"><b>${name}</b><small>灼凉　·　${c}</small></button>`).join('')}</div>
 <header class="sectionline"><h2>我的试装记录</h2><button id="pack" class="btn" disabled>${icon('download')}导出相册</button></header>
 <section class="paper"><p>导入的照片和备注仅保存在这台设备的当前浏览器中，其他访客看不到。清除站点数据会移除记录，请及时导出。</p>
 <div class="addrow"><label>项目<select id="which"><option>灼凉</option><option>河妖</option><option>其他</option></select></label><label>试装备注<input id="memo" placeholder="写下版本、材料、头围或试装结果" maxlength="160"></label><button id="pick" class="btn ink">${icon('image-plus')}导入照片</button><input hidden type="file" id="images" multiple accept="image/jpeg,image/png,image/webp,image/avif"></div>
 <div class="drop" id="drop">${icon('upload')}拖入 JPG、PNG、WebP 或 AVIF 照片</div>
 <div id="saved" class="photoGrid"></div></section></div>`;
 function expand(src,name,caption){dialog(`<img class="large" src="${esc(src)}" alt="${esc(name)}"><div class="pad"><h3>${esc(name)}</h3><p>${esc(caption)}</p></div>`)}
 main.querySelectorAll('[data-stock]').forEach(b=>b.onclick=()=>{const [k,n,c]=official[+b.dataset.stock];expand('assets/'+k+'.webp',n,c)});
 function cleanup(){urls.forEach(u=>URL.revokeObjectURL(u));urls=[]}
 async function refresh(){
  try{const got=await db(s=>s.getAll());if(ended)return;rows=got.sort((a,b)=>b.at-a.at);cleanup();urls=rows.map(r=>URL.createObjectURL(r.file));$('#pack').disabled=!rows.length;
  $('#saved').innerHTML=rows.map((r,j)=>`<div class="shot"><button class="photo" data-open="${j}"><img src="${urls[j]}" loading="lazy" alt="${esc(r.memo||r.file.name)}"><b>${esc(r.which)} · ${new Date(r.at).toLocaleDateString('zh-CN')}</b><small>${esc(r.memo||r.file.name)}</small></button><div class="actions"><button class="btn" data-edit="${j}">备注</button><button class="btn" data-remove="${j}">移除</button></div></div>`).join('');
  main.querySelectorAll('[data-open]').forEach(b=>b.onclick=()=>{const j=+b.dataset.open,r=rows[j];expand(urls[j],r.which+' · '+r.file.name,r.memo)});
  main.querySelectorAll('[data-remove]').forEach(b=>b.onclick=async()=>{const r=rows[+b.dataset.remove];if(!confirm('从本机相册移除「'+r.file.name+'」？'))return;await db(s=>s.delete(r.id),'readwrite');refresh()});
  main.querySelectorAll('[data-edit]').forEach(b=>b.onclick=async()=>{const r=rows[+b.dataset.edit];const v=prompt('试装备注',r.memo);if(v===null)return;r.memo=v.slice(0,160);await db(s=>s.put(r),'readwrite');refresh()});
  }catch{if(!ended)$('#saved').textContent='浏览器未开放本机存储，请允许本站使用本地数据。'}
 }
 async function add(files){const chosen=[...files].filter(x=>formats.includes(x.type));if(!chosen.length){msg('请选择支持的照片格式');return}const memo=$('#memo').value.trim(),which=$('#which').value;$('#pick').disabled=true;
 try{const all=[];for(const file of chosen){try{const image=await createImageBitmap(file,{resizeWidth:96});image.close();all.push({file,which,memo,id:crypto.randomUUID(),at:Date.now()})}catch{}}
 if(!all.length)throw Error();await db(s=>{all.forEach(x=>s.put(x))},'readwrite');if(ended)return;await refresh();msg('已保存 '+all.length+' 张照片'+(all.length<files.length?'，有文件无法读取':''))}catch{msg('无法保存照片，请检查文件格式和浏览器空间')}finally{if(!ended)$('#pick').disabled=false}}
 $('#pick').onclick=()=>$('#images').click();$('#images').onchange=e=>{add(e.target.files);e.target.value=''};
 $('#drop').ondragover=e=>{e.preventDefault();e.currentTarget.classList.add('over')};$('#drop').ondragleave=e=>e.currentTarget.classList.remove('over');$('#drop').ondrop=e=>{e.preventDefault();e.currentTarget.classList.remove('over');add(e.dataTransfer.files)};
 $('#pack').onclick=async()=>{if(!rows.length)return;try{$('#pack').disabled=true;
 const entries=rows.map((r,i)=>({name:String(i+1).padStart(3,'0')+'-'+r.file.name.replace(/[\\/:*?"<>|]/g,'_'),data:r.file}));entries.push({name:'照片记录.json',data:JSON.stringify(rows.map((r,j)=>({文件:entries[j].name,项目:r.which,备注:r.memo,导入时间:new Date(r.at).toISOString()})),null,2)});
 const a=document.createElement('a');a.href=URL.createObjectURL(await zip(entries));a.download='长尾山雀-本机相册.zip';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)}catch{msg('未能打包，请检查浏览器剩余空间')}finally{if(!ended)$('#pack').disabled=false}};
 refresh();redraw();return()=>{ended=true;cleanup()}
}

