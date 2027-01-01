const home='https://deeps-touch.github.io/splat-atlas/';
const files='../viewer/files/';
export const base = files;
export const old=path=>new URL(path,home).href;
const data=[
 ['back','zl1711','v1.7.11 尾弧与加强筋精修','按实拍分别调整两侧尾弧和加强筋内外边，保留中段、锁座与筒耳。59 cm 为基准，整壳打印前请先试装。'],
 ['v1710','zl1710','v1.7.10 尾尖与锁座精修','分别拟合双侧尾尖，修平锁扣接触面，重定位内垫圈。保留同高 21 mm 孔距和 7.6 mm 边距。请先试印装配带。'],
 ['v179','zl17','v1.7.9 原版｜锁扣修复','四槽 5.8 × 3.6 mm，孔距 21 mm，孔心离边 7.6 mm。两侧加强筋平顺接入锁座直段，双侧锁扣贴边，先用试装带核对。'],
 ['v16','fair',' v1.6 修边四槽','开口双面圆角，筋端接入侧框。四槽共用高度基准，名义孔距 19 mm。先试装同尺码的装配带。'],
 ['solid','smooth','v1.5 修边无槽','与修边四槽版共用壳面与筒耳，侧扣留实，可用原配件转印。'],
 ['strip','trial','v1.6b 修边装配带','先试装这一版。核对 19 mm 孔距、筒耳和左右锁扣，再打印整壳。'],
 ['v14','rib','v1.4 中筋四槽','保留中央加强筋、两侧锁扣槽和贯通筒耳。整壳试印前，先用同头围的装配带核对连接位置。'],
 ['v13','plain','v1.3 中筋无槽','保留中央加强筋和筒耳，侧扣区域留实。可按原扣片转印孔位。'],
 ['v14b','band','v1.4b 中筋装配带','保留筒耳与两侧锁扣区，先核对装配与开孔，再打印整壳。'],
 ['v12','back','v1.2 原版四槽','早期四槽版本。保留两侧装配槽及筒耳。'],
 ['v11','solid','v1.1 原版无槽','早期无槽版本，侧扣区留实。'],
 ['v10b','strip','v1.0b 原版装配带','与早期壳体配套的装配带。'],
 ['scan3','scan3','v1.0d 全 RAW 高斯','540 张 NEF · 二阶球谐 · 局部加密。高清 630,687 点，流畅 204,322 点。仅供外观对照。'],
 ['scan2','scan2','实拍高斯 · 优化版','融合部分 NEF 与 JPG 重建。用于查看真实外观及内贴，测量请切换到打印实体。'],
 ['scan','scan','实拍高斯 · 原版','原始拍摄外观重建，保留环标与局部五金。高斯模型仅作观察。']
];
const labels=v=>v.replace(/^★ /,'');
export async function contents(){
 const [cat,meta]=await Promise.all(['../catalog.json?v=hy278r1',files+'meta.json?v=1711'].map(async p=>{const res=await fetch(p);if(!res.ok)throw Error('目录加载失败');return res.json()}));
 const zl=data.map(([variant,file,label,description])=>{
  const scan=file.startsWith('scan'),band=file==='trial'||file==='band'||file==='strip';
  const ext=scan?'.ply':'.glb',src=files+file+ext,lite=files+file+'_lite'+ext;
  const id='zhuoliang-'+variant;
  return {id,variant,detachable:["back","v1710","v179"].includes(variant),model:'zhuoliang',file,isZL:true,band,scan,type:scan?'splat':'model',meta:meta[file],src,lite,label,name:labels(label),family:'灼凉后壳',description,bg:'#21312f',up:[0,0,-1],fov:scan?41:35,light:2.35,sun:1.5,clip:.006}
 });
 const hy=cat.items.filter(i=>i.id.startsWith('hoyo-backshell-')).reverse().map(item=>{
  const v=item.id.slice(-3),label=v==='v34'?'★ v2.7.8 双侧耳后':item.variant;
  return {...item,variant:v,model:'hoyo',isZL:false,scan:item.type==='splat',family:'河妖后壳',label,name:labels(label),src:old(item.src),lite:'../'+item.lite}
 });
 return [...zl,...hy]
}
export function link(item,head,tool='fit'){
 let v=item.variant;
 if(item.isZL){
  const p=new URLSearchParams({model:'zhuoliang',variant:item.scan?'back':v,head:String(head),tool});
  if(tool==='slice'||tool==='measure')p.set('quality','high');
  return '../viewer/?'+p
 }
 const n=Number(v.slice(1)),series=n>=24?n-18:n>=22?5:n===21?4:n===20?3:n>=15?2:1;
 const part=n===18?'balance':n===13?'mark':[14,17].includes(n)?'light':'back';
 const tab=tool==='slice'?'layers':tool==='save'?'out':'sizing';
 return '../print/?series=v'+series+'&part='+part+'&origin='+v+'&cm='+head+'&tab='+tab+(tool==='measure'?'&tool=measure':'')
}
export function comparison(item){
 const v=item.variant;
 if(item.isZL){
  if(item.scan)return '../gscompare/';
  const b=({back:'v1710',v1710:'back',v179:'v1710',v16:'back',solid:'v13',strip:'v14b',v14:'back',v13:'solid',v14b:'strip',v12:'back',v11:'solid',v10b:'strip'})[v];
  return '../compare/?model=zhuoliang&a='+v+'&b='+b
 }
 if(v==='v34')return '../compare/?model=hoyo&a=v31&b=v34&m=heat&max=.5';
 return '../compare/?a='+(v==='v33'?'v32':v==='v32'?'v31':v==='v31'?'v30':v==='v30'?'v29':v==='v29'?'v28':v==='v28'?'v27':v==='v27'?'v23':'v33')+'&b='+v
}
export function viewsFor(item,scaled){
 if(!item.isZL)return item.views;
 if(item.scan)return [
  {name:'外观',eye:[310,-376,-174],target:[0,15,163]},
  {name:'内腔',eye:[116,255,620],target:[0,10,166]},
  {name:'侧面',eye:[544,15,163],target:[0,15,163]},
  {name:'壳顶',eye:[0,14,-380],target:[0,15,163]},
  {name:'筒耳',eye:[45,-330,165],target:[0,-128,214]},
  {name:'圆贴外侧',eye:[86,-265,74],target:[14,-112,158]},
  {name:'圆贴内侧',eye:[-3,42,236],target:[14,-112,158]}
 ];
 const info=scaled||item.meta;
 if(!info)throw Error('模型参数尚未就绪');
 const target=[0,0,info.size[2]*.47],ear=info.ear;
 const make=(name,dir,t=target,close=false)=>({name,eye:dir.map((x,i)=>(x+t[i])/1000),target:t.map(x=>x/1000),close});
 const views=[
  make('整体',item.band?[230,-360,-390]:[300,295,440]),
  make('内腔',[0,-1,585]),
  make('外壁',[320,-390,-365]),
  make('壳顶',[0,1,-570]),
  make('侧面',[575,0,0]),
  make('筒耳',[55,-142,-49],ear,true),
  make('筒耳孔',[108,-41,-20],ear,true),
  make('锁座 A',[110,0,0],info.locks[0],true),
  make('锁座 B',item.file.startsWith('zl17')?[-110,0,0]:[-110,12,-7],info.locks[1],true)
 ];
 if(!item.band)views.splice(4,0,make(['back','v1710','v179','solid'].includes(item.variant)?'中筋细节':'内壁',[0,55,235],[0,0,24],true));
 if(['back','v1710','v179','solid','v14','v13'].includes(item.variant))views.push(make('筋端 A',[-81,24,53],[113,14,139],true),make('筋端 B',[81,24,53],[-114,16,139],true));
 if(item.file.startsWith('zl17')){
   const scale=info.size[0]/245.96;
   if(!item.band)views.splice(1,0,...[-1,1].map(d=>make(d<0?'左尾弧':'右尾弧',[-145*d*scale,-136*scale,91*scale],ear.map((q,i)=>q+[75*d,242,21.4][i]*scale),true)));
   for(const [title,eye,off] of [['左侧筋条顺接',[105,0,7],[-113,184,-2]],['右侧筋条顺接',[-105,0,7],[113,184,-2]]])views.push(make(title,eye.map(q=>q*scale),ear.map((q,i)=>q+off[i]*scale),true));
   for(const [title,eye,off] of [['尾部加强筋',[0,-250,135],[0,267,-10]],['尾部左转角',[118,-86,85],[-80,254,5]],['尾部右转角',[-118,-86,85],[80,254,5]],['尾部俯视',[0,-190,247],[0,260,-18]]])views.push(make(title,eye.map(q=>q*scale),ear.map((q,i)=>q+off[i]*scale),true));
   for(const [title,eye,offset] of [['转轴后部',[57,-23,15],[9,0,-4]],['转轴内座',[44,82,35],[0,0,-6]],['转轴外侧',[12,-89,30],[0,0,-6]],['转轴另一端',[-57,19,17],[-9,0,-4]],['底座弧面',[-33,54,29],[-18,0,-9]],['底座俯视',[0,103,0],[0,0,-9]],['底座端部',[35,51,32],[21,0,-10]],['底座左弧',[0,40,0],[-27,0,-11]],['底座右弧',[0,40,0],[27,0,-11]],['侧边 A',[280,0,0],[114,92,-4]],['侧边 B',[-280,0,0],[-114,92,-4]]])
    if(title.startsWith('侧边 ')){
     // Keep the camera in the plane of the lip, including after fitting.
     const o=info.locks[title==='侧边 A'?0:1],y=ear[1]+92*scale;
     const z=o[2]+7.6*Math.hypot(1,.0255)-.0255*(y-o[1]);
     views.push(make(title,eye.map(q=>q*scale),[ear[0]+offset[0]*scale,y,z],true))
    }else views.push(make(title,eye,ear.map((q,i)=>q+offset[i]),true));
   for(const side of [-1,1])views.push(make(side<0?'左肩收边':'右肩收边',[-side*19,36,1],ear.map((q,i)=>q+[61*side,11,-1.55][i]*scale),true));
 }
 if(!item.scan)views.push(make('左肩缺口',[42,-95,54],[-68,-131,149],true),make('右肩缺口',[-42,-95,54],[68,-131,149],true));
 return views
}
export function filesFor(item){
 if(!item.isZL&&item.detachable)return item.fabrication;
 if(!item.isZL)return [
  ...item.fabrication||[],
  ...item.scan?[{label:'实拍高斯 · 原始 PLY',href:item.ply,bytes:item.bytes}]:[],
  {label:item.scan?'网页高斯 · SOG':'完整模型 · GLB',href:item.src,bytes:item.srcBytes},
  ...item.previewHD?[{label:'高清环绕视频',href:old(item.previewHD),bytes:item.previewHDBytes}]:[]
 ];
 if(item.scan)return [{label:'完整高斯 · PLY',href:item.src,download:'灼凉_'+item.name+'.ply'}];
 const full=['3mf','stl','glb'].map(ext=>({label:item.name+' · '+ext.toUpperCase(),href:files+item.file+(item.detachable&&ext==='glb'?'bare':'')+'.'+ext,download:'灼凉_'+item.name+'_59cm.'+ext}));
 if(item.variant==='back')full.push({label:'本版试条与离线调尺包',href:files+'ZL_1711Sizing.zip',download:'ZL_1711Sizing.zip'});
 if(item.variant==='v1710')full.push({label:'本版试条与离线调尺包',href:files+'ZL_1710Sizing.zip',download:'ZL_1710Sizing.zip'});
 return [...full,{label:'孔径小样与衬套 · ZIP',href:files+'ZL_FitKit.zip',download:'ZL_FitKit.zip'}]
}
