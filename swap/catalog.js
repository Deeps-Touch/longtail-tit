import {meta} from './meta.js?v=180';
export const descriptions={
 zh18:"沿用 v1.7 的尾筋弧度，整条筋向壳口移动，收窄中央留边并修顺两肩。保持河妖外形、四槽锁座、v2.7.3 双阶锁舌和 53 孔。",
 zh17:"以灼凉 v1.7.11 为参照，调整尾筋弧度与两侧过渡。保留河妖外形、四槽锁座、v2.7.3 双阶锁舌和 53 个三角孔。",
 hz16:"四槽锁台从边筋向壳口延伸。修顺轴筒两侧肩部和铭牌上沿，保留灼凉接口及 69 孔。",
 zh16:"沿用河妖的外形和四槽锁座。移植河妖 v2.7.3 双阶锁舌，对照灼凉 v1.7.11 调整尾弧与边筋留边，保留 53 孔。",

 hz15:"保留灼凉外形、轴筒和四槽锁座。参照河妖的宽筋截面修顺三道横筋与边筋，按左右对应关系重排 69 孔，保留凹刻铭牌。",
 zh15:"保留河妖外形、舌片、凸台和四槽锁座。按灼凉 v1.7.11 调整边筋与尾部两侧的过渡，在单拱筋两侧重排 53 个三角孔。",

 hz14:"按原河妖的三道横筋和周边宽筋重建四个孔区，调整 69 孔并保留灼凉轴筒与锁座。",
 zh13:"从原灼凉提取横筋、边筋和壳口间距，修顺两侧交汇处。53 个三角孔按对应曲面重新定位，保留河妖外形与接口。",
 hz13:"对齐原河妖字牌两侧的筋线和牌底弧线，修顺上方横筋，重新定位 13 个三角孔。保留灼凉外形和接口。",
 hz12:'灼凉外形和接口。保留 69 孔和原比例字牌，字牌下方改为一道连续宽筋，两侧向锁座过渡。',
 zh12:'河妖外形和接口。沿灼凉边筋曲线在两侧转弯处内收，按可用区域调整 53 孔排布。保留横向单拱筋。',
 hz11:'以灼凉 v1.7.9 外形为基准。按河妖原牌轮廓重新制作凹刻字牌，69 个三角孔按曲面、宽筋和字牌边界调整位置。保留原轴筒和四槽。',
 zh11:'保留河妖 v2.7.1 壳口、舌片、锁座和头顶凸台。按曲面余量向两端展开 53 个三角孔，保留单拱筋和边筋。',
 hz10:'河灼首版。灼凉壳体配河妖宽筋和 69 孔，保留首版弯曲铭牌以便对照。',
 zh10:'灼河首版。河妖壳体配灼凉单拱筋与 53 孔，保留原始孔位以便对照。'
};
export async function contents(){
 return ["hz16","hz15","hz14","hz13","hz12", "hz11", "hz10", "zh18", "zh17", "zh16", "zh15", "zh13", "zh12", "zh11", "zh10"].map(id=>{
  const m=meta[id],label=m.version+' '+({zh18:"尾筋留边与侧肩过渡",zh17:"尾筋弧度与两侧过渡",hz16:"半岛锁台与轴肩收边",zh16:"双阶锁舌与尾弧留边",hz15:"宽筋交汇与四区布孔",zh15:"单拱筋与两侧孔阵",hz14:'全壳宽筋与四区孔阵',zh13:'单拱筋与壳口留边',hz13:'字牌筋线与孔阵',hz12:'尾部单宽筋',zh12:'内收边筋与孔阵',hz11:'字牌与孔位精修',zh11:'孔阵间距精修',hz10:'宽筋初版',zh10:'单拱筋初版'})[id];
  return {id,model:id.slice(0,2),variant:id,family:m.name,label,name:label,meta:m,description:descriptions[id],type:'model',file:id,detachable:true,isZL:true,scan:false,src:id+'.glb',lite:id+'_lite.glb',bg:'#21312f',up:[0,0,-1],fov:35,light:2.35,sun:1.5}
 })
}
export function link(item,head,tool='fit'){
 return 'print.html?model='+item.model+'&variant='+item.id+'&head='+head+'&tool='+tool+(['slice','measure'].includes(tool)?'&quality=high':'')
}
export const comparison=item=>(item.id==='zh18'?'comparezh18':item.id==='zh17'?'comparezh17':item.id==='zh16'?'comparezh16':item.id==='hz16'?'compare16':item.id==='zh15'?'comparezh15':item.id==='hz15'?'compare15':item.id==='zh13'?'comparezh13':item.id==='hz14'?'compare14':item.id==='hz13'?'compare13':item.id.endsWith('10')?'compare11':'compare')+'.html?model='+item.model+'&variant='+item.id;
export function filesFor(item){
 return ['3mf','stl','glb'].map(ext=>({label:(ext==='glb'?'裸壳预览':'打印件')+' · '+ext.toUpperCase(),href:'#asset-'+item.id+'.'+ext,download:item.meta.name+'_'+item.meta.version+'_59cm.'+ext,bytes:item.meta[ext]})).concat(item.meta.coupons||[])
}
export function viewsFor(item,info){
 const m=item.meta,hz=item.model==='hz',s=info.size[0]/m.size[0],center=[0,0,info.size[2]*.47],ear=info.ear;
 const v=(name,dir,t=center,close=false)=>({name,eye:dir.map((x,i)=>(x+t[i])/1000),target:t.map(x=>x/1000),close});
 const view=(n,e,t)=>v(n,e,t.map((x,i)=>ear[i]+x*s),true);
 const common=[v('整体',[-250,-210,520]),v('内腔',[0,-1,590]),v('外壁',[320,-390,-365]),v('壳顶',[0,1,-570]),v('侧面',[540,0,0])];
 const detailViews=({"zh18":[["尾弧 35°", [0.0, -262.94781, 184.11804], [0, 137, 168.694]], ["尾弧 25°", [0.0, -290.9248, 135.66046], [0, 137, 175.694]], ["尾弧 45°", [0.0, -226.98128, 226.98128], [0, 137, 165.694]], ["中央留边", [0.0, -104.86, 41.73], [0, 142, 162.694]], ["弧高正视", [0.0, -278.2, 102.72], [0, 136, 182.694]], ["壳口俯视", [0.0, -100.58, 261.08], [0, 137, 154.694]], ["左侧肩", [138.0, -101.2, 95.45], [-68, 109, 187.694]], ["右侧肩", [-138.0, -101.2, 95.45], [68, 109, 187.694]], ["锁扣 A", [-115, -18, 44], [109.43, 0, 163.694]], ["锁扣 B", [115, -18, 44], [-109.43, 0, 163.694]], ["双阶锁舌", [0, 174, 59], [0, -135, 174.694]], ["左台阶", [-21, 52, 58], [-29, -132, 169.694]], ["右台阶", [21, 52, 58], [29, -132, 169.694]]],"zh17":[["尾弧斜视", [0.0, -262.15, 181.9], [0, 137, 168.694]], ["弧高正视", [0.0, -278.2, 102.72], [0, 136, 182.694]], ["壳口俯视", [0.0, -100.58, 261.08], [0, 137, 154.694]], ["左侧肩", [138.0, -101.2, 95.45], [-68, 109, 187.694]], ["右侧肩", [-138.0, -101.2, 95.45], [68, 109, 187.694]], ["锁扣 A", [-115, -18, 44], [109.43, 0, 163.694]], ["锁扣 B", [115, -18, 44], [-109.43, 0, 163.694]], ["双阶锁舌", [0, 174, 59], [0, -135, 174.694]], ["左台阶", [-21, 52, 58], [-29, -132, 169.694]], ["右台阶", [21, 52, 58], [29, -132, 169.694]]],"hz16": [["锁扣 A", [-115, -18, 44], [119.8, -13.4, 141.73]], ["锁扣 B", [115, -18, 44], [-120.59, -13.4, 141.73]], ["轴筒", [0, 152, 67], [0, -138, 148]], ["左轴肩", [54, 90, 50], [-64, -126, 149]], ["右轴肩", [-54, 90, 50], [64, -126, 149]], ["铭牌上沿", [0, -145, 98], [0, 122, 86]]], "zh16": [["锁扣 A", [-115, -18, 44], [109.43, 0, 163.694]], ["锁扣 B", [115, -18, 44], [-109.43, 0, 163.694]], ["双阶锁舌", [0, 174, 59], [0, -135, 174.694]], ["左台阶", [-21, 52, 58], [-29, -132, 169.694]], ["右台阶", [21, 52, 58], [29, -132, 169.694]], ["左尾弧", [120, -88, 83], [-71, 115, 169.694]], ["右尾弧", [-120, -88, 83], [71, 115, 169.694]]]})[item.id]||[];
 for(const [name,dir,pos] of detailViews)common.push(v(name,dir.map(a=>a*s),pos.map(a=>a*s),true));
 const locks=[v('锁座 A',[111,0,5],info.locks[0],true),v('锁座 B',[-111,0,5],info.locks[1],true),v('锁座 A 内侧',[-105,0,43],info.locks[0],true),v('锁座 B 内侧',[105,0,43],info.locks[1],true)];
 if(!hz)return [...common,view('单拱筋',[0,32,245],[0,155,-160]),view('左侧孔阵',[141,-48,110],[-89,195,-113]),view('右侧孔阵',[-141,-48,110],[89,195,-113]),view('尾部孔阵',[0,-206,149],[0,265,-67]),view('头顶凸台',[0,150,68],[0,13,-56]),view('舌片',[0,-96,45],[0,0,0]),...locks,v('右侧边筋',[-236,-75,180],[80*s,71*s,179.694*s],true),v('左侧边筋',[236,-75,180],[-80*s,71*s,179.694*s],true)];
 return [...common,view('字牌',[0,-154,120],[0,271,-58]),view('字牌与孔阵',[0,-179,228],[0,271,-58]),view('内壁宽筋',[0,22,230],[0,133,-142]),...locks,view('字牌筋线',[0,-181,141],[0,271.46,-58]),...(['hz14','hz15','hz16'].includes(item.id)?[v('右侧宽筋',[-210,-26,118],[94*s,21*s,103*s],true),v('左侧宽筋',[210,-26,118],[-94*s,21*s,103*s],true),v('轴筒侧横筋',[0,196,111],[0,-107*s,80*s],true),v('中央横筋',[0,-17,302],[0,-26*s,26*s],true),v('尾部横筋',[0,-210,210],[0,107*s,70*s],true)]:[]),...extra(item,info).slice(1).filter(q=>!['整体','内腔','外壁','壳顶','侧面','锁座 A','锁座 B','内壁','中筋细节','筋端 A','筋端 B'].includes(q.name))]
}

function extra(item,scaled){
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
  make('锁座 B',true?[-110,0,0]:[-110,12,-7],info.locks[1],true)
 ];
 if(!item.band)views.splice(4,0,make(['back','v1710','v179','solid'].includes(item.variant)?'中筋细节':'内壁',[0,55,235],[0,0,24],true));
 if(['back','v1710','v179','solid','v14','v13'].includes(item.variant))views.push(make('筋端 A',[-81,24,53],[113,14,139],true),make('筋端 B',[81,24,53],[-114,16,139],true));
 if(true){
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
