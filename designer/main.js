import {fitKeys,fitTitle,isSlot,neutral,activePart,revisionData,isDifferent,kindOf,edgeFlags,station} from './fittings.js?v=14';
import {atMount,mountTree,mountBlock,mountPanel,partDrawing,resetFields,settingsFor} from './mount-panel.js?v=14';
import {mountCamera,drawMount,locateMount,dragFit} from './mount-view.js?v=14';
import {newBatch,batchPanel,batchAction,batchItems,finishBox,drawBatch} from './batch.js?v=14';
import * as G from './surface.js';
import {fitState,place,mountLabels,fitDiagram} from './assembly.js?v=14';
import {attach} from './atlas.js';
import {View} from './view.js?v=14';
import {annotate,proposal} from './overlay.js?v=14';
import {tools,tree,toolButtons,panel,esc,ic,fmt,action} from './panels.js?v=14';
import {hash,known,windowAt} from './import.js';
import {glyphs} from './text.js';
import {assess,types,title} from './constraints.js?v=14';
import {validate,example,fresh,id} from './design.js?v=14';
const $=s=>document.querySelector(s),all=s=>Array.from(document.querySelectorAll(s));
const drawIcons=()=>window.lucide?.createIcons();
let permit='',fitPose='iso',lastFit='',sampling=false;
const revisionHashes={
 "87ec23f8673adf6d74854faa0139552473e4acc988081d9fb3901d18001d319c": ["278",0],
 "c3703eecc84833a83265c6d118806a97b33e5ec4fb0cd14f82847922daa3be88": ["278",1],
 "7f1dddd1b3da31355f4af4914f33ac25a0c326e45b797ad46a96347bc7642153": ["278",2],

 "11fd476d85829a9755d1caa1953fa90a03f06332b79d5295fa441b6366f3be0f": ["276",1],
 "2f5beee40851059c015098a6865d7307135cd9c9afc90326e181474b2789a4f9": ["276",0],
 "e0760e0dcea238b26942c5308f4e9629fc78bf48d1cba55120667dded8136a1f": ["276",2],
 "36277d63b7efc077e085cea5638435f61b030b7147a3ea516a252749944aeaca": ["277",1],
 "f34146ea5532e0299c36a62a9a2129ba75e996ea2394162b03fa0983b0f8d4d8": ["277",0],
 "44a4cbc1e3f5086142d443972acaa634c484615d70251b2dbf1ad182950209d7": ["277",2]
};
function revisionDoc(revision,variant=1){
 const mount=structuredClone(revisionData({revision}));
 if(variant!==1)Object.assign(mount.tongue,settingsFor('tongue',variant,mount.tongue));
 return {...fresh(),revision,mount}
}
const modelChoice=()=>revisionData(doc)?'hy'+doc.revision:b?.key;
const editable=()=>!!atMount(sel)&&permit===sel.slice(6);
let b,doc=fresh(),sel='home',mode='pick',index=0,stats,mesh,worker,open={r:true,h:false,new:true,fits:true},undo=[],redo=[],timer,notice,rev=0,running=false,queued=false,ready=false,valid=false,error='',snap=null,compare=false,clean=false,shield=false,hover='',showAll=false,drag=null,pendingDoc,loadedAt=0;
const chosen=()=>doc.items.find(t=>t.id===sel);
const clone=x=>structuredClone(x);
const label=()=>G.names[b.key]+(b.key==='custom'?'':' v'+(revisionData(doc)?doc.revision.split('').join('.'):G.versions[b.key])+' · 59 cm');
const toast=(s,ms=3100)=>{clearTimeout(notice);$('#toast').textContent=s;notice=setTimeout(()=>$('#toast').textContent='',ms)};
const download=(blob,name)=>{
 const a=document.createElement('a');a.download=name;a.href=URL.createObjectURL(blob);a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000)
};
const json=(x,name)=>download(new Blob([JSON.stringify(x,null,2)],{type:'application/json'}),name);
const filename=()=>label().replaceAll(' ','_')+'_'+new Date().toISOString().slice(0,19).replace(/[:T]/g,'-');
const state=(s,cls='')=>{const e=$('#state');e.className=cls;e.textContent=s};
const pending=(s,alert=false)=>{$('#pending').textContent=s;$('#pending').className=alert?'bad':''};
const dialog=(h,body,ok='',fn)=>{
 $('#dialogBody').innerHTML='<h2>'+h+'</h2>'+body;
 const btn=$('[data-act="ok"]');btn.style.display=ok?'':'none';btn.textContent=ok;btn.onclick=()=>{$('#dialog').close();fn?.()};
 if(!$('#dialog').open)$('#dialog').showModal()
};
const confirmChange=(label,fn)=>{if(doc.items.length||doc.hidden.length||JSON.stringify(doc.mount||{})!==JSON.stringify(revisionData(doc)||{}))dialog(label,'<p>当前方案可先保存。切换模型会清空这次编辑的撤销记录。</p>','继续',fn);else fn()};
let view;
try{view=new View($('#view'),$('#overlay'),(view,c)=>{try{annotate(view,c,{b,doc,sel,mode,index,stats,showAll,clean,compare,hover,snap,shield});if(mode==='batch')drawBatch(view,c,b,view.batch);let k=atMount(sel);if(k&&!clean&&!compare&&!shield&&mode==='pick')drawMount(view,c,b,k,activePart(b,doc.mount,k),editable(),sel.endsWith(':safe'),fitPose)}catch(e){console.warn(e.message)}})}
catch(e){$('#splash').innerHTML='<b>WebGL 2 不可用</b><span>请用支持硬件加速的 Edge 或 Chrome 打开。</span>';throw e}
attach(view);
function resetWorker(){
 worker?.terminate();sampling=false;ready=false;running=false;queued=false;clearTimeout(timer);rev++;
 worker=new Worker(new URL('./worker.js?v=14',import.meta.url),{type:'module'});
 worker.onerror=e=>{running=false;problem(e.message||'计算线程中断，请重新加载基准')};
 worker.onmessage=e=>{
  const r=e.data;
  if(r.type==='error'&&r.id==null){running=false;problem(r.s);return}
  if(r.type==='custom'){activate(r.b);return}
  if(r.type==='ready'){ready=true;if(queued)calculate();return}
  if(r.type==='phase'){if(r.id===rev)pending(r.s+'…');return}
  if(r.type==='sample'){
   sampling=false;buttons();
   if(r.id!==rev||!valid)return;
   pending('');
   if(r.issue){toast(r.issue,5800);return}
   download(new Blob([r.buf],{type:'model/stl'}),filename()+'_'+r.label+'.stl');
   toast(r.label+' · '+r.volume.toFixed(2)+' cm³ · 请按 100% 试印'+(r.offset?' · 裁切边界微调 '+r.offset+' mm':''),4200);return
  }
  if(r.type==='file'){if(r.id===rev&&valid)download(new Blob([r.buf],{type:'model/stl'}),filename()+'.stl');return}
  running=false;
  if(r.id!==rev){if(queued)calculate();return}
  if(r.type==='error'){problem(r.s);return}
  mesh={V:r.V,F:r.F};stats=r.stats;valid=true;error='';
  const message=stats.skipped.length?'已跳过 '+stats.skipped.length+' 个孔位':'';
  pending(message);state('已复核');updateView();numbers();buttons();
  if(!drag&&document.activeElement?.closest('#form')==null)renderForm();
 }
}
async function load(k,project=null){
 if(k==='hy276'||k==='hy277'||k==='hy278'){project={sha:known.hy,doc:revisionDoc(k.slice(2))};k='hy'}
 let token=++loadedAt;
 $('#splash').hidden=false;$('#splash b').textContent='正在载入 '+G.names[k];state('载入中','busy');
 try{
  const r=await fetch('./data/'+k+'.ltm',{cache:'no-store'});
  if(!r.ok)throw Error(r.status===401?'请先返回长尾山雀作品库解锁':'读取基准包失败 · '+r.status);
  let stream=r.body.pipeThrough(new DecompressionStream('gzip'));
  const m=G.readBase(await new Response(stream).arrayBuffer());
  if(token!==loadedAt)return;
  if(m.sha!==known[k]||!m.fittings)throw Error('基准指纹不符');
  activate(m,project)
 }catch(e){$('#splash b').textContent=e.message;$('#splash span').textContent='请使用本地启动程序或站点入口。';state('载入失败','error');if(b){$('#splash').hidden=true;toast(e.message)}}
}
function activate(model,project=null){
 if(project&&model.sha!==project.sha)throw Error('当前原件与保存的方案不一致');
 if(project?.window&&model.key==='custom'){
  let {center,normal,radius}=project.window;
  if(![center,normal].every(q=>Array.isArray(q)&&q.length===3&&q.every(v=>Number.isFinite(v)&&Math.abs(v)<=10000))||Math.abs(G.len(normal)-1)>.001)throw Error('工作面坐标或法线无效');
  if(!Number.isInteger(radius)||radius<12||radius>90)throw Error('无效工作面');
  model=windowAt(model,center,normal,radius)
 }
 let next=project?validate(project.doc,model):fresh();
 resetWorker();b=model;doc=next;doc.mount||={};permit='';lastFit='';fitPose='iso';stats=mesh=snap=null;showAll=clean=compare=shield=false;undo=[];redo=[];sel='home';mode=b.key==='custom'&&!b.plane?'window':'pick';hover='';
 if(b.key==='custom'&&!$('#models option[value=custom]'))$('#models').add(new Option('本地 STL','custom'));
 if(b.key!=='custom')$('#models option[value=custom]')?.remove();
 $('#models').value=modelChoice();$('#meta').textContent=b.key==='custom'?'本机导入 · mm · '+b.sha.slice(0,8):'59 cm　·　四槽　·　mm';
 $('#splash').hidden=true;view.reset(b);worker.postMessage({type:'load',b});
 render();schedule(0);
 if(project?.camera)restoreCamera(project.camera);
 else if(revisionData(doc)){
  selectFit('tongue');
  const detail=new URL(location.href).searchParams.get('view');
  if(detail==='earB'||detail==='earA')selectFit(detail==='earB'?'leftEar':'rightEar');
  else if(detail==='seatL'||detail==='seatH')operateFit('fitView',detail)
 }
}
function problem(s){
 valid=false;error=s;state('待调整','error');pending(s,true);buttons();numbers();
 if(document.activeElement?.closest('#form')==null)renderForm()
}
function schedule(ms=220){
 valid=false;error='';rev++;queued=false;clearTimeout(timer);state('计算中','busy');buttons();view.request();
 if(!b)return;
 if(chosen()?.kind==='rib'&&chosen().path.length===1){pending('再点一处内壁，建立筋线');return}
 pending('草图 · 正在更新实体');
 timer=setTimeout(()=>{queued=true;calculate()},ms)
}
function calculate(){
 if(!queued||running||!ready)return;
 queued=false;
 try{
  validate(doc,b);for(let t of doc.items)if(t.kind==='plate'&&!t.glyphs)t.glyphs=glyphs(t);
  running=true;worker.postMessage({type:'run',doc,id:rev})
 }catch(e){problem(e.message)}
}
function updateView(){
 if(!b)return;
 view.tint(shield);
 view.show(shield?view.base:compare?(snap?.mesh||view.base):mesh||view.base);view.request()
}
function sampleButton(){
 const x=$('[data-act="trial"]');if(x)x.disabled=!valid||sampling||compare||shield
}
function buttons(){
 sampleButton();
 for(const a of ['save','poster','export','undo','redo','restoreSnap','snap']){
  const e=$('[data-act="'+a+'"]');if(!e)continue;
  e.disabled=!b||(mode==='batch'&&['save','export','poster','snap','restoreSnap'].includes(a))||(!valid&&['export','snap'].includes(a))||(a==='undo'&&!undo.length)||(a==='redo'&&!redo.length)||(a==='restoreSnap'&&!snap)
 }
 $('#compareLabel').textContent=snap?'对照版':'原件';
 for(const a of ['protected','showCompare','clean'])$('[data-act="'+a+'"]').classList.toggle('active',a==='protected'?shield:a==='showCompare'?compare:clean);
 all('#tools button').forEach(btn=>btn.classList.toggle('active',atMount(sel)?btn.dataset.act==='mount:open':btn.dataset.act==='tool:'+mode));
 const hints={pick:'左键旋转　·　右键平移　·　滚轮缩放',hole:'点击壳面放置孔心　·　Esc 退出',rib:'点击内壁落点　·　Enter 完成筋线',fit:'点选装配部位　·　仅修改提案',window:'请点击确认安全的内壁区域',block:'点击放置禁开区',note:'点击任意位置添加标注',plate:'点击内壁放置字牌'};
 $('[data-act="map"]').disabled=!!b&&b.key==='custom';
 $('#hint').textContent=mode==='batch'?'拖框选孔 · 单击增减 · Shift 累加 · Esc 取消':compare?'正在查看'+(snap?'对照版':'只读原件')+' · 再按一次返回':shield?'橙色为原件锁定区 · 再点保护区返回':view.flat?'展开示意 · 橙色锁定 · 右键平移 · 滚轮缩放':hints[mode];
 if(atMount(sel)&&!compare&&!shield&&!view.flat)$('#hint').textContent=editable()?'拖动彩色圆点修改 · 空格对照 · H 隐藏引导':'装配已锁定 · 右侧解锁当前部位 · 空格看原件';
 $('#view').style.cursor=mode==='pick'?'grab':'crosshair'
}
function renderForm(){
 if(!b)return;
 const q=$('#form'),scroll=q.scrollTop,t=chosen();
 if(t?.kind==='rib')index=G.clamp(index,0,t.path.length-1);
 let dropped=stats?.skipped?.filter(r=>r.id===sel)||[];
 q.innerHTML=atMount(sel)?mountPanel(b,doc,sel,permit,error,stats):mode==='batch'?batchPanel(view.batch):panel({b,doc,sel,index,mode,stats,error,openings:dropped.length?'<div class="blocked">'+dropped.length+' 个未切割 · '+esc(dropped[0].why)+'</div>':''});
 if($('#mountBlock'))$('#mountBlock').innerHTML=mountBlock(b,doc);
 q.scrollTop=scroll;sampleButton();drawIcons()
}
function renderFitTree(){
 const f=$('#fitTree');if(f)f.innerHTML=mountTree(b,doc,sel,permit,open.fits)
}
function render(){
 if(!b)return;
 const nav=$('#tree'),scroll=nav.scrollTop;
 nav.innerHTML=tree(b,doc,sel,open);renderFitTree();
 nav.scrollTop=scroll;buttons();renderForm();numbers();view.request();
}
function numbers(){
 const p=$('#numbers');
 if(!b||!stats){p.innerHTML='<span class="note">正在核对原始三角面和体积…</span>';return}
 const s=stats,w=s.volume*doc.rules.density,delta=(s.volume/s.start-1)*100;
 const metric=(text,n,unit)=>'<div class="metric">'+text+'<b>'+n+'<em> '+unit+'</em></b></div>';
 p.innerHTML=metric(valid?'实心估重':'上次有效估重',w.toFixed(1),'g')+metric('净体积',s.volume.toFixed(2),'cm³')+metric('相对原件',(delta>0?'+':'')+delta.toFixed(delta!==0&&Math.abs(delta)<.005?4:2),'%')+metric('加筋体积','+'+s.ribs.toFixed(2),'cm³')+metric('切孔体积',s.holes.toFixed(2),'cm³')+metric('基壁采样最薄',Number.isFinite(s.thin)?s.thin.toFixed(2):'—','mm')+metric('贯通数',s.genus,'')+
 '<button data-act="reportView" class="pass '+(valid?'':'bad')+'">'+ic(valid?'circle-check':'circle-alert')+(valid?'单体闭合 · 保护面一致':error?'检查未通过':'计算中')+'</button>';
 drawIcons()
}
function snapshot(){return {doc:clone(doc),sel,index}}
function record(){undo.push(snapshot());if(undo.length>60)undo.shift();redo=[];compare=shield=clean=false;updateView()}
function restore(x){
 permit='';doc=clone(x.doc);sel=x.sel;$('#models').value=modelChoice();index=x.index;mode='pick';compare=shield=clean=false;
 render();updateView();schedule(0)
}
function change(fn){record();fn();render();schedule()}
function choose(k,keepTool=false){
 if(k!==sel)permit='';
 if(atMount(sel)&&!atMount(k))view.preset('inner');
 if(k!==sel&&chosen()?.kind==='rib'&&chosen().path.length<2){doc.items=doc.items.filter(t=>t.id!==sel);sel='home';schedule(0)}
 sel=k;index=0;compare=clean=false;shield=k==='guard';
 if(!keepTool)mode='pick';hover='';$('#form').scrollTop=0;
 if(chooseWasMobile()){$('#left').classList.remove('show');$('#right').classList.add('show')}
 render();updateView()
}
function chooseWasMobile(){return innerWidth<=1000}
function insert(t,tool='pick'){
 permit='';
 t.id=id();t.name=t.name||types[t.kind]+' '+(doc.items.filter(r=>r.kind===t.kind).length+1);open.new=true;
 doc.items.push(t);mode=tool;sel=t.id;index=0;$('#form').scrollTop=0;
 if(chooseWasMobile()&&tool==='pick')$('#right').classList.add('show')
}
function setTool(k){
 if(atMount(sel)&&k!=='pick'&&k!=='batch'&&!view.flat)view.preset('inner');permit='';
 if(b.key==='custom'&&!b.plane&&!['window','pick','fit','note'].includes(k)){toast('请先指定安全工作面');k='window'}
 if(chosen()?.kind==='rib'&&chosen().path.length<2){doc.items=doc.items.filter(t=>t.id!==sel);schedule(0)}
 sel='home';mode=k;hover='';clean=compare=shield=false;
 all('aside').forEach(e=>e.classList.remove('show'));render();updateView()
}
function cameraData(){return {flat:!!view.flat,shift:view.shift,mapZoom:view.mapZoom,p:view.camera.position.toArray(),up:view.camera.up.toArray(),target:view.controls.target.toArray(),near:view.camera.near,far:view.camera.far,zoom:view.camera.zoom}}
function restoreCamera(c){
 if(![c.p,c.up,c.target].every(p=>Array.isArray(p)&&p.length===3&&p.every(q=>Number.isFinite(q)&&Math.abs(q)<20000))||!(c.zoom>=.2&&c.zoom<=40))return;
 if(c.flat&&b.key!=='custom'&&Array.isArray(c.shift)&&c.shift.length===2&&c.shift.every(x=>Number.isFinite(x)&&Math.abs(x)<100000)&&Number.isFinite(c.mapZoom)){
  view.shift=[...c.shift];view.mapZoom=G.clamp(c.mapZoom,.65,10);view.toggleMap(true);buttons()
 }
 view.camera.position.fromArray(c.p);view.camera.up.fromArray(c.up);view.camera.zoom=c.zoom;view.camera.near=Number.isFinite(c.near)&&c.near>=.1&&c.near<775?c.near:.1;view.camera.far=Number.isFinite(c.far)&&c.far>view.camera.near&&c.far<=4200?c.far:4200;view.camera.updateProjectionMatrix();view.controls.target.fromArray(c.target);view.controls.update();view.request()
}
function loadDoc(x){
 if(x?.schema!=='longtail-design/1')throw Error('请选择本工具导出的方案 JSON');
 if(x.model==='custom'&&x.sha!==b.sha){pendingDoc=x;dialog('需要原始 STL','<p>此方案配套的是本地导入模型，指纹 '+esc(String(x.sha).slice(0,16))+'。请选取相同的原始 STL。</p>','选择原件',()=>openFile(true));return}
 if(x.model==='custom')activate(b,x);
 else if(Object.hasOwn(known,x.model))load(x.model,x);
 else throw Error('不支持的模型代号')
}
function openFile(stlOnly=false){let f=$('#file');f.accept=stlOnly?'.stl':'.stl,.json';f.value='';f.click()}
$('#file').onchange=async e=>{
 try{
  const file=e.target.files[0];if(!file)return;
  if(file.name.toLowerCase().endsWith('.json')){
   if(file.size>6e6)throw Error('方案文件过大');loadDoc(JSON.parse(await file.text()));return
  }
  if(file.size>128*1024*1024)throw Error('请选择不超过 128 MB 的 STL');
  const buf=await file.arrayBuffer(),sha=await hash(buf),k=Object.keys(known).find(k=>known[k]===sha);
  if(pendingDoc&&pendingDoc.sha!==sha){pendingDoc=null;throw Error('指纹不匹配，原件未切换')}
  if(Object.hasOwn(revisionHashes,sha)){const [version,variant]=revisionHashes[sha];await load('hy',{sha:known.hy,doc:revisionDoc(version,variant)});toast('已识别河妖 v'+version.split('').join('.')+' · 装配参数已锁定');return}
  if(k){await load(k);toast('识别为 '+G.names[k]+' 原始件，已关联可编辑特征');return}
  const w=new Worker(new URL('./worker.js?v=14',import.meta.url),{type:'module'});
  pending('正在检查 STL…');
  w.onmessage=e=>{
   let r=e.data;if(r.type==='phase'){pending(r.s+'…');return}
   w.terminate();pending('');
   try{if(r.type==='custom')activate(r.b,pendingDoc);else toast(r.s,6000)}catch(e){toast(e.message)}
   pendingDoc=null
  };
  w.onerror=()=>{pending('');toast('STL 读取失败，原件未切换');w.terminate()};
  w.postMessage({type:'import',file:buf,sha},[buf])
 }catch(e){toast(e.message)}
};
function selectFit(k,safe=false){
 const keys=fitKeys(b);
 if(!keys.length){toast('通用 STL 缺少装配基准，请使用“提案”记录建议');return}
 if(k==='open')k=keys.includes(lastFit)?lastFit:keys[0];
 if(!keys.includes(k))return;
 safe=safe&&isSlot(k);lastFit=k;open.fits=true;
 const s='mount:'+k+(safe?':safe':'');
 choose(s);fitPose='iso';
 mountCamera(view,b,k,activePart(b,doc.mount,k),fitPose,safe);
 buttons();$('#tree .hardware .active')?.scrollIntoView({block:'nearest'});
}
function applyFit(values){
 if(!editable())return;
 const k=atMount(sel),safe=sel.endsWith(':safe');
 if(!Object.keys(values).every(a=>['safe','land'].includes(a)===safe))return;
 const t={...activePart(b,doc.mount,k),...values};
 if(isDifferent(b,k,t))doc.mount[k]=t;else delete doc.mount[k];
 const drawing=$('#hardwareDiagram');
 if(drawing)drawing.innerHTML=partDrawing(b,k,t,safe);
 if(isSlot(k)&&$('#pitchReadout')){
  const other=k.slice(0,-1)+(k.endsWith('1')?'0':'1'),q=activePart(b,doc.mount,other);
  $('#pitchReadout').textContent=Math.hypot(station(k)+t.u-station(other)-q.u,t.v-q.v).toFixed(2)
 }
 for(let a of Object.keys(values))all('#form [data-part="'+a+'"]').forEach(e=>{if(e!==document.activeElement||e.type==='range')e.value=values[a]});
 schedule(240)
}
function operateFit(action,key){
 const k=atMount(sel);if(!k)return;
 const p=activePart(b,doc.mount,k),safe=sel.endsWith(':safe');
 if(action==='fitView'){
  fitPose=key;compare=shield=clean=false;mountCamera(view,b,k,p,key,safe);buttons();updateView();return
 }
 if(action==='togglePermit'){
  permit=editable()?'':sel.slice(6);
  compare=shield=clean=false;
  render();updateView();
  toast(permit?'仅解锁 '+fitTitle[k]+(safe?' · 安全区':''):'已锁回，保留当前参数');return
 }
 if(!editable())return;
 let values;
 if(action==='shoulder'&&!safe&&b.key==='hy'&&k==='tongue'&&['hardL','hardH'].includes(key)){
  values={[key]:!p[key]};
  const pose=key==='hardL'?'seatL':'seatH';
  if(fitPose!==pose){fitPose=pose;mountCamera(view,b,k,p,pose,false);clean=compare=shield=false;updateView()}
 }
 if(action==='edge'&&!safe&&edgeFlags[kindOf(k)].includes(key))values={[key]:!p[key]};
 if(action==='resetPart')values=resetFields(b,doc,k,safe);
 if(action==='fitPreset'&&!safe)values=settingsFor(k,key,p);
 if(values){record();applyFit(values);render()}
}
let changingFit='';
$('#form').addEventListener('input',e=>{
 const t=e.target,a=t.dataset.part;
 if(!a||t.disabled||!editable()||t.value===''||!Number.isFinite(+t.value))return;
 let x=G.clamp(+t.value,+t.min,+t.max);
 if(changingFit!==a){record();changingFit=a}
 applyFit({[a]:x})
});
$('#form').addEventListener('change',e=>{
 if(e.target.id==='partChoice'){selectFit(e.target.value);return}
 if(!e.target.dataset.part||!editable())return;
 const k=atMount(sel),t=activePart(b,doc.mount,k);
 e.target.value=t[e.target.dataset.part];changingFit='';renderFitTree();drawIcons();
 if(e.target.dataset.part==='safe'&&t.safe>10)mountCamera(view,b,k,t,fitPose,true);
});
$('#form').addEventListener('focusout',e=>{
 changingFit='';
 if(e.target.dataset.part&&atMount(sel))e.target.value=activePart(b,doc.mount,atMount(sel))[e.target.dataset.part]
});
function doAction(a){
 if(a==='close')return $('#dialog').close();
 if(a==='help')return dialog('从一条筋开始','<p>① 在左侧选择原筋，点「编辑筋线」。拖动圆点改变走向，双击线段加点。用「画筋」在内壁连续落点，按 Enter 完成。</p><p>② 点击已有孔修改，或在概览里点「框选原孔」调整一片区域。点「开孔」设置孔径、边长与阵列。Shift 点击可屏蔽阵列中的单孔。字牌需要在平缓内壁留出整块实面。</p><p>③ 右上角滑杆设置孔隙、留边和材料。橙色表示原件锁定区。点「装配精修」选择锁舌、耳后或锁孔，点解锁后可以直接改实体。锁孔的「安全区」另行解锁。切换部位会锁回。旧的「提案」工具只绘制方案图。</p><p>④ 保存方案包含可编辑参数与字形，不包含本地原始 STL。按住空格看原件，H 隐藏引导，F 居中。正式打印前请用切片软件复核并先试印。</p>');
 if(!b)return;
 let [what,k,...more]=a.split(':'),t=chosen();
 if(a==='startBatch'&&b.key!=='custom'){
  view.batch=newBatch(b,doc);
  if(!view.batch.free.length)return toast('没有未修改的原孔，请先还原原孔');
  view.toggleMap(true);showAll=false;$('#form').scrollTop=0;setTool('batch');return
 }
 if(mode==='batch'&&what==='batch'){
  const d=view.batch;
  if(k==='close')return setTool('pick');
  if(k==='apply'||k==='fill'){
   if(!d.picked.size)return toast('先在展开图框选一组原孔');
   const items=k==='apply'?batchItems(b,d):[];
   if(doc.items.length+items.length>300)return toast('特征数量超出 300 项，请缩小选区');
   if(k==='apply'&&d.scale===100&&!d.du&&!d.dv&&!d.angle)return toast('请先调整尺寸、位移或旋转');
   change(()=>{
    if(k==='fill')doc.hidden.push(...[...d.picked].map(i=>'h:'+i));
    else {doc.items.push(...items);open.new=true}
    mode='pick';sel=items[0]?.id||'home';index=0;$('#form').scrollTop=0
   });
   toast('已提交 '+d.picked.size+' 个孔，正在复核');return
  }
  batchAction(d,b,k);renderForm();view.request();return
 }
 if(mode==='batch'&&!['tool','select','fold','treeDrawer','formDrawer','fit','undo','redo','reset','rules','toggleHoles'].includes(what)){
  toast('请先应用或取消框选原孔');return
 }
 if(what==='mount')return selectFit(k,more[0]==='safe');
 if(what==='open278')return confirmChange('载入河妖 v2.7.8',()=>load('hy278'));
 if(what==='open277')return confirmChange('载入河妖 v2.7.7',()=>load('hy277'));
 if(what==='open276')return confirmChange('载入河妖 v2.7.6',()=>load('hy276'));
 if(['togglePermit','fitPreset','fitView','edge','shoulder','resetPart'].includes(what))return operateFit(what,k);
 if(what==='tool')return setTool(k);
 if(what==='anchor'&&b.anchors?.[k]){
  const ref=b.anchors[k];
  change(()=>{let q=Object.assign(fitState(ref.xyz,ref.basis),clone(ref),{anchor:k,name:mountLabels[k]+'提案'});if(b.key==='zh')q.tip=3.5;insert(q)});
  place(view,ref);return
 }
 if(what==='select'){
  choose(a.slice(7));
  if(chosen()?.kind==='fit'&&chosen().anchor&&b.anchors?.[chosen().anchor])place(view,b.anchors[chosen().anchor]);
  return
 }
 if(what==='fold'){open[k]=!open[k];render();return}
 if(['inner','outer','side','tail','fit'].includes(a)){
  if(atMount(sel))choose('home');view.preset(a);buttons();return
 }
 switch(a){
 case 'map':if(atMount(sel)){choose('home');view.preset('inner')}view.toggleMap(!view.flat);buttons();break;
 case 'rules':choose('rules');break;
 case 'window':
  if(doc.items.length)dialog('更换工作面','<p>换面前请先保存当前方案。新工作面会清空已添加的特征。</p>','重新选面',()=>setTool('window'));else setTool('window');break;
 case 'undo':if(undo.length){redo.push(snapshot());restore(undo.pop())}break;
 case 'redo':if(redo.length){undo.push(snapshot());restore(redo.pop())}break;
 case 'save':
  if(doc.items.some(t=>t.kind==='rib'&&t.path.length<2))return toast('先为新筋补上第二个控制点，或按 Esc 取消');
  for(const t of doc.items)if(t.kind==='plate'&&!t.glyphs)t.glyphs=glyphs(t);
  json({schema:'longtail-design/1',model:b.key,sha:b.sha,window:b.window,doc,camera:cameraData()},filename()+'.json');break;
 case 'import':case 'open':pendingDoc=null;confirmChange('打开其他工程',()=>openFile(a==='import'));break;
 case 'export':if(valid){if(shield||compare){shield=compare=false;buttons();updateView();toast('已返回当前设计，导出当前设计件')}worker.postMessage({type:'export',id:rev})}break;
 case 'trial':{
  if(!atMount(sel)||!valid||compare||shield||sampling)return;
  sampling=true;sampleButton();worker.postMessage({type:'trial',id:rev,part:atMount(sel),settings:activePart(b,doc.mount,atMount(sel))});break
 }
 case 'poster':{
  if(compare||shield){toast('请退出原件 / 保护区视图再导出');break}
  const old=clean;clean=false;view.render();let p=proposal(view,b,doc,stats,valid,label());clean=old;view.request();
  p.toBlob(z=>download(z,filename()+'_修改方案.png'));break
 }
 case 'reportView':case 'report':{
  if(!valid)return toast(error||'请等待最新实体完成');
  const h='<p>'+label()+' · '+stats.faces.toLocaleString()+' 面<br>单一闭合体 · '+stats.genus+' 个贯通结构<br>仍锁定的原始保护面 '+stats.protected.toLocaleString()+' 个，差异 0<br>编辑区自交 0，最小三角面面积 '+stats.areaMin.toExponential(2)+' mm²</p>'+
    '<p>原体积 '+stats.start.toFixed(3)+' cm³<br>局部补面 / 移除 '+stats.patch.toFixed(3)+' cm³<br>开孔 '+stats.holes.toFixed(3)+' cm³　加筋 +'+stats.ribs.toFixed(3)+' cm³<br>字牌净变化 '+stats.plates.toFixed(3)+' cm³</p>'+
    (stats.approved!=null?'<p>装配精修 '+stats.partKeys.map(k=>fitTitle[k]).join('、')+'<br>局部范围涉及保护面 '+stats.approved.toLocaleString()+' 个<br>装配净变化 '+stats.mount.toFixed(4)+' cm³</p>':'')+
    (stats.boreAdjustments?'<p>锁孔切割的最大数值补偿 '+Math.max(...Object.values(stats.boreAdjustments).map(d=>Math.hypot(...d))).toFixed(5)+' mm。孔边留料按孔外两层完整壳面复核。</p>':'')+
    (stats.repair?'<p>已复核接缝。局部换边 '+stats.repair.flips+' 次，新增点微调上限 '+stats.repair.moved.toFixed(5)+' mm。</p>':'')+
    '<p>基壁厚度只在编辑区采样，不能代表全壳最薄处。装配提案和标注不会写入 STL。实心估重不含五金和支撑，打印收缩、贴合和承载须另行验证。</p>';
  dialog('几何复核',h,'导出报告',()=>json({model:label(),sha:b.sha,units:'mm',density:doc.rules.density,mass_g:stats.volume*doc.rules.density,geometry:stats,assembly:doc.mount,protectedDifference:0,checks:'closed, single solid, changed face intersections 0',structuralAnalysis:false,feaInput:{schema:'longtail-fea/1',geometry:'current binary STL',unitLength:'mm',unitDensity:'g/cm3',originalAssemblyFrames:b.anchors||{},loads:[],supports:[],materialElasticity:null,volumeMesh:null,solver:null}},filename()+'_几何复核.json'));break
 }
 case 'snap':if(valid){snap={...snapshot(),mesh,stats};toast('已存为本次对照版，按住空格查看');buttons()}break;
 case 'restoreSnap':if(snap){record();restore(snap)}break;
 case 'protected':shield=!shield;compare=false;buttons();updateView();break;
 case 'showCompare':compare=!compare;shield=false;buttons();updateView();break;
 case 'clean':clean=!clean;buttons();view.request();break;
 case 'treeDrawer':case 'formDrawer':{
  let left=a==='treeDrawer';$(left?'#right':'#left').classList.remove('show');$(left?'#left':'#right').classList.toggle('show');break
 }
 case 'reset':change(()=>{permit='';doc=revisionData(doc)?revisionDoc(doc.revision):fresh();view.preset('inner');mode='pick';sel='home';showAll=false});break;
 case 'light':change(()=>{
   doc={...fresh(),mount:doc.mount,revision:doc.revision};let t=G.fromOriginal(b,['hy','hz'].includes(b.key)?'r:1':'r:0');t.width=Math.round(t.width*.64*10)/10;t.height=1.6;t.top=72;t.name='主筋 · 收窄试算';insert(t);index=4;view.preset('inner');
  });break;
 case 'example':change(()=>{permit='';doc={...example(b),mount:doc.mount,revision:doc.revision};open.new=true;sel=doc.items[0].id;index=4;mode='pick';view.preset('inner')});break;
 case 'toggleHoles':showAll=!showAll;open.h=showAll;render();break;
 case 'hideAll':{
  const restoreAll=b.holes.every((_,i)=>doc.hidden.includes('h:'+i));
  dialog(restoreAll?'还原所有原孔':'封闭所有原孔','<p>将'+(restoreAll?'还原原始轻量孔':'拟合 '+b.holes.length+' 处空缺曲面')+'。已有原孔替换项会移除，新增孔阵保留。可撤销。</p>','确定',()=>change(()=>{
   doc.items=doc.items.filter(x=>!x.origin?.startsWith('h:'));
   doc.hidden=doc.hidden.filter(x=>!x.startsWith('h:'));if(!restoreAll)doc.hidden.push(...b.holes.map((_,i)=>'h:'+i));sel='home';showAll=false;
  }));break
 }
 case 'convert':case 'originalToggle':{
  let k=sel;
  change(()=>{
   let old=doc.items.find(r=>r.origin===k),hidden=doc.hidden.includes(k);
   doc.items=doc.items.filter(r=>r.origin!==k);doc.hidden=doc.hidden.filter(x=>x!==k);
   if(a==='convert'){
    let q=G.fromOriginal(b,k);q.name=(k[0]==='h'?'轻量孔 '+(+k.slice(2)+1):b.originals[+k.slice(2)].name)+' · 修订';
    insert(q);if(q.path)index=Math.floor(q.path.length/2)
   }else if(!old&&!hidden)doc.hidden.push(k)
  });break
 }
 case 'zoom':{
  const o=t||(sel[0]==='h'?b.holes[+sel.slice(2)]:b.originals[+sel.slice(2)]);
  if(o)view.focus(o.uv||o.path[index]||o.path[0],o.path&&!o.uv?2.1:4);break
 }
 case 'duplicate':case 'mirror':
  if(!t)break;
  change(()=>{
   let q=clone(t);delete q.origin;
   const point=([x,y])=>a==='mirror'?[-x,y]:[x+12,y+6];
   if(q.path)q.path=q.path.map(point);if(q.uv)q.uv=point(q.uv);
   if(q.xyz){q.xyz[0]=a==='mirror'?-q.xyz[0]:q.xyz[0]+12}
   if(a==='mirror'){
    if(q.angle)q.angle=-q.angle;
    if(q.profile)q.profile=q.profile.map(([x,y])=>[-x,y]).reverse();
    if(q.basis){q.basis=q.basis.map(([x,y,z])=>[-x,y,z]);q.basis[0]=G.mul(q.basis[0],-1);q.dx=-q.dx}
   }
   q.name=t.name+(a==='mirror'?' · 镜像':' · 副本');insert(q)
  });break;
 case 'visibility':if(t)change(()=>t.off=!t.off);break;
 case 'delete':if(t)change(()=>{doc.items=doc.items.filter(x=>x.id!==sel);mode='pick';sel='home'});break;
 case 'continue':
  if(!t)break;
  if(mode==='rib'&&t.path.length<2)return toast('需要至少两个控制点');
  mode=mode==='rib'?'pick':'rib';render();break;
 case 'prevPoint':case 'nextPoint':if(t?.path){index=(index+t.path.length+(a==='nextPoint'?1:-1))%t.path.length;render()}break;
 case 'dropPoint':if(t?.path?.length>2)change(()=>t.path.splice(index,1));else toast('至少保留两个点');break;
 case 'engrave':case 'emboss':change(()=>t.engrave=a==='engrave');break;
 case 'split':{
  if(!valid)return toast('请先完成阵列复核');
  let list=assess(b,doc).holes.filter(q=>q.g.id===sel);if(!list.length)return toast('没有可拆分的有效孔');
  if(doc.items.length+list.length-1>300)return toast('拆分会超过 300 项，请先减少行列');
  if(list.some(({t})=>t.size<3||t.size>45))return toast('拆分后单孔尺寸需在 3 至 45 mm 之间，请减小渐变');
  change(()=>{doc.items=doc.items.filter(r=>r.id!==sel);list.forEach(({t:x},j)=>{
   let q={...x,rows:1,cols:1,flip:false,stagger:false,skip:[],grad:0,name:t.name+' · '+(j+1)};
   delete q.poly;if(j)delete q.origin;q.angle=((q.angle+540)%360)-180;insert(q)
  })});break
 }
 }
}
$('#tools').innerHTML=toolButtons().replace('<button data-act="tool:note"',action('mount:open','装配精修','component','')+'<button data-act="tool:note"');drawIcons();
document.addEventListener('click',e=>{let a=e.target.closest('[data-act]')?.dataset.act;if(a)try{doAction(a)}catch(err){toast(err.message)}});
$('#models').onchange=e=>{
 let value=e.target.value;if(value===modelChoice())return;
 if(b)e.target.value=modelChoice();confirmChange('切换基准模型',()=>load(value))
};
let editing='';
$('#form').addEventListener('input',e=>{
 const target=e.target,key=target.dataset.key;if(!key)return;
 const t=chosen()||doc.rules,kind=target.type;
 let x=kind==='checkbox'?target.checked:target.value;
 if(['range','number'].includes(kind)){
  if(x===''||!Number.isFinite(+x))return;
  x=G.clamp(+x,+target.min,+target.max);
  all('#form [data-key="'+key+'"]').forEach(r=>{if(r!==target)r.value=x})
 }
 if(mode==='batch'){view.batch[key]=x;view.request();return}
 if(editing!==key){record();editing=key}
 if(key.startsWith('uv'))t.uv[+key[2]]=x;
 else if(key.startsWith('pt'))t.path[index][+key[2]]=x;
 else t[key]=x;
 if(['font','text','size','bold','tracking'].includes(key)&&t.kind==='plate'){delete t.glyphs;try{t.glyphs=glyphs(t)}catch{}}
 if(['cols','rows'].includes(key))t.skip=[];
 if(key==='name'){$('#tree').innerHTML=tree(b,doc,sel,open);renderFitTree();drawIcons()}
 if(t.kind==='fit'&&$('#drawing'))$('#drawing').innerHTML=fitDiagram(t);
 if(t.kind==='fit'&&key!=='safe'&&key!=='name'){buttons();view.request();return}
 if(['density','name','memo','radius'].includes(key)){buttons();numbers();view.request();return}
 schedule(320)
});
$('#form').addEventListener('change',e=>{
 const key=e.target.dataset.key;editing='';
 if(!key)return;
 if(e.target.type==='number')e.target.value=G.clamp(+e.target.value,+e.target.min,+e.target.max);
 if(['part','shape','cols','rows','font'].includes(key))renderForm()
});
$('#form').addEventListener('focusout',()=>editing='');
window.addEventListener('keydown',e=>{
 if($('#dialog').open||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;
 const k=e.key.toLowerCase(),cmd=e.ctrlKey||e.metaKey;
 const name=cmd?({s:'save',o:'open',z:e.shiftKey?'redo':'undo',y:'redo',d:'duplicate'})[k]:({f:'fit',h:'clean',escape:'tool:pick',delete:'delete',enter:mode==='rib'?'continue':''})[k];
 if(name){e.preventDefault();doAction(name)}
 if(e.code==='Space'&&mode==='batch'){e.preventDefault();return}
 if(e.code==='Space'&&!e.repeat){e.preventDefault();compare=true;shield=false;buttons();updateView()}
});
window.addEventListener('keyup',e=>{if(e.code==='Space'&&compare){compare=false;buttons();updateView()}});
const canvas=$('#view');
const near=(a,p,threshold=11)=>a?.find(x=>G.dist(x.pt,p)<threshold);
function findOriginal(u){
 const gone=new Set([...doc.hidden,...doc.items.filter(t=>!t.off).map(t=>t.origin)]);
 for(let i=0;i<b.holes.length;i++){
  const r=b.holes[i];
  if(!gone.has('h:'+i)&&G.dist(r.uv,u)<28&&G.polyDist(u,r.path)<1.75)return 'h:'+i
 }
 for(let i=0;i<b.originals.length;i++)if(!gone.has('r:'+i)&&G.inside(u,b.originals[i].edge))return 'r:'+i;
 return 'home'
}
function hitItem(p,e){
 const target=near(view.targets,p,e.shiftKey?22:12);
 if(target&&e.shiftKey&&target.part!=null){
  const t=doc.items.find(t=>t.id===target.id);if(t.cols*t.rows===1)return;
  change(()=>{t.skip=t.skip.includes(target.part)?t.skip.filter(j=>j!==target.part):[...t.skip,target.part]});return
 }
 if(target&&mode==='pick'&&doc.items.some(t=>t.id===target.id)){if(target.id!==sel)choose(target.id);return}
 const hit=view.pick(p);
 if(!hit){if(mode==='pick')choose('home');else toast('请点在壳体上');return}
 const u=hit.uv.map(a=>Math.round(a*100)/100);
 if(mode==='window'){
  if(!hit.normal)return toast('请选择有实体的内壁');
  const m=windowAt(b,hit.xyz,hit.normal,doc.rules.radius),cam=cameraData();activate(m);doc.rules.radius=m.window.radius;restoreCamera(cam);toast('已标记工作面，圈外保留原始几何');return
 }
 if(mode==='pick'){
  if(chosen()?.kind==='rib'&&chosen().path.slice(1).some((a,j)=>G.segment(u,chosen().path[j],a)<6))return;
  const hardware=!view.flat&&locateMount(b,hit.xyz);
  if(hardware){if(atMount(sel)!==hardware)selectFit(hardware);return}
  if(atMount(sel))return;
  const found=findOriginal(u);
  choose(found);return
 }
 if(mode==='fit'||mode==='note'){
  if(!hit.xyz)return toast('请在原始表面选择基准点');
  const r={kind:mode,xyz:hit.xyz,memo:''};
  if(mode==='fit'){
   let z=hit.normal?G.mul(hit.normal,G.dot(hit.normal,G.minus(hit.xyz,b.center))>0?-1:1):G.mul(G.dir(u),-1),a=G.unit(G.cross(Math.abs(z[1])<.91?[0,1,0]:[1,0,0],z)),v=G.cross(a,z);
   if(Math.abs(hit.xyz[0])>90){a=G.unit(G.cross(z,[0,0,1]));v=G.cross(a,z)}
   Object.assign(r,fitState(hit.xyz,[a,v,z]))
  }
  change(()=>insert(r));return
 }
 if(G.sample(b,u)[3]<2.87&&mode!=='block')return toast('该处已保护，无法在此落点');
 change(()=>{
  if(mode==='rib'){
   let t=chosen();
   if(!t?.path)insert(G.rib([u]),'rib');
   else if(G.dist(t.path.at(-1),u)>1){t.path.push(u);index=t.path.length-1}
  }else if(mode==='hole')insert(G.hole(u));
  else if(mode==='plate')insert(G.plate(u));
  else if(mode==='block')insert({kind:'block',uv:u,w:24,h:20,round:4,angle:0});
 });
}
let press=null;
canvas.addEventListener('pointerdown',e=>{
 if(!b||e.button!==0)return;
 all('aside').forEach(x=>x.classList.remove('show'));
 const p=view.local(e);press=p;
 if(mode==='batch'){
  e.stopImmediatePropagation();canvas.setPointerCapture(e.pointerId);
  view.batch.box={a:p,z:p,add:e.shiftKey};view.request();return
 }
 const knob=near(view.handles,p);
 if(knob&&knob.id===sel&&!compare&&!shield&&!e.shiftKey){
  e.stopImmediatePropagation();canvas.setPointerCapture(e.pointerId);view.controls.enabled=false;
  drag={...knob,moved:false};if(knob.i>=0)index=knob.i;view.request()
 }
},true);
canvas.addEventListener('pointermove',e=>{
 if(mode==='batch'&&view.batch.box){view.batch.box.z=view.local(e);view.request();return}
 if(!drag||!b)return;
 const p=view.local(e);if(!drag.moved&&G.dist(p,press)<3)return;
 if(drag.part){if(!editable()||drag.part!==atMount(sel))return; if(!drag.moved){record();drag.moved=true}applyFit(dragFit(drag,G.minus(p,press)));return}
 const hit=view.pick(p);if(!hit)return;
 if(!drag.moved){record();drag.moved=true}
 const t=chosen(),u=hit.uv.map(x=>Math.round(x*100)/100);
 if(drag.i<0)t.uv=u;else t.path[index]=u;
 for(let i=0;i<2;i++){let input=$('[data-key="'+(drag.i<0?'uv':'pt')+i+'"]');if(input)input.value=u[i]}
 schedule(320)
});
canvas.addEventListener('pointerup',e=>{
 const p=view.local(e);
 if(mode==='batch'&&view.batch.box){
  view.batch.box.z=p;finishBox(view,b,view.batch);press=null;renderForm();view.request();
  if(chooseWasMobile())$('#right').classList.add('show');
  return
 }
 if(drag){view.controls.enabled=!view.flat;if(drag.moved)schedule(40);drag=null;press=null;renderFitTree();renderForm();return}
 if(press&&G.dist(p,press)<4&&e.button===0&&!shield&&!compare){try{hitItem(p,e)}catch(err){toast(err.message)}}
 press=null
});
canvas.addEventListener('pointercancel',()=>{if(view.batch)view.batch.box=null;press=drag=null;view.controls.enabled=!view.flat});
canvas.addEventListener('dblclick',e=>{
 const t=chosen();if(!t?.path||mode!=='pick')return;
 const p=view.local(e),q=view.pick(p);if(!q)return;
 const scores=t.path.slice(1).map((x,i)=>G.segment(q.uv,t.path[i],x));let j=scores.indexOf(Math.min(...scores));
 if(scores[j]<6&&G.dist(q.uv,t.path[j])>.9&&G.dist(q.uv,t.path[j+1])>.9)change(()=>{t.path.splice(j+1,0,q.uv);index=j+1})
});
$('#tree').onpointerover=e=>{
 const a=e.target.closest('button')?.dataset.act||'';
 hover=/^select:[hr]:/.test(a)?a.slice(7):'';view.request()
};
$('#tree').onpointerleave=()=>{hover='';view.request()};
const key=new URL(location.href).searchParams.get('model');
const openKey=(()=>{const rev=new URL(location.href).searchParams.get('rev');
 if(!key)return 'hy278';
 if(key==='hy276'||key==='hy277'||key==='hy278')return key;
 if(key==='hy'&&['276','277','278'].includes(rev))return 'hy'+rev;
 return Object.hasOwn(known,key)?key:'hy278'
})();
load(openKey);
