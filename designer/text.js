// Trace actual local font outlines from the browser canvas. Coordinates in mm.
function simplify(points,eps){
 if(points.length<3)return points;
 const [x,y]=points[0],[x1,y1]=points.at(-1),u=x1-x,v=y1-y;
 let max=0,k=0;
 for(let i=1;i<points.length-1;i++){
  const a=points[i][0]-x,b=points[i][1]-y;
  let t=Math.max(0,Math.min(1,(a*u+b*v)/(u*u+v*v||1)));
  let d=(a-u*t)**2+(b-v*t)**2;
  if(d>max){max=d;k=i}
 }
 if(max<eps*eps)return [points[0],points.at(-1)];
 return simplify(points.slice(0,k+1),eps).slice(0,-1).concat(simplify(points.slice(k),eps))
}
const memo=new Map();
export function glyphs(t){
 if(!t.text.trim())return [];
 let key=JSON.stringify([t.text,t.size,t.tracking,t.bold,t.font]);
 if(memo.has(key))return memo.get(key);
 const c=document.createElement('canvas'),h=172,px=112/t.size;
 const css=(t.bold?'700 ':'400 ')+'112px "'+t.font+'", "Microsoft YaHei", sans-serif';
 const ctx=c.getContext('2d',{willReadFrequently:true});ctx.font=css;
 const widths=Array.from(t.text,x=>ctx.measureText(x).width+t.tracking*px);
 const w=Math.ceil(widths.reduce((a,b)=>a+b,0)+60);
 if(w>8500)throw Error('文字过长');
 c.width=w;c.height=h;ctx.font=css;ctx.textBaseline='alphabetic';ctx.fillStyle='#fff';
 let x=24;
 Array.from(t.text).forEach((z,i)=>{ctx.fillText(z,x,125);x+=widths[i]});
 const rgba=ctx.getImageData(0,0,w,h).data,at=(x,y)=>x>=0&&y>=0&&x<w&&y<h?rgba[(y*w+x)*4+3]:0;
 const lines=new Map(),points=new Map();
 // Marching squares, y up. Filled contours wind counterclockwise, counters clockwise.
 for(let y=0;y<h-1;y++)for(let x=0;x<w-1;x++){
  const val=[at(x,y),at(x+1,y),at(x+1,y+1),at(x,y+1)];
  const code=val.reduce((m,v,i)=>m|((v>127?1:0)<<i),0);
  if(!code||code===15)continue;
  const edges=[(y*w+x)*2,(y*w+x+1)*2+1,((y+1)*w+x)*2,(y*w+x)*2+1];
  const ends=[[x,y],[x+1,y],[x+1,y+1],[x,y+1]];
  let start=[],finish=[];
  for(let j=0;j<4;j++){
   let k=(j+1)%4;
   if((val[j]>127)===(val[k]>127))continue;
   const f=(127.5-val[j])/(val[k]-val[j]);
   points.set(edges[j],ends[j].map((a,index)=>a+f*(ends[k][index]-a)));
   (val[j]>127?start:finish).push(j)
  }
  for(const j of start){
   const k=finish.length===1?finish[0]:(j+3)%4;
   lines.set(edges[k],edges[j]);
  }
 }
 let loops=[],minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
 while(lines.size){
  let a=lines.keys().next().value,g=[];
  while(lines.has(a)){
   const [x,y]=points.get(a);
   minX=Math.min(x,minX);maxX=Math.max(x,maxX);minY=Math.min(y,minY);maxY=Math.max(y,maxY);
   g.push([x,y]);let next=lines.get(a);lines.delete(a);a=next
  }
  if(g.length>4){
   let s=simplify(g.concat([g[0]]),.47).slice(0,-1);
   if(s.length>=3)loops.push(s);
  }
 }
 const result=loops.map(g=>g.map(([x,y])=>[(x-(minX+maxX)/2)/px,((minY+maxY)/2-y)/px]));
 if(memo.size>30)memo.clear();memo.set(key,result);return result
}
