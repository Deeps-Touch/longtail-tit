import {lighting} from '../lighting.js?v=1711';
import {mount} from '../scene.js?v=1711';
import {loadMesh} from '../print/geometry.js?v=hy278r1';
import {heat,palette} from './heat.js?v=69';
import {Vector3} from 'three';

const $=id=>document.getElementById(id), all=q=>[...document.querySelectorAll(q)];
const params=new URLSearchParams(location.search), prefix='hoyo-backshell-';
const zl=params.get('model')==='zhuoliang';
const pieces={v12:'v1-back',v14:'v1-light',v16:'v2-back',v17:'v2-light',v18:'v2-balance',v20:'v3-back',v21:'v4-back',v22:'v5-back',v23:'v5-back',v24:'v6-back',v25:'v7-back',v26:'v8-back',v27:'v9-back',v28:'v10-back',v29:'v11-back',v30:'v12-back',v31:'v13-back',v32:'v14-back',v33:'v15-back',v34:'v16-back'};
const wall={v12:'3.50',v14:'3.15',v16:'3.50',v17:'3.15',v18:'3.30',v20:'3.50',v21:'3.50',v22:'3.50',v23:'3.50',v24:'2.00',v25:'2.38',v26:'2.14',v27:'3.50',v28:'3.50',v29:'3.50',v30:'3.50'};
const short={v10:'实拍',v11:'装配',v12:'原厚',v13:'试条',v14:'轻量',v15:'十二组',v16:'原厚',v17:'轻量',v18:'均衡',v19:'装配',v20:'凹刻',v21:'笔画精修',v22:'字形精修',v23:'四槽裸壳',v24:'超轻版',v25:'锋翼',v26:'锋翼R',v27:'原版｜锁扣修复',v28:'锁舌直边',v29:'锁舌双阶',v30:'锁舌内退',v31:'舌背及窄棱精修',v32:'实物贴合试装',v33:'舌根硬直角',v34:'双侧耳后'};
const zshort={back:'尾弧与加强筋精修',v1710:'尾尖与锁座精修',v179:'锁扣修复',v16:'修边四槽',solid:'修边无槽',strip:'修边装配带',v14:'中筋四槽',v13:'中筋无槽',v14b:'中筋装配带',v12:'初版四槽',v11:'初版无槽',v10b:'初版试条',scan3:'全 RAW 高斯',scan2:'优化高斯',scan:'实拍高斯'};
const zversion={back:'v1.7.11',v1710:'v1.7.10',v179:'v1.7.9',v16:'v1.6',solid:'v1.5',strip:'v1.6b',v14:'v1.4',v13:'v1.3',v14b:'v1.4b',v12:'v1.2',v11:'v1.1',v10b:'v1.0b',scan3:'v1.0d',scan2:'v1.0c',scan:'v1.0'};
const inspect=k=>'../inspect/?model='+(zl?'zhuoliang':'hoyo')+'&variant='+k;
const fmt=k=>zl?zversion[k]:k==='v34'?'v2.7.8':k==='v33'?'v2.7.7':k==='v32'?'v2.7.6':k==='v31'?'v2.7.5':k==='v30'?'v2.7.4':k==='v29'?'v2.7.3':k==='v28'?'v2.7.2':k==='v27'?'v2.7.1':k.slice(0,2)+'.'+k[2], num=(v,n=2)=>v.toFixed(n), signed=v=>v===0?'0.00':(v>0?'+':'−')+(Math.abs(v)<.0005?'<0.001':num(Math.abs(v),Math.abs(v)<.01?3:2));
const pressed=(el,state)=>el.setAttribute('aria-pressed',String(state));
const presets=zl?[
 ['整体',[.26,-.41,-.244],[0,0,.096]],['内腔',[0,.025,.751],[0,-.007,.096]],['外壁',[.01,-.05,-.472],[0,0,.096]],
 ['中筋',[.032,.035,.326],[0,0,.046]],['左扣',[-.238,-.058,.184],[-.119,-.014,.145]],
 ['右扣',[.238,-.058,.184],[.119,-.014,.145]],['筒耳',[.04,-.263,.205],[0,-.144,.15]],['左尾弧',[.092,-.059,.276],[-.075,.098,.171]],['右尾弧',[-.092,-.059,.276],[.075,.098,.171]]
]:[
 ['整体',[.3216,.2211,.62444]],['内腔',[0,0,.662]],['外壁',[-.2814,.1876,-.62176]],
 ['壳顶',[0,.03,-.37],[0,0,-.145]],['字牌',[.000276,-.0265,.0435],[.000276,-.134848,.021662]],
 ['锁座',[-.241,-.043,.126],[-.108,0,.048]],['凸台',[.009,-.028,.061],[0,.132,.016]],['左舌根',[-.056,.063,.108],[-.024,.133,.052]],['右舌根',[.056,.063,.108],[.024,.133,.052]],['锁舌全貌',[0,-.055,.117],[0,.135,.056]],["左台阶", [-0.06, 0.08, 0.1], [-0.039, 0.132, 0.051]],["右台阶", [0.06, 0.08, 0.1], [0.039, 0.132, 0.051]],["台阶近看", [-0.046, 0.101, 0.083], [-0.03, 0.133, 0.051]],["左孔缘", [-0.022, 0.066, 0.008], [-0.039, 0.134, -0.01]],["右孔缘", [0.022, 0.066, 0.008], [0.039, 0.134, -0.012]],["舌顶弧线", [0, 0.042, 0.087], [0, 0.128, 0.066]],["装入方向", [-9.6e-05, 0.055795, 0.208729], [-7.4e-05, 0.134778, 0.055937]],["前脸贴合面", [-0.046, 0.097, 0.122], [-0.031, 0.135, 0.054]],["锁舌侧看", [-0.094, 0.111, 0.074], [-0.017, 0.131, 0.061]],["右侧凸棱", [0.049654, 0.076483, 0.050575], [0.039906, 0.132424, 0.051348]],["左侧凸棱", [-0.050344, 0.07693, 0.050792], [-0.040093, 0.132782, 0.051522]],["沿舌尖仰看", [-0.000261, 0.03799, 0.169132], [-8.4e-05, 0.132083, 0.056795]],["舌尖厚度", [0, 0.081, 0.147], [0, 0.128, 0.068]]];
if(!zl)presets.push(...[["舌根 −X", [0.027589455, 0.12206719, 0.088066154], [0.023971589, 0.134158138, 0.05491604]], ["舌根 +X", [-0.027709861, 0.122314742, 0.088186174], [-0.024127816, 0.134373459, 0.055020434]]]);
if(!zl)presets.push(...[["双侧耳后", [0, 0.018, 0.325], [0, -0.05, 0.007]], ["B 侧耳后", [0.013, -0.005, 0.115], [0.095, -0.055, 0.02]], ["A 侧耳后", [-0.013, -0.005, 0.115], [-0.095, -0.055, 0.02]]]);
const state={a:zl?'back':'v31',b:zl?'v1710':'v34',mode:'split',sync:true,spin:false,last:0};
let booth,library={},parts={},maps={},peak,guard=false,timer;
const slots=[], poses=[null,null], stage=$('stage'),curtain=$('curtain');
const key=()=>state.a+'-'+state.b;
// v2.3 is a separate presentation of the v2.2 resin mesh. Fetch distances
// using its physical geometry, but preserve both display ids in the URL.
const physical=k=>k==='v23'?'v22':k;
const mapKey=(pair=key())=>pair.split('-').map(physical).join('-');
const fittingsPair=()=>key()==='v22-v23'||key()==='v23-v22';
function showHardware(){
 for(const slot of slots.slice(0,2))slot?.instance?.showFittings?.(fittingsPair()&&slot.id==='v22')
}
const live=i=>slots[i]?.instance;
const current=()=>state.mode==='heat'&&live(2)?2:live(state.last)?state.last:1-state.last;
const pose=obj=>[...obj.camera.position.toArray(),...obj.controls.target.toArray()];
function put(obj,values){
 if(!obj||!values)return;
 guard=true;
 try{obj.camera.position.fromArray(values);obj.controls.target.fromArray(values,3);obj.controls.update();obj.refresh()}finally{guard=false}
}
function message(text){
 clearTimeout(timer);$('toast').textContent=text;$('toast').hidden=false;
 timer=setTimeout(()=>$('toast').hidden=true,3100)
}
function spin(enable){
 if(enable)mark(-1);state.spin=enable;pressed($('spin'),enable);
 slots.forEach((s,i)=>{const obj=s?.instance;if(obj){obj.controls.autoRotate=enable&&(i!==1||!state.sync||!live(0));obj.controls.autoRotateSpeed=.85;obj.refresh()}})
}
function mark(index){stage.classList.remove('focused');all('#presets button').forEach((e,i)=>{pressed(e,i===index);if(index===i)requestAnimationFrame(()=>{const p=e.parentElement;if(!p)return;const r=e.getBoundingClientRect(),s=p.getBoundingClientRect();if(r.left<s.left||r.right>s.right)p.scrollLeft+=r.left-s.left-10})})}
function go(values,index=-1){
 spin(false);mark(index);
 poses[0]=poses[1]=values;slots.forEach(s=>put(s?.instance,values))
}
function preset(i){
 const [,eye,at=[0,0,0]]=presets[i];
 const k=(!zl&&i===25)?Math.max(1,Math.min(2.5,1.16*stage.clientHeight/stage.clientWidth*(state.mode==='split'&&stage.clientWidth>760?2:1))):(zl||i===4||i>=6)&&state.mode!=='split'?Math.max(1,Math.min(1.95,.68*stage.clientHeight/stage.clientWidth)):1;
 go([...eye.map((x,j)=>at[j]+k*(x-at[j])),...at],i)
}
function manual(i){spin(false);mark(-1);if(i!==2)state.last=i}
function attach(slot,i,obj){
 if(!obj||slot.ctrl.signal.aborted){obj?.dispose();return}
 const c=obj.controls;c.enableDamping=false;c.minDistance=.012;c.maxDistance=4;
 slot.instance=obj;showHardware();booth?.update();
 put(obj,state.sync&&i<2&&live(1-i)?pose(live(1-i)):poses[i===2?1:i]);
 c.addEventListener('change',()=>{
  if(guard||slot.ctrl.signal.aborted)return;
  const p=pose(obj);poses[i===2?1:i]=p;
  if(i===2||state.sync){poses[0]=poses[1]=p;if(i<2)put(live(1-i),p)}
 });
 slot.out.textContent='';slot.host.dataset.loaded=slot.id;
 spin(state.spin)
}
function stop(i){
 const s=slots[i];if(!s)return;
 s.ctrl.abort();s.host.replaceChildren();delete s.host.dataset.loaded;s.out.textContent='';slots[i]=null
}
async function distances(dataKey,stat,signal){
 const response=await fetch((zl?'maps/zhuoliang/':['v27-v28','v28-v27','v28-v29','v29-v28','v29-v30','v30-v29','v30-v31','v31-v30','v31-v32','v32-v31','v32-v33','v33-v32','v31-v33','v33-v31','v31-v34','v34-v31','v32-v34','v34-v32','v33-v34','v34-v33'].includes(dataKey)?'maps/':'https://deeps-touch.github.io/splat-atlas/compare/maps/')+dataKey+'.bin?v=1711',{signal});
 if(!response.ok)throw Error('未能下载差异数据');
 const data=await response.arrayBuffer();
 if(data.byteLength!==stat.bytes)throw Error('数据长度不符');
 if(crypto.subtle){
  const sha=await crypto.subtle.digest('SHA-256',data);
  if(Array.from(new Uint8Array(sha),v=>v.toString(16).padStart(2,'0')).join('')!==stat.hash)throw Error('差异校验未通过')
 }
 const raw=await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
 if(raw.byteLength!==stat.n*2)throw Error('顶点数量不符');
 return Float32Array.from(new Uint16Array(raw),v=>v/1000)
}
async function load(i,id){
 if(slots[i]?.id===id)return;
 stop(i);const host=$('host'+i),out=$('panel'+i).querySelector('output'),ctrl=new AbortController(),{signal}=ctrl;
 const slot=slots[i]={id,host,out,ctrl};
 out.textContent=i===2?'核对网格与偏差…':'载入模型…';
 try{
  if(i===2){
   const spec=parts[pieces[state.b]],dataKey=mapKey(id),stat=maps[dataKey];
   const [{P,I},values]=await Promise.all([zl?loadZL(spec,signal):loadMesh({...spec,url:'../print/'+spec.url}),distances(dataKey,stat,signal)]);
   if(signal.aborted)return;
   if(P.length!==3*values.length)throw Error('模型与热图不一致');
   const j=stat.peakVertex*3;peak=(zl?new Vector3(P[j],P[j+1],P[j+2]):new Vector3(-P[j],-P[j+1],P[j+2]+48)).multiplyScalar(.001);
   const obj=await heat(host,{positions:P,indices:I,values,zhuoliang:zl,max:+$('maximum').value,
    onSample:v=>{if(!signal.aborted)$('sample').textContent=v==null?'B → A':num(v,3)+' mm'},
    onManual:()=>manual(i),signal});
   attach(slot,i,obj);$('peak').disabled=false
  }else{
   const item={...library[id],comparing:true,bg:'#223034',fov:40,arc:false,walk:null,sky:null};
   const lite=!!item.lite&&(!zl||item.type==='splat');
   const obj=await mount(host,item,'../'+(lite?item.lite:item.src)+(item.id==='hoyo-backshell-v22'?'?v=64':''),(n,t)=>{
    if(!signal.aborted)out.textContent=t&&n===t?'准备显示…':t?'载入 '+Math.round(n/t*100)+'%':num(n/1e6,1)+' MB'
   },signal,()=>manual(i),lite);
   attach(slot,i,obj)
  }
 }catch(e){
  if(signal.aborted)return;
  console.error(e);out.textContent='载入失败，请检查网络和 WebGL';const retry=document.createElement('button');retry.textContent='重新载入';
  retry.onclick=()=>{stop(i);load(i,id)};out.append(retry)
 }
}
function scale(){
 const m=+$('maximum').value;
 $('marks').innerHTML=[0,1,2,3,4,5].map(j=>'<span>'+(+num(j*m/5,2))+(j===5?'+':'')+'</span>').join('');
 live(2)?.setMax(m)
}
const metric=(caption,value)=>'<div><small>'+caption+'</small><b>'+value+'</b></div>';
function detail(side,k){
 const item=library[k],spec=parts[pieces[k]];
 const el=$('meta'+side);
 el.innerHTML='<div class="row"><span class="tag '+side.toLowerCase()+'">'+side+'</span><span></span>'+
 (k==='v34'||k==='back'?'<span class="pill">★ 推荐</span>':'')+'<a href="'+inspect(k)+'">单独看 ↗</a></div><p></p>';
 el.querySelector('.tag+span').textContent=item.variant;
 el.querySelector('p').textContent=item.description.replace(/^★ 首选(?:试制|还原)。/,'');
 if(spec)el.insertAdjacentHTML('beforeend','<div class="metrics">'+metric('净体积',num(spec.cm3)+' cm³')+ (['v32','v33','v34'].includes(k)?metric('舌根形状',k!=='v32'?'硬直角':'斜面过渡')+metric('舌尖厚度 · 中央 / 两端','4.35 / 2.85 mm'):k==='v31'?metric('舌尖厚度 · 中央 / 两端','4.40 / 3.30 mm'):wall[k]?metric('面板设计薄区',wall[k]+' mm'):metric('三角面数',spec.faces.toLocaleString('zh-CN')))+'</div><p>外包尺寸 '+spec.size.map(v=>num(v,1)).join(' × ')+' mm</p>')
}
function explain(){
 const {a,b,mode}=state,sa=parts[pieces[a]],sb=parts[pieces[b]],stat=maps[mapKey()];
 const scanned=[a,b].some(k=>library[k].type==='splat');
 detail('A',a);detail('B',b);
 let info='';
 if(zl){
  info='<div class="row">B 相对 A 的变化</div>';
  if(scanned)info+='<p>高斯保留实拍的圆标、锁扣与表面状态。已按筒耳和壳体基准对位，可用滑动或叠加检查实拍和模型的差异。高斯点不参与毫米距离计算。</p><a class="more" href="../gscompare/">专用高斯对比 ↗</a>';
  else if(!stat)info+='<p>装配带只截取筒耳、扣位附近的壳面，现按筒耳对位。切换到「筒耳」或「左扣」核对局部。在两件整壳或两件试条之间可以查看毫米热图。</p>';
  else{
   const amount=sb.cm3-sa.cm3;
   info+='<div class="metrics">'+metric('净体积',signed(amount)+' cm³')+metric('体积比例',signed(100*amount/sa.cm3)+'%')+metric('最大距离',num(stat.max,3)+' mm')+'</div>';
   const version=['back','solid','strip'];
   if([a,b].includes('back'))info+='<p>v1.7.9 采用 21 mm 孔距。对照内腔的筋端、转轴底座外凸弧面和四个胶囊槽。v1.6 的 19 mm 装配带不能用于本版。</p>';else if([a,b].some(k=>version.includes(k))&&[a,b].some(k=>['v14','v13','v14b'].includes(k)))info+='<p>选择内腔对照筋端和筒耳两侧的收边。修边版两侧孔距统一为 19 mm，旧版保留照片估值。</p>';
   else if(version.includes(a)!==version.includes(b)&&!['strip','v14b','v10b'].includes(a))info+='<p>新修订的整壳补入中央横向内筋。使用「内腔」看整体，再选「中筋」放大。可交换 A 与 B 核对新增与缺少的表面。</p>';
   else if(['strip','v14b','v10b'].includes(a))info+='<p>装配试件仅用于校对局部。比较扣位和带孔筒耳，先确认装配空间。</p>';
   else info+='<p>四槽版和无槽版的主要区别在锁扣区域。选择「左扣」或「右扣」观察槽口内壁。交换 A、B 可查看反向距离。</p>';
  }
 }else if(sa&&sb){
  const amount=sb.cm3-sa.cm3, pc=100*amount/sa.cm3;
  info='<div class="row">B 相对 A 的变化</div><div class="metrics">'+metric('净体积',signed(amount)+' cm³')+metric('体积比例',signed(pc)+'%')+ (wall[a]&&wall[b]?metric('设计薄区',signed(+wall[b]-wall[a])+' mm'):stat?metric('最大表面距离',num(stat.max,3)+' mm'):'')+'</div>';
  const change=pieces[a].split('-')[0]!==pieces[b].split('-')[0];
  if(fittingsPair()){
   info+='<p>v2.2 显示两侧金属锁扣，v2.3 展示拆下锁扣后的四个安装槽。两版使用同一份打印裸壳。选「锁座」后并排或滑动查看，当前组合不计算重复热图。</p>'
  }else if([a,b].some(k=>k==='v24'||k==='v25'||k==='v26')){
   if([a,b].includes('v24'))info+='<p>v2.4 保留 69 个通风孔，放大其中 67 孔。薄区设计为 2.00 mm，筋条区为 3.60 mm，锁座与字牌等局部保留原厚。切换「内腔」检查孔边和过渡面。</p>';
   if([a,b].includes('v25'))info+='<p>v2.5 改为 44 个槽形通风孔，另有 4 个装配槽。面板设计 2.38 mm，主筋 4.25 mm。选「外壁」观察开槽，再切到「内腔」检查主筋。</p>';
   if([a,b].includes('v26'))info+='<p>锋翼R 设有 74 个通风孔。面板设计厚度 2.14 mm。主筋设计厚度 5.40 mm。切换「内腔」比较筋条与开孔。请以实物试验评估承载和扣合。</p>';
   info+='<p>热图测量 B 壳各顶点到 A 壳表面的距离。孔洞、边缘等处在交换方向后可能有很大差异。体积变化不能直接换算成承载能力。</p>';
   if([a,b].includes('v23'))info+='<p>v2.3 使用 v2.2 的同一份打印裸壳，五金不计入比较。</p>';
  }else if([a,b].includes('v34')){info+='<p>v2.7.8 两侧耳后均回缩 1.05 mm、内收 0.35 mm。选择「双侧耳后」同屏看两侧，点 A 或 B 侧近看。与 2.7.7 对比时仅 B 侧发生变化。<a href="../designer/?model=hy&amp;rev=278&amp;view=earB">微调 B 侧 ↗</a></p>'
  }else if([a,b].some(v=>v==='v32'||v==='v33')){info+='<p>选择「舌根 −X」或「舌根 +X」对比两侧的收口。v2.7.6 和 v2.7.7 的锁舌下移、放平及耳后让位量一致，区别在舌根两侧。<a href="../designer/change/">新旧对照 ↗</a>　<a href="../designer/guide/#seat">学习调整 ↗</a></p>'
  }else if([a,b].includes('v31')){info+='<p>选择「舌尖厚度」观察舌背由中央向两端渐薄的形状，尺寸取圆角前的截面。沿「装入方向」检查贴合面，再近看「右侧凸棱」和「左侧凸棱」。v2.7.5 与 v2.7.4 的热图按裸壳计算。<a href="../swap/">修订说明 ↗</a></p>'}else if([a,b].includes('v30')){info+='<p>选择「装入方向」从舌顶看两侧台差，再用「前脸贴合面」和「锁舌侧看」检查舌片位置。舌片向内退，伸出长度保持不变。v2.7.4 与 v2.7.3 的热图按裸壳计算。<a href="/splat-atlas/docs/hoyo274.html">修订说明 ↗</a></p>'}else if([a,b].includes('v29')){info+='<p>选择「左台阶」「右台阶」或「台阶近看」，检查窄台面、第二道转折和外端渐收。选择「左孔缘」「右孔缘」和「舌顶弧线」复核细节。v2.7.3 与 v2.7.2 的热图按裸壳计算。<a href="/splat-atlas/docs/hoyo273.html">修订说明 ↗</a></p>'}else if([a,b].includes('v28')){info+='<p>选择「左舌根」「右舌根」查看直壁，选择「锁舌全貌」查看整体。v2.7.2 与 v2.7.1 的孔距均为 21 mm，热图按裸壳计算。<a href="/splat-atlas/docs/hoyo272.html">修订说明 ↗</a></p>'}else if([a,b].includes('v27')){info+='<p>v2.7.1 孔距统一为 21 mm，槽宽 3.6 mm。对比显示裸壳。</p>'}else if([a,b].includes('v23')){
   info+='<p>v2.3 是 v2.2 的无五金展示版。差异热图沿用同一份裸壳网格，金属件不计入体积或表面距离。可选「字牌」查看刻槽，或选「锁座」观察安装孔。</p>'
  }else if([a,b].includes('v22')){
   const other=a==='v22'?b:a;
   info+='<p>v2.2 参照实拍收低「房」字顶点，收紧「妖」的左右偏旁，略加粗「河妖」。选「字牌」后切到滑动对比，检查留白和刻槽。</p>';
   if(other==='v21'&&stat?.nonzero!=null){
    info+='<p>本方向的 B 壳有 '+stat.nonzero.toLocaleString('zh-CN')+' 个顶点在距离取整到 0.001 mm 后读数非零。局部改动可能让整壳的中位数与 95% 分位都显示为零。可在热图中定位最大值或交换方向。</p>'
   }
  }else if([a,b].includes('v21')){
    info+='<p>v2.1 重新分开「房、河、妖」的笔画，并细化头顶凸台与舌片根部。点「字牌」或「凸台」近看，选择滑动对比能观察同一处的变化。试装沿用 v1.6 复核试条。</p>'
  }else if([a,b].includes('v20')){
   const other=a==='v20'?b:a;
   const also=other==='v16'?'':pieces[other].startsWith('v1-')?'两版的壳顶轮廓也有差别。':'两版的面板壁厚也有差别。';
   info+='<p>v2.0 在 v1.6 原厚壳的基础上修正了内侧字牌。选择「字牌」近看文字与边界。'+also+'锁扣试配请用复核版留实试条。</p>'
  }else info+='<p>'+(change?'两版的壳顶轮廓经过不同的视角复核，用「壳顶」近看。':'两版沿用同一壳形。切到「内腔」检查减薄区与加强筋的交界。')+'建议先试 v1.6 同系列留实条，再试原厚壳。</p>'
 }else{
  info='<div class="row">对比提示</div><p>'+(scanned?'实拍重建使用轻量 3DGS，适合核对孔位分布与外轮廓，细节请进单版查看高清。': [a,b].includes('v13')?'试条只保留双锁之间的一段，建议切换到锁座观察配合位置。':'装配版保留五金和搭扣贴，用滑动对比检查位置。隐藏的锁体结构仍为近似。')+'</p><p>毫米热图适用于 '+Object.keys(pieces).filter(k=>library[k]).map(fmt).join('、')+' 的裸壳组合。</p>'
 }
 $('change').innerHTML=info;
 $('heatInfo').hidden=mode!=='heat';
 if(mode==='heat'){
  $('heatInfo').innerHTML='<strong>'+fmt(b)+' → '+fmt(a)+'</strong><span>中位数<b>'+num(stat.median,3)+' mm</b></span><span>95% 分位<b>'+num(stat.p95,3)+' mm</b></span><span>最大值<b>'+num(stat.max,3)+' mm</b></span><small>按 B 的网格顶点统计到 A 最近三角面的无符号距离。点击或悬停查看面内插值，超出量程以红色显示。交换 A、B 可看反向结果。</small>'
 }
 $('compareNote').textContent=(zl?'对位基准为筒耳轴心。实拍高斯采用扫描坐标刚体变换，局部修形与相机成像会产生偏差。':'')+'统一按 59 cm 头围基准显示。'+(fittingsPair()?'五金仅作装配示意。体积和尺寸均为裸壳数据。':stat?'体积差按实体计算，实际用料还受支撑和填充影响。热图表示表面位置差，不能代替壁厚、装配公差或实测误差。':'照片、带扣装配和试条只用于目视对照。')+' 所有版本均待实物试配。'
}
function sync(on){
 state.sync=on;pressed($('sync'),on);
 if(on&&live(current()))go(pose(live(current())));
 $('sync').querySelector('span').textContent=on?'同步视角':'独立视角'
}
function render(){
 clearTimeout(timer);$('toast').hidden=true;
 if(stage.classList.contains('focused')&&slots[2]?.id!==key())preset(0);
 const {a,b}=state,stat=maps[mapKey()];
 if(!stat&&state.mode==='heat'){state.mode='split';message(fittingsPair()?'两版打印网格相同，可并排或滑动查看五金':'该组合可使用并排、滑动和叠加对比')}
 const {mode}=state;
 if(mode!=='split'&&!state.sync)sync(true);
 spin(false);stage.dataset.mode=mode;
 $('a').value=a;$('b').value=b;
 $('nameA').textContent=fmt(a)+' '+short[a];$('nameB').textContent=fmt(b)+' '+short[b];
 $('sync').disabled=mode!=='split';
 const active=zl?['back','solid','strip','v14','v13','v14b','v12','v11','v10b'].find(k=>k===a||k===b):b;
 $('return').href=inspect(active||a);
 const part=pieces[b]||(b==='v13'?'v1-mark':+b.slice(1)>=15?'v2-back':'v1-back');
 $('print').href=zl?'../viewer/?model=zhuoliang&variant='+(active||'back')+'&tool=fit':'../print/?series='+part.split('-')[0]+'&part='+part.split('-')[1]+'&origin='+b;
 $('tips').textContent=mode==='heat'?'悬停或点选读数 · 拖动旋转':mode==='wipe'?'拖动分界线 · 滚轮缩放':mode==='blend'?'拖动滑块调整透叠比例':'拖动旋转 · 滚轮缩放 · 右键平移';
 all('button[data-mode]').forEach(btn=>{pressed(btn,btn.dataset.mode===mode);if(btn.dataset.mode==='heat'){btn.disabled=!stat;btn.title=stat?'查看 B 到 A 的表面距离':fittingsPair()?'同一份打印网格，五金仅作展示':'请选择两个可打印裸壳'}})
 all('[data-pair]').forEach(btn=>pressed(btn,btn.dataset.pair===(zl?a+','+b:a.slice(1)+','+b.slice(1))));
 history.replaceState(null,'','?model='+(zl?'zhuoliang':'hoyo')+'&a='+a+'&b='+b+'&m='+mode);
 document.title=fmt(a)+' 与 '+fmt(b)+' · '+(zl?'灼凉':'河妖')+'后壳对比';
 explain();
 if(mode==='heat'){
  stop(0);stop(1);booth.update();
  if(slots[2]?.id!==key()){
   peak=null;$('peak').disabled=true;$('sample').textContent='B → A';
   const opt=Array.from($('maximum').options).find(o=>+o.value>=stat.max-.0005);
   $('maximum').value=(!zl&&[state.a,state.b].includes('v34'))?'.5':opt?.value||'66';scale();load(2,key())
  }
 }else{stop(2);stage.classList.remove('focused');load(0,a);load(1,b);showHardware();booth.update()}
}
function slide(position){
 const v=Math.max(0,Math.min(100,position));
 stage.style.setProperty('--pos',v+'%');curtain.setAttribute('aria-valuenow',Math.round(v))
}
function drag(e){const r=stage.getBoundingClientRect();slide(100*(e.clientX-r.left)/r.width)}
function init(){
 booth=lighting({parent:document.body,menu:document.querySelector('header'),getScenes:()=>[live(0),live(1)],compare:true});
 $('family').value=zl?'zhuoliang':'hoyo';
 $('family').onchange=()=>{location.search=$('family').value==='zhuoliang'?'?model=zhuoliang&a=back&b=v1710':'?model=hoyo&a=v31&b=v34&m=heat&max=.5'};
 const blend=$('blend');
 const blendUpdate=()=>{stage.style.setProperty('--mix',+blend.value/100);blend.nextElementSibling.textContent='B '+blend.value+'%'};
 if(params.has('blend')&&Number.isFinite(+params.get('blend')))blend.value=params.get('blend');
 blend.oninput=blendUpdate;blendUpdate();$('print').setAttribute('aria-label','打印工作台');$('share').setAttribute('aria-label','分享当前对比');
 for(const side of ['a','b']){
  for(const k of Object.keys(library).sort(zl?()=>0:undefined))$(side).add(new Option((library[k].recommended?'★ ':'')+library[k].variant,k));
  $(side).onchange=()=>{const other=side==='a'?'b':'a',v=$(side).value;
   if(v===state[other])state[other]=state[side];state[side]=v;render()}
  if(Object.hasOwn(library,params.get(side)))state[side]=params.get(side)
 }
 if(state.a===state.b)state.a=zl?Object.keys(library).find(k=>k!==state.b):state.b==='v12'?'v16':'v12';
 if(['heat','wipe','blend'].includes(params.get('m')))state.mode=params.get('m');
 $('swap').onclick=()=>{[state.a,state.b]=[state.b,state.a];render()};
 $('sync').onclick=()=>sync(!state.sync);
 all('button[data-mode]').forEach(btn=>btn.onclick=()=>{state.mode=btn.dataset.mode;render()});
 all('[data-pair]').forEach(btn=>btn.onclick=()=>{
  [state.a,state.b]=btn.dataset.pair.split(',').map(n=>zl?n:'v'+n);
  if(!maps[mapKey()]&&state.mode==='heat')state.mode='wipe';if(zl)preset(btn.dataset.focus?+btn.dataset.focus:0);else if(btn.dataset.pair.endsWith(',34')){state.mode='heat';preset(btn.dataset.pair==='33,34'?26:25)}else if(['32,33','31,33','31,32'].includes(btn.dataset.pair))preset(23);else if(btn.dataset.pair==='30,31')preset(16);else if(btn.dataset.pair==='29,30')preset(16);else if(btn.dataset.pair==='28,29')preset(10);else if(btn.dataset.pair==='27,28')preset(7);else if(btn.dataset.pair==='22,23')preset(5);else if(['16,20','20,21','21,22'].includes(btn.dataset.pair))preset(4);else preset(0);render()
 });
 const strip=$('presets');
 strip.setAttribute('aria-label','模型视角 · 可左右滚动');strip.title='在视角条上滚动，查看更多角度';
 const frameStyle=document.createElement('style');
 frameStyle.textContent='@media(min-width:761px){#stage #presets{left:17px;transform:none;max-width:calc(100% - 224px);overflow-x:auto;overflow-y:hidden;scrollbar-width:thin;scrollbar-color:#afc5b861 transparent}}';
 document.head.append(frameStyle);
 strip.addEventListener('wheel',e=>{if(strip.scrollWidth>strip.clientWidth&&Math.abs(e.deltaY)>Math.abs(e.deltaX)){strip.scrollLeft+=e.deltaY;e.preventDefault();e.stopPropagation()}},{passive:false});
 presets.forEach(([name],i)=>{const btn=document.createElement('button');if(!zl&&i===0)btn.style.order=-2;else if(!zl&&i>=25)btn.style.order=-3;else if(!zl&&i>=23)btn.style.order=-1;btn.textContent=name;btn.onclick=()=>preset(i);$('presets').append(btn)});
 $('home').onclick=()=>preset(0);$('spin').onclick=()=>{mark(-1);spin(!state.spin)};
 for(const [id,factor] of [['plus',.82],['minus',1/.82]])$(id).onclick=()=>{
  const i=current(),obj=live(i);if(!obj)return;manual(i);
  obj.camera.position.sub(obj.controls.target).multiplyScalar(factor).add(obj.controls.target);
  obj.controls.update();obj.refresh()
 };
 curtain.onpointerdown=e=>{curtain.setPointerCapture(e.pointerId);drag(e)};
 curtain.onpointermove=e=>{if(curtain.hasPointerCapture(e.pointerId))drag(e)};
 curtain.onkeydown=e=>{const p=+curtain.getAttribute('aria-valuenow'),next={ArrowLeft:p-2,ArrowRight:p+2,Home:0,End:100}[e.key];if(next!=null){slide(next);e.preventDefault()}};
 curtain.ondblclick=()=>slide(50);
 $('spectrum').style.background='linear-gradient(to right,'+palette.join(',')+')';
 $('maximum').onchange=scale;
 $('peak').onclick=()=>{if(!peak)return;const eye=maps[mapKey()].peakEye;go([...eye,...peak.toArray()]);stage.classList.add('focused');message('已对准最大偏差点 · '+num(maps[mapKey()].max,3)+' mm')};
 $('share').onclick=async()=>{
  const url=new URL(location.href);
  if(state.sync&&live(current()))url.searchParams.set('view',pose(live(current())).map(v=>num(v,6)).join(','));
  if(state.mode==='blend')url.searchParams.set('blend',blend.value);
  if(state.mode==='wipe')url.searchParams.set('at',curtain.getAttribute('aria-valuenow'));
  if(state.mode==='heat')url.searchParams.set('max',$('maximum').value);
  try{await navigator.clipboard.writeText(url.href);message('对比链接已复制')}catch{prompt('复制对比链接',url.href)}
 };
 const p=(params.get('view')||'').split(',').map(Number);
 if(!zl&&p.length===6&&Math.abs(p[1]+.0265)<.00001&&Math.abs(p[4]+.134848)<.00001)preset(4);else if(p.length===6&&p.every(v=>Number.isFinite(v)&&Math.abs(v)<6)&&Math.hypot(...p.slice(0,3).map((v,i)=>v-p[i+3]))>.01)go(p);else preset(!zl&&[state.a,state.b].includes('v34')?([state.a,state.b].includes('v33')?26:25):!zl&&[state.a,state.b].includes('v33')?23:!zl&&['v30-v31','v31-v30'].includes(key())?16:!zl&&['v29-v30','v30-v29'].includes(key())?16:!zl&&['v28-v29','v29-v28'].includes(key())?10:!zl&&['v27-v28','v28-v27'].includes(key())?7:zl&&['back-v1710','v1710-back','back-scan3','scan3-back'].includes(key())?7:zl&&[state.a,state.b].includes('back')&&[state.a,state.b].includes('v12')?1:fittingsPair()?5:['v21-v22','v22-v21'].includes(mapKey())?4:0);
 slide(params.has('at')&&Number.isFinite(+params.get('at'))?+params.get('at'):50);
 render();
 if(state.mode==='heat'&&Array.from($('maximum').options).some(o=>o.value===params.get('max'))){$('maximum').value=params.get('max');scale()}
 window.lucide?.createIcons()
}
// The print files are millimetre coordinates with each part centred on its
// own build plate. The shared ear axis is the registration datum. Every map
// is generated from full-resolution triangles, never preview vertices.
async function loadZL(spec,signal){
 const response=await fetch('../viewer/files/'+spec.name+'.bin',{signal});
 if(!response.ok)throw Error('网格未载入');
 const d=await response.arrayBuffer();
 if(d.byteLength!==spec.bytes||d.byteLength!==8+(spec.vertices+spec.faces)*12)throw Error('网格数据不完整');
 if(crypto.subtle){
  const digest=await crypto.subtle.digest('SHA-256',d);
  if(Array.from(new Uint8Array(digest),x=>x.toString(16).padStart(2,'0')).join('')!==spec.hash)throw Error('网格已更新，请重新载入比较页');
 }
 const P=new Float32Array(d,8,spec.vertices*3),I=new Uint32Array(d,8+spec.vertices*12,spec.faces*3);
 for(let i=0;i<P.length;i++)P[i]+=spec.offset[i%3];
 return {P,I}
}
async function zhuoliang(){
 const indexed=await json('maps/zhuoliang/summary.json?v=1711');
 maps=indexed.maps;parts=indexed.parts;
 const descriptions={v14:'上一版中筋四槽，保留原孔位。',v13:'上一版中筋无槽。',v14b:'上版装配带。',
  back:'按实拍分别调整两侧尾弧和加强筋内外边，保留中段、锁座与筒耳。59 cm 为基准，整壳打印前请先试装。',v1710:'分别拟合双侧尾尖，修平锁扣接触面，重定位内垫圈。保留同高 21 mm 孔距和 7.6 mm 边距。请先试印装配带。',v179:'按 3018 锁扣图重排同高胶囊槽，修平长弧与双肩。',v16:'中央横向内筋与四条锁扣长槽，保留带孔筒耳。默认头围 59 cm。',
  solid:'保留中央横向内筋与带孔筒耳。两侧锁扣位置留实，便于自行定位。',
  strip:'用于核对筒耳、扣位及曲面贴合的装配带。按共同筒耳轴与整壳对位。',
  v12:'初版四槽后壳。可与中筋四槽版比较内壁和装配区域。',
  v11:'初版无槽后壳，锁扣位置未开槽。',
  v10b:'初版装配试条，检查局部扣位与筒耳。',
  scan:'转台多角度高斯重建，保留实体定位贴。可在单版查看原精度。',
  scan3:'540 张 NEF · 二阶球谐 · 局部加密。高清 630,687 点，流畅 204,322 点。仅供外观对照。',scan2:'采用补充 RAW 拍摄信息的优化高斯，适合检查内外表面。'
 };
 for(const k of Object.keys(zshort)){
  short[k]=zshort[k];delete wall[k];delete pieces[k];
  const scan=k.startsWith('scan'),part=parts[k];if(!part&&!scan)continue;
  if(!scan)pieces[k]=k;
  const name='viewer/files/'+(part?.name||k),ext=scan?'.ply':'.glb';
  // Transform the scan frame into the common 59 cm print frame (metres).
  const transform=scan?{scale:.001,quat:[-.00154117,.02128757,-.07219204,.99716236],position:[-.00874628,-.01492375,-.07138794]}:{position:part.offset.map(u=>u*.001)};
  library[k]={id:'zhuoliang-backshell-'+k,type:scan?'splat':'model',variant:zversion[k]+' '+short[k],description:descriptions[k],
   recommended:k==='back',src:name+(['back','v1710','v179'].includes(k)?'bare':'')+ext,lite:name+'_lite'+ext,target:presets[0][2],up:[0,0,-1],views:[{name:'整体',eye:presets[0][1]}],transform,clip:.012};
 }
 const pairs=[['back','v1710','尾弧与上版',7],['back','scan3','尾弧与实拍',7],['back','v16','锁扣修复前后',5],['back','v14','修边与中筋版',1],['strip','v14b','试条与孔位',5],['back','v12','中筋与初版',1],['v12','back','定位新增内筋',3],['back','solid','四槽与无槽',5],['solid','v11','无槽版修订',1],['strip','v10b','两版试条',6],['v1710','v179','尾尖精修',1],['scan3','back','实拍与精修',1],['scan2','scan3','两版高斯',0]];
 $('quick').innerHTML='<span>常用对比</span>';
 for(const [a,b,text,focus] of pairs){
  if(!library[a]||!library[b])continue;
  const btn=document.createElement('button');
  btn.dataset.pair=a+','+b;btn.dataset.focus=focus;btn.textContent=text;$('quick').append(btn)
 }
 if(!library[state.a])state.a=Object.keys(library)[0];
 if(!library[state.b]||state.b===state.a)state.b=Object.keys(library).find(k=>k!==state.a)
}
async function json(path){const r=await fetch(path,{cache:'no-cache'});if(!r.ok)throw Error('HTTP '+r.status);return r.json()}
try{
 if(zl){await zhuoliang();init()}else{
 const [catalog,specs,summary]=await Promise.all([json('../catalog.json?v=hy278r1'),json('../print/models/parts.json?v=hy278r1'),json('maps/summary.json?v=1711')]);
 parts=specs;maps={...summary,...await json('maps/hoyo278.json?v=hy278r1'),...await json('maps/hoyo277.json?v=hy278r1'),...await json('maps/hoyo275.json?v=hy278r1'),...await json('maps/hoyo274.json?v=hy278r1'),...await json('maps/hoyo273.json?v=hy278r1'),...await json('maps/hoyo272.json?v=hy278r1')};
 for(const item of catalog.items)if(item.id.startsWith(prefix)&&Object.hasOwn(short,item.id.slice(prefix.length)))library[item.id.slice(prefix.length)]=item.detachable?{...item,detachable:false,lite:'viewer/files/'+(item.id.endsWith('v34')?'hoyo278':item.id.endsWith('v33')?'hoyo277':item.id.endsWith('v32')?'hoyo276':item.id.endsWith('v31')?'hoyo275':item.id.endsWith('v30')?'hoyo274':item.id.endsWith('v29')?'hoyo273':item.id.endsWith('v28')?'hoyo272':'hoyo27')+'bare.glb',src:'viewer/files/'+(item.id.endsWith('v34')?'hoyo278':item.id.endsWith('v33')?'hoyo277':item.id.endsWith('v32')?'hoyo276':item.id.endsWith('v31')?'hoyo275':item.id.endsWith('v30')?'hoyo274':item.id.endsWith('v29')?'hoyo273':item.id.endsWith('v28')?'hoyo272':'hoyo27')+'bare.glb'}:item;
 // A newer catalog can arrive before the model or map files.
 // Keep optional versions out of the picker until the matching data exist.
 for(const k of ['v20','v21','v22','v23','v24','v25','v26']){
  if(!parts[pieces[k]]||!maps[mapKey('v16-'+k)]||!maps[mapKey(k+'-v16')])delete library[k]
 }
 for(const btn of all('[data-pair]')){
  if(btn.dataset.pair.split(',').some(n=>!library['v'+n]))btn.remove()
 }
 if(Object.keys(short).some(k=>Number(k.slice(1))<20&&!library[k])||!parts['v2-balance'])throw Error('模型清单尚未同步');
 init()}
}catch(e){console.error(e);$('panel0').querySelector('output').innerHTML='未能加载版本，请稍后重试。<button>刷新</button>';$('panel0').querySelector('button').onclick=()=>location.reload()}
