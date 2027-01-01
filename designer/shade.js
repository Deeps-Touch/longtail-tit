// Split shading normals across sharp seams. Never write into print coordinates.
export function smooth(V,F){
 const n=V.length/3,ids=new Uint32Array(F.length);
 let count=n,cap=n+Math.ceil(n*.4)+128;
 let P=new Float32Array(cap*3),N=new Float32Array(cap*3),next=new Int32Array(cap),base=new Uint32Array(cap);
 P.set(V);
 for(let i=0;i<n;i++)base[i]=i;
 function expand(a,m){const dst=new a.constructor(m);dst.set(a);return dst}
 function push(i,at,x,y,z,w){
  let u=i;
  for(;;){
   let a=3*u,A=N[a],B=N[a+1],C=N[a+2],d=A*x+B*y+C*z;
   if(d>=0&&d*d>=(A*A+B*B+C*C)*.68){
    N[a]=A+x*w;N[a+1]=B+y*w;N[a+2]=C+z*w;ids[at]=u;return
   }
   if(next[u]===0){
    if(count===cap){cap=Math.ceil(cap*1.5);P=expand(P,cap*3);N=expand(N,cap*3);next=expand(next,cap);base=expand(base,cap)}
    const b=count*3;base[count]=i;P[b]=V[3*i];P[b+1]=V[3*i+1];P[b+2]=V[3*i+2];next[u]=count++
   }
   u=next[u]
  }
 }
 for(let i=0;i<F.length;i+=3){
  const a=F[i]*3,b=F[i+1]*3,c=F[i+2]*3;
  let u=V[b]-V[a],v=V[b+1]-V[a+1],w=V[b+2]-V[a+2],x=V[c]-V[a],y=V[c+1]-V[a+1],z=V[c+2]-V[a+2];
  const A=v*z-w*y,B=w*x-u*z,C=u*y-v*x,L=Math.sqrt(A*A+B*B+C*C)||1;
  const r=u*x+v*y+w*z,alpha=Math.atan2(L,r),beta=Math.atan2(L,u*u+v*v+w*w-r);
  push(F[i],i,A/L,B/L,C/L,alpha);push(F[i+1],i+1,A/L,B/L,C/L,beta);push(F[i+2],i+2,A/L,B/L,C/L,Math.max(1e-7,Math.PI-alpha-beta))
 }
 for(let i=0;i<count*3;i+=3){const r=Math.sqrt(N[i]**2+N[i+1]**2+N[i+2]**2)||1;N[i]/=r;N[i+1]/=r;N[i+2]/=r}
 return {xyz:P.slice(0,count*3),normals:N.slice(0,count*3),ids,base:base.slice(0,count)}
}
