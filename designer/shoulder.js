// The two loops are *only* for the verified original hy STL. Reproduce with rev/patch.py.
// The seam is directed exactly as the removed triangles. Both surfaces use the
// same boundary indices, no overlapping solids, UV displacement or normal workarounds.
import {smooth} from './fittings.js?v=14';
const original='0132b4fa24e1e0a41e3e7043b548a673511fac1ad0ff621e6ecaa6a86883c0c0';
const loops=[{"sign":1,"flip":false,"a":177407,"top":[177534,178546,179525,180849,181740,182809],"side":[183103,183104,183105,183106,183109],"deep":[180293,181203,182089,183109],"foot":[180359,180358,180356,180355],"lower":[177408,177904,178408,178900,179370,179880,179988,180091,180179,180244,180282],"remove":[417148,417368,417384,417385,417386,417387,417390,417391,417394,417395,417396,417397,417398,417399,417401,417402,417403,417404,417405,417406,417407,417408,417409,417410,417411,417416,417417,417418,417419,417420,417421,417422,417423,417424,417425,417426,417427,417428,417430,417431,417432,417433,417434,417435,417436,417437,417438,417439,417440,417441,417442,417443,417444,417445,417446,417447,417448,417449,417450,417451,417452,417453,417454,417455,417456,417457,417458,417459,417460,417461,417462,417465,417466,417467,417468,417469,417470,417471,417472,417477,417618,417619,417620,417621,417622,417623,417624,417625,417627,417628,417629,417630,417631,417632]},{"sign":-1,"flip":true,"a":120034,"top":[120213,119015,117897,116347,115324,114374,113281],"side":[114000,114001,114004,114006,114008],"deep":[116607,115883,114924,114008],"foot":[116674,116672,116671],"lower":[120035,119403,118871,118383,117757,117185,117046,116921,116793,116654,116617],"remove":[142998,142999,143003,143004,143005,143006,143013,143014,143015,143016,143110,143114,143150,143151,143152,143154,143155,143156,143157,143158,143159,143160,143161,143162,143163,143164,143165,143166,143167,143168,143169,143170,143171,143172,143173,143174,143175,143176,143177,143178,143179,143180,143181,143182,143183,143184,143185,143186,143187,143188,143189,143190,143191,143192,143193,143194,143195,143196,143197,143198,143199,143200,143201,143202,143203,143204,143205,143206,143207,143208,143209,143210,143211,143212,143213,143214,143215,143218,143219,143220,143232,143233,143234,143235,143236,143237,143238,143239,143240,143241,143242,143243,143244,143245,143246,143247,143248,143249,143250,143251,143252,143253,143254,143255,143256,143257,143258,143260,143261,143263,143265,143266,143267,143268,143269,143272,143273,143274]}];
export function hardSeat(p,x){return x<0?p.hardL:p.hardH}
export function restoreLip(local,warped,p){
 const [x,y,z]=local;
 if(!hardSeat(p,x)||Math.abs(x)<24.04996)return;
 // The high rail belongs to the shell, the low rail to the tongue backing.
 // Above the tangent joint release the rim from the old sideways height blend.
 if(Math.abs(x)<24.05005&&(y>-.61||z<-1.65+.20*Math.min(0,y+2)))return;
 warped[2]=z+(warped[2]-z)*smooth((-y-7)/8.25)
}
export function shoulder(b,p,q,F,m){
 if(!p.hardL&&!p.hardH)return;
 if(b.key!=='hy'||b.sha!==original)throw Error('该基准未标定锁舌根部侧边');
 for(const l of loops){
  const {sign,a,top,side,deep,foot,lower}=l;
  if(!hardSeat(p,sign))continue;
  const ext=p.shift+sign*m.w,local=i=>F.local(q.get(i));
  const put=(x,y,z)=>q.put(F.global([x,y,z]));
  const tri=(i,j,k)=>l.flip?q.tri(i,k,j):q.tri(i,j,k);
  const fan=(i,ring)=>{for(let j=1;j<ring.length;j++)tri(i,ring[j-1],ring[j])};
  const row=(u,v)=>{for(let i=1;i<u.length;i++){
   tri(u[i-1],u[i],v[i]);tri(u[i-1],v[i],v[i-1]);
  }};
  for(const i of l.remove)q.drop(i);
  // Extend the exact tongue section by 0.034 mm to the original stop station.
  const Y=-.625;
  const rim=[a,...lower.slice(1).map(i=>{
   const [x,y,z]=local(i);return put(x,Y,z+(Y-y)*m.angle)
  })];
  row(rim,lower);
  const c=local(side[0]),h=c[2]+.115;
  if(h-local(rim.at(-1))[2]<.06)throw Error('舌侧已高过壳口，请增加下移或降低端部后再选硬直角');
  // Flat first strip in both directions makes a true 90-degree step at the shoulder.
  const ys=[Y,-.669,-.755,-.94],zs=[h,h,h-.030,h-.168];
  const grid=ys.map((y,j)=>{
   const [x2,y2,z2]=local(side[j]),z=zs[j];
   return [put(ext,y,z),put(ext+(x2-ext)*.29,y,z),put(ext+(x2-ext)*.66,y+.43*(y2-y),z+.43*(z2-z)),side[j]]
  });
  grid.push(deep);
  for(let i=1;i<grid.length;i++)row(grid[i-1],grid[i]);
  const corner=grid[0][0];
  // Stop plane, shell underside, and tongue flank meet at one common vertex.
  fan(corner,[...rim.slice().reverse(),...top,...grid[0].slice(1).reverse()]);
  const tail=local(foot.at(-1)),edge=local(rim.at(-1));
  const mid=put(ext,-1.17,tail[2]*.42+edge[2]*.58);
  fan(mid,[...grid.map(row=>row[0]),...foot,lower.at(-1),rim.at(-1),corner])
 }
}
