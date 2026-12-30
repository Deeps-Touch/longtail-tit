import * as T from 'three';
import {fit,loadMesh,retainDatum} from './geometry.js?v=176';

export async function scaledInfo(item,head){
 if(item.scan||!item.isZL)return null;
 if(!item.meta)throw Error('缺少对应版本的尺寸参数');
 if(head===59)return item.meta;
 const {size,ear,locks}=fit(await loadMesh(item.file,false,item.meta),head);
 return {...item.meta,size,ear,locks}
}

// Display positions in GLB are metres and may be duplicated across sharp edges.
// Apply the same local fit protection as the indexed millimetre workshop mesh.
export function configure(node,item,head){
 const geom=node.geometry;
 if(head===59||!geom?.attributes.position)return;
 const attr=geom.attributes.position,n=attr.count*3;
 const fixed=new Float32Array(n),vertices=new Float32Array(n);
 for(let i=0;i<attr.count;i++){
   vertices[3*i]=attr.getX(i)*1000;vertices[3*i+1]=attr.getY(i)*1000;vertices[3*i+2]=attr.getZ(i)*1000
 }
 const meta=item.meta;
 for(const [pos,inner,outer] of [[meta.ear,24,53],...meta.locks.map(a=>[a,19,42])]){
  for(let i=0;i<n;i+=3){
   const x=vertices[i]-pos[0],y=vertices[i+1]-pos[1],z=vertices[i+2]-pos[2];
   const d=x*x+y*y+z*z;if(d>=outer*outer)continue;
   const k=Math.max(0,(Math.sqrt(d)-inner)/(outer-inner));
   let w=1-k*k*(3-2*k);
   if(item.band){
    const t=Math.min(1,Math.max(0,vertices[i+2]/4.4));w*=t*t*(3-2*t)
   }
   fixed[i]+=w*x;fixed[i+1]+=w*y;fixed[i+2]+=w*z
  }
 }
 retainDatum(vertices,fixed,meta);
 const {p}=fit({vertices,fixed,meta},head);
 for(let i=0;i<attr.count;i++)attr.setXYZ(i,p[i*3]/1000,p[i*3+1]/1000,p[i*3+2]/1000);
 attr.needsUpdate=true;geom.computeBoundingBox();geom.computeBoundingSphere();
 // Existing smooth normals are kept on all uniformly displaced regions.
}

export function focus(live,view,scan){
 const {controls,camera,mesh}=live;
 live.setMode('orbit');
 controls.enableDamping=false;controls.update();controls.enableDamping=true;
 const aim=new T.Vector3(...(view.target||[0,0,0]));
 const pos=new T.Vector3(...view.eye),dir=pos.clone().sub(aim).normalize();
 const width=live.canvas.clientWidth,height=live.canvas.clientHeight,aspect=width/height;
 camera.aspect=aspect;camera.updateProjectionMatrix();
 if(!live.defaultUp)live.defaultUp=camera.up.clone();
 if(view.up)camera.up.fromArray(view.up).normalize();else camera.up.copy(live.defaultUp);
 camera.position.copy(pos);controls.target.copy(aim);camera.lookAt(aim);camera.updateMatrixWorld();
 const tan=Math.tan(camera.fov*Math.PI/360);
 if(scan||view.close){
   pos.sub(aim).multiplyScalar(Math.max(1,(scan ? .79 : .81)/aspect*(scan && aspect<.8 ? .83 : 1))).add(aim)
 }else{
   const basis=camera.matrixWorld.elements;
   const pure=document.body.classList.contains('pure');
   const safeX=Math.min(.87,1-48/Math.max(240,width)),safeY=Math.max(.44,Math.min(.83,1-(pure?45:200)/Math.max(240,height)));
   let distance=.001;
   const v=new T.Vector3();mesh.updateMatrixWorld(true);
   mesh.traverse(n=>{
     if(!n.isMesh||!n.visible)return;
     const a=n.geometry?.attributes?.position;if(!a)return;
     for(let i=0;i<a.count;i++){
       v.fromBufferAttribute(a,i).applyMatrix4(n.matrixWorld).sub(aim);
       const x=Math.abs(v.x*basis[0]+v.y*basis[1]+v.z*basis[2]);
       const y=Math.abs(v.x*basis[4]+v.y*basis[5]+v.z*basis[6]);
       const z=v.x*basis[8]+v.y*basis[9]+v.z*basis[10];
       distance=Math.max(distance,z+Math.max(x/(safeX*tan*aspect),y/(safeY*tan)))
     }
   });
   pos.copy(aim).addScaledVector(dir,distance)
 }
 camera.position.copy(pos);controls.update();live.refresh()
}

export function measuring(live,signal,notify){
 const $=id=>document.getElementById(id);
 const {canvas,camera,controls,mesh}=live,points=[];
 const ray=new T.Raycaster(),busy=new Set();
 let down,active=false;
 function draw(){
   if(!active)return;
   camera.updateMatrixWorld();
   const w=canvas.clientWidth,h=canvas.clientHeight;
   const xy=points.map(p=>p.clone().project(camera));
   const line=$('ruler').querySelector('line'),text=$('ruler').querySelector('text');
   $('ruler').hidden=!xy.length;$('ruler').toggleAttribute('hidden',!xy.length);
   const show=xy.length===2&&xy.every(p=>Math.abs(p.z)<1);
   $('distance').textContent=points.length===2?(1000*points[0].distanceTo(points[1])).toFixed(2)+' mm':points.length?'请点选终点':'请点选起点';
   line.style.display=text.style.display=show?'':'none';
   $('ruler').querySelectorAll('circle').forEach((c,i)=>{
     const p=xy[i];
     c.style.display=p&&Math.abs(p.z)<1?'':'none';
     if(!p)return;
     const x=(1+p.x)*w/2,y=(1-p.y)*h/2;
     c.setAttribute('cx',x);c.setAttribute('cy',y);line.setAttribute('x'+(i+1),x);line.setAttribute('y'+(i+1),y)
   });
   if(show){
    text.setAttribute('x',Math.min(w-45,Math.max(45,(2+xy[0].x+xy[1].x)*w/4)));
    text.setAttribute('y',Math.min(h-25,Math.max(25,(2-xy[0].y-xy[1].y)*h/4-10)));
    text.textContent=$('distance').textContent
   }
 }
 const clear=()=>{points.length=0;$('ruler').setAttribute('hidden','');draw()};
 const enable=b=>{
   active=b;clear();$('measurebar').hidden=!b;
   document.body.classList.toggle('measuring',b)
 };
 canvas.addEventListener('pointerdown',e=>{
   busy.add(e.pointerId);down=active&&busy.size===1&&e.button===0?[e.clientX,e.clientY]:null
 },{signal});
 canvas.addEventListener('pointercancel',e=>{busy.delete(e.pointerId);down=null},{signal});
 canvas.addEventListener('pointerup',e=>{
   busy.delete(e.pointerId);
   if(!active||!down||busy.size||Math.hypot(down[0]-e.clientX,down[1]-e.clientY)>5)return;
   down=null;
   const r=canvas.getBoundingClientRect(),x=2*(e.clientX-r.left)/r.width-1,y=1-2*(e.clientY-r.top)/r.height;
   ray.setFromCamera({x,y},camera);
   const hit=ray.intersectObject(mesh,true).find(p=>p.object.visible);
   if(!hit){notify('请点在实体表面，避开通风孔');return}
   if(points.length===2)points.length=0;points.push(hit.point);draw()
 },{signal});
 controls.addEventListener('change',draw);window.addEventListener('resize',draw,{signal});
 signal.addEventListener('abort',()=>{enable(false);controls.removeEventListener('change',draw)},{once:true});
 $('erase').onclick=clear;
 return {clear,enable,get active(){return active}}
}
