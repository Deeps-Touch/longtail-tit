import {smooth} from './shade.js';
import * as THREE from 'three';
import {OrbitControls} from '../vendor/OrbitControls.js';
import * as G from './surface.js';
const V3=a=>new THREE.Vector3(...a);
export class View {
 constructor(canvas,overlay,draw){
  this.canvas=canvas;this.ctx=overlay.getContext('2d');this.draw=draw;
  const r=this.r=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true,preserveDrawingBuffer:true});
  r.setPixelRatio(Math.min(window.devicePixelRatio||1,1.75));r.setClearColor(0x000000,0);
  const scene=this.scene=new THREE.Scene();
  const camera=this.camera=new THREE.OrthographicCamera(-200,200,200,-200,.1,4200);camera.position.set(0,-180,740);camera.up.set(0,1,0);
  const controls=this.controls=new OrbitControls(camera,canvas);controls.minZoom=.23;controls.maxZoom=38;
  controls.zoomToCursor=true;controls.screenSpacePanning=true;
  controls.addEventListener('change',()=>this.request());
  this.ray=new THREE.Raycaster();
  scene.add(camera);
  // Camera-relative studio light, with a cool fill on the inner slopes.
  this.mat=new THREE.ShaderMaterial({uniforms:{keySide:{value:-1}},side:THREE.DoubleSide,vertexColors:true,vertexShader:`
    varying vec3 n;varying vec3 v;varying vec3 tint;
    void main(){ n=normalMatrix*normal;vec4 p=modelViewMatrix*vec4(position,1.);v=p.xyz;tint=color;gl_Position=projectionMatrix*p; }
  `,fragmentShader:`
    uniform float keySide;
    varying vec3 n;varying vec3 v;varying vec3 tint;
    void main(){
     vec3 face=normalize(cross(dFdx(v),dFdy(v)));
     vec3 N=normalize(n);if(!gl_FrontFacing)N=-N;
     float g=dot(N,face);N=normalize(mix(face,N,smoothstep(.48,.91,g)));
     vec3 key=normalize(vec3(keySide*.55,.76,.60)), fill=normalize(vec3(.72,-.52,.29));
     float light=dot(N,key),edge=pow(1.-max(0.,N.z),2.);
     vec3 base=mix(vec3(.071,.125,.123),vec3(.965,.955,.876),smoothstep(-.49,1.,light));
     base+=vec3(.072,.082,.095)*max(0.,dot(N,fill));
     base+=.12*pow(max(0.,dot(N,normalize(key+vec3(0.,0.,1.)))),38.);
     base*=.94-.26*edge;
     base*=.80+.24*max(0.,N.z); base*=.94+.07*clamp((v.z+790.)/160.,-.7,1.);
     gl_FragColor=vec4(base*tint,1.);
     #include <colorspace_fragment>
    }`});
  this.root=new THREE.Mesh(new THREE.BufferGeometry(),this.mat);this.root.frustumCulled=false;scene.add(this.root);
  this.gCache=new Map();
  new ResizeObserver(()=>this.resize()).observe(canvas.parentNode);this.resize();
 }
 resize(){
  let {width,height}=this.canvas.parentNode.getBoundingClientRect();
  this.w=Math.max(1,width);this.h=Math.max(1,height);
  const ratio=Math.min(2,window.devicePixelRatio||1);
  this.ctx.canvas.width=this.w*ratio;this.ctx.canvas.height=this.h*ratio;this.ctx.setTransform(ratio,0,0,ratio,0,0);
  this.r.setSize(this.w,this.h,false);
  const k=Math.max((this.size||300)*1.18/this.w,(this.size||300)*1.24/this.h);
  Object.assign(this.camera,{left:-this.w*k/2,right:this.w*k/2,top:this.h*k/2,bottom:-this.h*k/2});
  this.camera.updateProjectionMatrix();this.request()
 }
 geometry(obj){
  if(this.gCache.has(obj))return this.gCache.get(obj);
  const {xyz,normals,ids}=smooth(obj.V,obj.F);
  let g=new THREE.BufferGeometry();g.setIndex(new THREE.BufferAttribute(ids,1));
  g.setAttribute('position',new THREE.BufferAttribute(xyz,3));g.setAttribute('normal',new THREE.BufferAttribute(normals,3));g.computeBoundingBox();g.computeBoundingSphere();
  g.setAttribute('color',new THREE.BufferAttribute(new Float32Array(xyz.length).fill(1),3));
  this.gCache.set(obj,g);return g
 }
 reset(b){
  this.gCache.forEach(g=>g.dispose());this.gCache.clear();
  this.chartImage=null;this.mapZoom=1;this.shift=[0,0];this.toggleMap?.(false);this.b=b;this.base={V:b.V.subarray(0,3*b.n),F:b.F,lock:b.lock};
  let g=this.geometry(this.base);this.center=g.boundingBox.getCenter(new THREE.Vector3());
  this.size=Math.max(...g.boundingBox.getSize(new THREE.Vector3()).toArray());
  this.show(this.base);this.resize();this.preset('inner');
 }
 show(obj){
  if(!obj)return;
  this.obj=obj;this.root.geometry=this.geometry(obj);
  while(this.gCache.size>4){let o=Array.from(this.gCache.keys()).find(q=>q!==this.base&&q!==obj);this.gCache.get(o).dispose();this.gCache.delete(o)}
  this.request()
 }
 tint(enabled){
  const {lock}=this.b,F=this.geometry(this.base).index.array;
  let attr=this.geometry(this.base).attributes.color;attr.array.fill(1);
  if(enabled)for(let i=0;i<lock.length;i++)if(lock[i]){
   for(let j=0;j<3;j++)attr.setXYZ(F[i*3+j],1.08,.48,.235)
  }
  attr.needsUpdate=true;this.request()
 }
 preset(mode){
  this.mat.uniforms.keySide.value=-1;
  if(this.flat&&mode==='fit'){this.shift=[0,0];this.mapZoom=1;this.request();return}
  this.toggleMap?.(false);
  let a={inner:[.12,-.30,1],outer:[.03,.28,-1],side:[1,.01,.12],tail:[0,1,.34],top:[0,0,1]}[mode];
  let c=this.camera;c.near=.1;c.far=4200;
  if(a){this.orientation=mode;c.up.set(0,1,0);if(mode==='side'||mode==='tail')c.up.set(0,0,1);c.position.copy(this.center).add(V3(a).normalize().multiplyScalar(780))}
  else c.position.sub(this.controls.target).normalize().multiplyScalar(780).add(this.center);
  this.controls.target.copy(this.center);c.zoom=1;c.updateProjectionMatrix();this.controls.update();this.request();
 }
 focus(uv,zoom=3){
  this.toggleMap?.(false);
  this.mat.uniforms.keySide.value=-1;this.orientation='local';
  let p=V3(G.position(this.b,uv)),d=this.b.plane?V3(this.b.plane[2]):V3(G.dir(uv));
  this.camera.up.set(0,1,0);
  if(Math.abs(d.y)>.92)this.camera.up.set(0,0,Math.sign(d.y));
  this.camera.position.copy(p).addScaledVector(d,-740);this.camera.near=679;this.camera.far=4200;this.controls.target.copy(p);this.camera.zoom=zoom;
  this.camera.updateProjectionMatrix();this.controls.update();this.request();
 }
 request(){
  if(!this.queued)this.queued=requestAnimationFrame(()=>{this.queued=null;this.render()})
 }
 render(){
  if(!this.obj)return;
  if(!this.flat)this.r.render(this.scene,this.camera);
  for(const btn of document.querySelectorAll('#views button'))btn.classList.toggle('active',btn.dataset.act===(this.flat?'map':this.orientation));
  const c=this.ctx;c.clearRect(0,0,this.w,this.h);
  const ppm=this.w*this.camera.zoom/(this.camera.right-this.camera.left);
  let mm=[.5,1,2,5,10,20,50,100,200,500].find(n=>n*ppm>46)||500;
  let el=document.querySelector('#scale');el.style.display=this.flat?'none':'';el.style.width=mm*ppm+'px';el.innerHTML='<span>'+mm+' mm</span>';
  this.draw?.(this,c)
 }
 world(p){if(this.flat)return this.onMap(G.fromPoint(this.b,p));const r=V3(p).project(this.camera);return [(r.x+1)*this.w/2,(1-r.y)*this.h/2]}
 screen(u,depth){if(this.flat)return this.onMap(u);return this.world(G.position(this.b,u,depth))}
 local(e){const r=this.canvas.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]}
 pick(xy,ghost=true){
  if(this.flat){const uv=this.offMap(xy);return G.sample(this.b,uv)[3]>.3?{uv,xyz:G.position(this.b,uv),normal:G.mul(G.dir(uv),-1)}:null}
  this.ray.near=this.camera.near;this.ray.setFromCamera(new THREE.Vector2(xy[0]*2/this.w-1,1-xy[1]*2/this.h),this.camera);
  const hit=this.ray.intersectObject(this.root,false)[0],b=this.b;
  if(hit){
   const xyz=hit.point.toArray(),u=G.fromPoint(b,xyz);
   return {xyz,uv:u,normal:hit.face.normal.toArray(),id:hit.faceIndex}
  }
  if(!ghost||!b)return null;
  // Empty space inside an old vent can be selected on the fitted reference skin.
  const R=this.ray.ray,O=R.origin.toArray(),D=R.direction.toArray(),t0=G.dot(G.minus(b.center,O),D);
  if(b.plane){
   const t=G.dot(G.minus(b.center,O),b.plane[2])/G.dot(D,b.plane[2]),u=G.fromPoint(b,G.plus(O,G.mul(D,t)));
   return G.sample(b,u)[3]>0?{uv:u}:null
  }
  let prev=0;
  for(let t=t0-210;t<t0+212;t+=3){
   const p=G.plus(O,G.mul(D,t)),u=G.fromPoint(b,p),[a,,h,m]=G.sample(b,u),d=G.dist(p,b.center)-a;
   if(m>.65&&prev*d<0){
    let x=G.plus(O,G.mul(D,t-3*d/(d-prev)));
    return {uv:G.fromPoint(b,x),xyz:x}
   }
   prev=m>.65?d:0
  }
  return null
 }
}
