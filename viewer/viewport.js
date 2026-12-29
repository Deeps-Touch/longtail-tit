import * as T from 'three';
import {OrbitControls} from '../vendor/OrbitControls.js';

const vec = (...xyz)=>new T.Vector3(...xyz);
export function meshView(host,onTouch,onPick,onRender) {
  const renderer=new T.WebGLRenderer({antialias:true,alpha:true});
  renderer.localClippingEnabled=true;
  const canvas=renderer.domElement;
  host.append(canvas);
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(34,1,.25,2800);
  camera.up.set(0,0,-1);
  const controls=new OrbitControls(camera,canvas);
  controls.enableDamping=true;
  controls.dampingFactor=.145;
  controls.rotateSpeed=.72;
  controls.minDistance=14; controls.maxDistance=1850;controls.autoRotateSpeed=.88;
  const shell=new T.Mesh(new T.BufferGeometry(),new T.MeshStandardMaterial({
    roughness:.68,metalness:.06,color:0xc2d3cb,side:T.DoubleSide
  }));
  const wire=new T.LineSegments(new T.BufferGeometry(),new T.LineBasicMaterial({
    color:0xe87f40,depthTest:false,transparent:true,opacity:.91
  }));
  wire.renderOrder=20;wire.visible=false;
  const rod=new T.Group(),shadow=new T.Mesh(new T.PlaneGeometry(1,1));
  scene.add(shell,wire,rod,shadow,camera);
  // Lighting follows the camera, keeping the inside legible when flipped over.
  const light=(rgb,intensity,p)=>{
    const l=new T.DirectionalLight(rgb,intensity);
    l.position.set(...p);camera.add(l,l.target);
    l.target.position.set(0,0,-1);
  };
  light(0xfff2df,2.25,[-4,5,2]); light(0xe6f0ff,.7,[4,1,1]); light(0xfff9e7,2.1,[1,3,-6]);
  scene.add(new T.AmbientLight(0xf2faf7,.78));
  const occlusion=document.createElement('canvas');
  occlusion.width=occlusion.height=256;
  const ctx=occlusion.getContext('2d'),gra=ctx.createRadialGradient(128,128,0,128,128,128);
  gra.addColorStop(0,'#1a38294a');gra.addColorStop(.45,'#1a382930');gra.addColorStop(1,'#1a382900');
  ctx.fillStyle=gra;ctx.fillRect(0,0,256,256);
  const shade=new T.CanvasTexture(occlusion);
  shadow.material.dispose();shadow.material=new T.MeshBasicMaterial({map:shade,transparent:true,depthWrite:false,side:T.BackSide});
  // The rod is display-only. Each 26 mm threaded end is represented by a
  // ridged surface of revolution, not printable helical thread geometry.
  const steel=new T.MeshStandardMaterial({color:0x8f999d,metalness:.43,roughness:.42});
  const profile=[new T.Vector2(0,-37.5)];
  for (const start of [-37.5,11.5]) {
    for (let j=0;j<52;++j) {
      profile.push(new T.Vector2(1.28,start+.5*j),new T.Vector2(1.5,start+.5*j+.22),new T.Vector2(1.5,start+.5*j+.34));
    }
    profile.push(new T.Vector2(1.5,start+26));
  }
  profile.push(new T.Vector2(0,37.5));
  const spindle=new T.Mesh(new T.LatheGeometry(profile,36),steel);
  spindle.rotation.z=Math.PI/2;rod.add(spindle);
  const cut=new T.Plane(vec(0,0,-1),0);
  let frame=0,stopped=false,data,high,lastView=0,prevW=0,prevH=0;
  function refresh(){if(!frame&&!stopped)frame=requestAnimationFrame(tick)}
  function tick(){
    frame=0;
    if(!data||stopped)return;
    controls.update();
    if(controls.autoRotate)refresh();
    renderer.render(scene,camera);
    onRender(camera);
  }
  controls.addEventListener('change',refresh);
  controls.addEventListener('start',()=>{lastView=-1;onTouch()});
  function resize(){
    const w=Math.max(1,host.clientWidth),h=Math.max(1,host.clientHeight);
    camera.aspect=w/h;camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(devicePixelRatio,high?2:1.45,Math.sqrt((high?3900000:1800000)/(w*h))));
    renderer.setSize(w,h,false);
    const refit=prevW!==w||prevH!==h;
    prevW=w;prevH=h;
    if(refit&&lastView>=0)view(lastView);
    refresh();
  }
  const ro=new ResizeObserver(resize);ro.observe(host);
  function view(index){
    if(!data)return;
    lastView=index;
    const target=index===4?vec(...data.ear):vec(0,0,data.size[2]*.49);
    const dir=[vec(.78,-1.02,-.91),vec(0,-.001,-1),vec(0,-.001,1),vec(1,0,0),vec(.24,-1,-.37)][index].normalize();
    camera.position.copy(target).addScaledVector(dir,520);camera.lookAt(target);camera.updateMatrixWorld();
    // Fit all vertices within the unobstructed part of the viewport.
    const tan=Math.tan(camera.fov*Math.PI/360);
    const mat=camera.matrixWorld.elements, {p}=data;
    let distance=0;
    const narrow=host.clientWidth<620;
    const pure=!!host.closest('.pure');
    const maxX=tan*camera.aspect*(pure ? .87 : narrow ? .68 : .80);
    const maxY=tan*(pure ? .84 : Math.min(.74,1-197/host.clientHeight));
    if(index===4)distance=Math.max(48/maxX,26/maxY);
    else for(let i=0;i<p.length;i+=3){
      const x=p[i]-target.x,y=p[i+1]-target.y,z=p[i+2]-target.z;
      const proj=j=>mat[j]*x+mat[j+1]*y+mat[j+2]*z;
      distance=Math.max(distance,proj(8)+Math.max(Math.abs(proj(0))/maxX,Math.abs(proj(4))/maxY));
    }
    controls.target.copy(target);camera.position.copy(target).addScaledVector(dir,distance);
    controls.update();refresh();
  }
  function setData(next,isHigh,reset=false) {
    data=next;high=isHigh;
    const g=displayGeometry(data.p,data.faces);g.computeBoundingSphere();
    shell.geometry.dispose();shell.geometry=g;
    rod.position.fromArray(data.ear);
    shadow.scale.set(data.size[0]*1.6,data.size[1]*1.36,1);shadow.position.z=data.size[2]+3;
    resize();
    if(reset)view(0);else if(lastView===4)view(4);else refresh();
  }
  function section(result,showHardware){
    rod.visible=!result&&showHardware;
    shadow.visible=!result;
    wire.visible=!!result;
    shell.material.clippingPlanes=result?[cut]:[];
    if(result){
      cut.constant=result.z;
      const pts=[];
      for(const path of result.paths)for(let i=1;i<path.length;++i)pts.push(...path[i-1],result.z,...path[i],result.z);
      wire.geometry.dispose();wire.geometry=new T.BufferGeometry();
      wire.geometry.setAttribute('position',new T.Float32BufferAttribute(pts,3));
    }
    refresh();
  }
  const ray=new T.Raycaster();
  const pointers=new Set();
  let start;
  canvas.addEventListener('pointerdown',e=>{
    pointers.add(e.pointerId);
    start=pointers.size===1&&e.button===0?[e.clientX,e.clientY]:null;
  });
  canvas.addEventListener('pointercancel',e=>{pointers.delete(e.pointerId);start=null});
  canvas.addEventListener('pointerup',e=>{
    pointers.delete(e.pointerId);
    if(!start||Math.hypot(start[0]-e.clientX,start[1]-e.clientY)>5)return;
    start=null;
    if(!host.closest('.measuring'))return;
    const b=canvas.getBoundingClientRect();
    camera.updateMatrixWorld();
    ray.setFromCamera(new T.Vector2((e.clientX-b.left)*2/b.width-1,1-(e.clientY-b.top)*2/b.height),camera);
    onPick(ray.intersectObject(shell,false)[0]?.point);
  });
  return {
    setData,section,view,refresh,camera,controls,
    adjust(f){camera.position.sub(controls.target).multiplyScalar(f).add(controls.target);controls.update();refresh()},
    setMode(m){controls.autoRotate=m==='turn';refresh()},
    dispose(){
      stopped=true;
      cancelAnimationFrame(frame);ro.disconnect();controls.dispose();shade.dispose();
      scene.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});
      renderer.dispose();renderer.forceContextLoss();canvas.remove();
    }
  };
}

// Split normals at sharp creases without splitting the export mesh. Use the
// indexed incidence lists rather than a spatial tolerance near thin walls.
function displayGeometry(p,f){
  const head=new Int32Array(p.length/3).fill(-1),next=new Int32Array(f.length);
  const tri=new Float32Array(f.length),xyz=new Float32Array(f.length*3),normal=new Float32Array(xyz.length);
  for(let i=0;i<f.length;i+=3){
    const a=f[i]*3,b=f[i+1]*3,c=f[i+2]*3;
    const u=p[b]-p[a],v=p[b+1]-p[a+1],w=p[b+2]-p[a+2];
    const r=p[c]-p[a],s=p[c+1]-p[a+1],t=p[c+2]-p[a+2];
    const x=v*t-w*s,y=w*r-u*t,z=u*s-v*r;
    const k=1/(Math.sqrt(x*x+y*y+z*z)||1);
    tri[i]=x*k;tri[i+1]=y*k;tri[i+2]=z*k;
    for(let j=i;j<i+3;++j){next[j]=head[f[j]];head[f[j]]=j}
  }
  for(let j=0;j<f.length;++j){
    const a=3*f[j],b=3*j,i=j-j%3;
    xyz[b]=p[a];xyz[b+1]=p[a+1];xyz[b+2]=p[a+2];
    let x=0,y=0,z=0;
    for(let n=head[f[j]];n>=0;n=next[n]){
      const m=n-n%3;
      if(tri[i]*tri[m]+tri[i+1]*tri[m+1]+tri[i+2]*tri[m+2]>.67){x+=tri[m];y+=tri[m+1];z+=tri[m+2]}
    }
    const k=1/(Math.sqrt(x*x+y*y+z*z)||1);
    normal[b]=x*k;normal[b+1]=y*k;normal[b+2]=z*k;
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.BufferAttribute(xyz,3));
  g.setAttribute('normal',new T.BufferAttribute(normal,3));
  return g;
}

