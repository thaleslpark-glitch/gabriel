/* =====================================================================
   LENDAS DO ORIENTE v6 — FORJA DE PERSONAGENS 6 (núcleo)
   Corpo contínuo com pele mesclada entre ossos (articulações unidas),
   cascas de armadura moldadas ao corpo, vertex colors com degradê,
   mesmo esqueleto de 19 ossos e as mesmas 8 animações do jogo.
   Tudo é geometria original gerada em código (Three.js r128).
   ===================================================================== */
(function(){
'use strict';
const T=THREE;
const F6=window.F6={version:'6.0',qualityScale:1.14};
const TAU=Math.PI*2;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const lerp=(a,b,t)=>a+(b-a)*t;
const sstep=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
const gauss=(x,c,w)=>Math.exp(-((x-c)/w)*((x-c)/w));
const col=c=>c instanceof T.Color?c.clone():new T.Color(c==null?'#ffffff':c);
const lin=c=>col(c).convertSRGBToLinear();
const shade=(c,k)=>{const o=col(c).multiplyScalar(k);o.r=Math.min(1,o.r);o.g=Math.min(1,o.g);o.b=Math.min(1,o.b);return o;};
const hexOf=c=>'#'+col(c).getHexString();
const mixC=(a,b,t)=>col(a).lerp(col(b),t);
Object.assign(F6,{TAU,clamp,lerp,sstep,gauss,col,lin,shade,hexOf,mixC});

// tabela de chaves com interpolação Catmull-Rom (perfis anatômicos)
F6.keyAt=function(keys,x){const n=keys.length;if(x<=keys[0][0])return keys[0].slice(1);if(x>=keys[n-1][0])return keys[n-1].slice(1);
 let i=0;while(i<n-2&&keys[i+1][0]<x)i++;const k0=keys[Math.max(0,i-1)],k1=keys[i],k2=keys[i+1],k3=keys[Math.min(n-1,i+2)];
 const t=(x-k1[0])/(k2[0]-k1[0]),t2=t*t,t3=t2*t,o=[];
 for(let j=1;j<k1.length;j++){const p0=k0[j],p1=k1[j],p2=k2[j],p3=k3[j];o.push(.5*(2*p1+(-p0+p2)*t+(2*p0-5*p1+4*p2-p3)*t2+(-p0+3*p1-3*p2+p3)*t3));}
 return o;};

/* ---------------- materiais por tipo ---------------- */
// env = intensidade do reflexo do ambiente (metais brilham, tecido quase nada)
const KIND={cloth:{r:.88,m:0,env:.3},silk:{r:.38,m:.08,env:.65},skin:{r:.55,m:0,env:.3},hair:{r:.42,m:.06,env:.5},
 metal:{r:.26,m:.9,env:1.35},dark:{r:.34,m:.82,env:1.1},gold:{r:.2,m:1,env:1.45},leather:{r:.62,m:.02,env:.45},fur:{r:.96,m:0,env:.15},
 bone:{r:.68,m:0,env:.35},wood:{r:.82,m:0,env:.25},eye:{r:.1,m:0,env:.9},stone:{r:.94,m:0,env:.15},scale:{r:.4,m:.25,env:.7},
 gem:{r:.08,m:.2,e:.75,env:1.6},glow:{r:.3,m:0,e:2.0,env:.2},flame:{r:.5,m:0,e:2.6,env:0,tr:.85}};
F6.KIND=KIND;
// gradiente vertical automático por tipo (base mais escura → topo mais claro): o "degradê" do estilo
const GRAD={metal:[.5,1.22],dark:[.55,1.25],gold:[.58,1.28],cloth:[.74,1.07],silk:[.7,1.15],skin:[.9,1.04],hair:[.62,1.18],leather:[.72,1.1],fur:[.66,1.12],bone:[.78,1.08],wood:[.7,1.1],stone:[.62,1.12],scale:[.6,1.2]};
function makeMat(kind,color){const k=KIND[kind]||KIND.cloth;
 const m=new T.MeshStandardMaterial({skinning:true,vertexColors:true,color:0xffffff,roughness:k.r,metalness:k.m,side:T.DoubleSide});
 m.envMapIntensity=k.env;if(k.e){m.emissive=lin(color);m.emissiveIntensity=k.e;}
 if(k.tr){m.transparent=true;m.opacity=k.tr;m.depthWrite=false;}
 m.name='f6_'+kind;
 // v9.9 (Claude): relevo procedural no shader — escamas, cota de malha, couro, trama de tecido, metal martelado
 const PAT={scale:1,leather:3,fur:6};/* v9.9b: metal LISO por padrão; a textura 'purpurina' só aparece pelo refino a partir do +9 (RFX no motor) *//* v9.9b: textura "purpurina" de volta, porém LEVE; fica forte do +10 em diante (ver RFX no motor) *//* v9.9b: metal, ouro e malha sem ruído procedural (ficava 'purpurina' e pesado) — só escamas, couro e pelo, suaves *//* v9.9: tecido sem relevo procedural (ficava xadrez/ruidoso de longe) */const pat=PAT[kind];
 if(pat){m.extensions={derivatives:true};m.userData.pat=pat;const prev=m.onBeforeCompile;
  m.onBeforeCompile=function(sh,r){if(prev)prev.call(this,sh,r);
   sh.vertexShader='varying vec3 vOP6;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vOP6=position;');
   sh.fragmentShader='varying vec3 vOP6;\n'+F6.PATGLSL+sh.fragmentShader
    .replace('#include <color_fragment>','#include <color_fragment>\n float pH6=patH6(vOP6,'+pat+'.0);\n diffuseColor.rgb*=mix('+(pat<=2?'.82':pat===5?'.93':'.9')+',1.0,pH6);')
    .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n {vec3 dpx6=dFdx(-vViewPosition),dpy6=dFdy(-vViewPosition);float hx6=dFdx(pH6),hy6=dFdy(pH6);vec3 ra6=cross(dpy6,normal),rb6=cross(normal,dpx6);float det6=dot(dpx6,ra6);vec3 gr6=sign(det6)*(hx6*ra6+hy6*rb6);normal=normalize(abs(det6)*normal-gr6*'+(pat<=2?'.6':pat===5?'.25':pat===3?'.12':'.4')+');}');};
  m.customProgramCacheKey=()=>'f6pat'+pat;}
 // 15/12/2026: LUZ DE CONTORNO (rim) — realça o volume arredondado e a silhueta contra o chão; tira o ar de poliedro facetado
 const RIM={metal:.16,dark:.14,gold:.14,gem:.1,glow:0,flame:0,eye:0}[kind];const rim=RIM==null?.26:RIM;
 if(rim>0){const prev2=m.onBeforeCompile,ck=m.customProgramCacheKey;m.onBeforeCompile=function(sh,r){if(prev2)prev2.call(this,sh,r);
   sh.fragmentShader=sh.fragmentShader.replace('#include <tonemapping_fragment>','{float rim6=pow(1.0-clamp(abs(dot(normalize(normal),normalize(vViewPosition))),0.0,1.0),2.4);gl_FragColor.rgb+=mix(vec3(1.0,.94,.82),diffuseColor.rgb*1.4,.4)*rim6*'+rim.toFixed(2)+';}\n#include <tonemapping_fragment>');};
  m.customProgramCacheKey=function(){return (ck?ck.call(this):'')+'|rim'+rim;};}
 return m;}
F6.PATGLSL=`
float h6(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n6(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h6(i),h6(i+vec2(1,0)),f.x),mix(h6(i+vec2(0,1)),h6(i+vec2(1,1)),f.x),f.y);}
float patH6(vec3 p,float k){
 vec2 q=vec2(atan(p.x,p.z)*.32,p.y);
 if(k<1.5){vec2 s=q*vec2(22.,26.);float row=floor(s.y);s.x+=mod(row,2.)*.5;vec2 f=fract(s)-vec2(.5,.95);float d=length(f*vec2(1.,.9));return clamp(smoothstep(.62,.18,d)*.85+(1.-fract(s.y))*.25,0.,1.);}
 if(k<2.5){vec2 s=q*vec2(34.,40.);float row=floor(s.y);s.x+=mod(row,2.)*.5;vec2 f=fract(s)-.5;float d=length(f);float ring=smoothstep(.12,.02,abs(d-.33));vec2 f2=fract(s+vec2(.5))-.5;float ring2=smoothstep(.12,.02,abs(length(f2)-.33));return max(ring,ring2*.85);}
 if(k<3.5){vec2 r=vec2(q.x*2.6,q.y);return .93+.035*n6(r*vec2(22.,22.))+.035*n6(r*5.+3.);}/* 11/12/2026: grão de couro isotrópico (o ruído esticado na vertical parecia casca de árvore) *//* v10.1: couro suave — o ruído fino (q*90) virava pontilhado preto/marrom 'bugado' de longe */
 if(k<4.5){vec2 s=q*vec2(150.,170.);return .62+.38*abs(sin(s.x)*sin(s.y+sin(s.x*.5)));}
 if(k<5.5){return .78+.22*n6(q*28.)+.06*n6(q*110.);}
 return .6+.4*n6(q*vec2(60.,12.));}
`;

/* ---------------- esqueleto + peças ---------------- */
function Rig6(s){this.bones={};this.list=[];this.parts=[];this.s=s;}
Rig6.prototype.bone=function(name,parent,x,y,z){const b=new T.Bone();b.name=name;b.position.set(x,y,z);if(parent&&this.bones[parent])this.bones[parent].add(b);this.bones[name]=b;this.list.push(b);if(!parent)this.rootBone=b;return b;};
Rig6.prototype.wp=function(name){this.rootBone.updateMatrixWorld(true);const b=this.bones[name]||this.rootBone;return new T.Vector3().setFromMatrixPosition(b.matrixWorld);};
Rig6.prototype.bi=function(name){const b=this.bones[name];return b?this.list.indexOf(b):0;};
// peça rígida — mesma assinatura do Rig antigo (permite reaproveitar chapéus/asas/joias do catálogo)
Rig6.prototype.add=function(bone,geo,kind,color,x=0,y=0,z=0,rx=0,ry=0,rz=0,sx=1,sy=1,sz=1){if(!this.bones[bone])bone='hips';
 const bp=this.wp(bone);const m=new T.Matrix4().compose(new T.Vector3(bp.x+x,bp.y+y,bp.z+z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),new T.Vector3(sx,sy,sz));
 this.parts.push({geo,kind,color:col(color),m,bone:this.bi(bone)});return this;};
// peça rígida com matriz já pronta (espaço do mundo de bind)
Rig6.prototype.addM=function(bone,geo,kind,color,m){this.parts.push({geo,kind,color:col(color),m,bone:this.bi(bone)});return this;};
// peça com pele própria (atributos skinIndex/skinWeight/color já no espaço do mundo)
Rig6.prototype.addS=function(geo,kind,color){this.parts.push({geo,kind,color:col(color||'#ffffff'),skinned:true});return this;};

Rig6.prototype.finish=function(name){
 const root=new T.Group();root.name=name;this.rootBone.updateMatrixWorld(true);
 const groups=new Map();
 for(const p of this.parts){const k=KIND[p.kind]||KIND.cloth;const key=k.e?p.kind+'_'+hexOf(p.color):p.kind;if(!groups.has(key))groups.set(key,[]);groups.get(key).push(p);}
 const pos=[],nor=[],cl=[],ski=[],skw=[],idx=[],gr=[],mats=[],inkW=[];let vo=0;
 // 11/12/2026: peso do contorno por peça — detalhes pequenos (olhos, nariz, boca, sobrancelhas, rebites, fivelas) ficam sem borda preta
 const FACEB=/^(boca|marca|suor|sobr\.|palp\.)/,inkOf=p=>{if(p.noInk)return 0;if(p.skinned)return 1;const bn=(this.list[p.bone]||{}).name||'';if(FACEB.test(bn))return 0;
  const g=p.geo;if(!g.boundingSphere)g.computeBoundingSphere();const sc=new T.Vector3().setFromMatrixScale(p.m);const r=g.boundingSphere.radius*Math.max(sc.x,sc.y,sc.z);
  if(bn==='head'&&r<.07*this.s)return 0;return r<.036*this.s?0:r<.06*this.s?.45:1;};
 const v=new T.Vector3(),nm=new T.Matrix3();
 for(const [key,list] of groups){const start=idx.length;const kind=list[0].kind;const G=GRAD[kind]||[.85,1.05];
  for(const p of list){const g=p.geo;const P=g.attributes.position;if(!g.attributes.normal)g.computeVertexNormals();const N=g.attributes.normal;const C=g.attributes.color;
   let y0=1e9,y1=-1e9;if(!C){for(let i=0;i<P.count;i++){const y=P.getY(i);if(y<y0)y0=y;if(y>y1)y1=y;}}const hy=Math.max(1e-6,y1-y0);
   const base=lin(p.color);const iw=inkOf(p);
   if(!p.skinned)nm.getNormalMatrix(p.m);
   const SI=g.attributes.skinIndex,SW=g.attributes.skinWeight;
   for(let i=0;i<P.count;i++){
    v.fromBufferAttribute(P,i);const ly=v.y;if(!p.skinned)v.applyMatrix4(p.m);pos.push(v.x,v.y,v.z);
    v.fromBufferAttribute(N,i);if(!p.skinned)v.applyMatrix3(nm);v.normalize();nor.push(v.x,v.y,v.z);
    if(C){cl.push(C.getX(i),C.getY(i),C.getZ(i));}else{const k=lerp(G[0],G[1],(ly-y0)/hy);cl.push(Math.min(1,base.r*k),Math.min(1,base.g*k),Math.min(1,base.b*k));}
    inkW.push(iw);if(p.skinned&&SI){ski.push(SI.getX(i),SI.getY(i),SI.getZ(i),SI.getW(i));skw.push(SW.getX(i),SW.getY(i),SW.getZ(i),SW.getW(i));}
    else{ski.push(p.bone,0,0,0);skw.push(1,0,0,0);}}
   if(g.index){const I=g.index.array;for(let i=0;i<I.length;i++)idx.push(I[i]+vo);}else for(let i=0;i<P.count;i++)idx.push(i+vo);
   vo+=P.count;g.dispose&&g.dispose();}
  gr.push([start,idx.length-start,mats.length]);mats.push(makeMat(kind,list[0].color));}
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('color',new T.Float32BufferAttribute(cl,3));
 g.setAttribute('inkW',new T.Float32BufferAttribute(inkW,1));g.setAttribute('skinIndex',new T.Uint16BufferAttribute(ski,4));g.setAttribute('skinWeight',new T.Float32BufferAttribute(skw,4));
 g.setIndex(vo>65535?new T.Uint32BufferAttribute(idx,1):new T.Uint16BufferAttribute(idx,1));gr.forEach(([s,c,m])=>g.addGroup(s,c,m));
 const mesh=new T.SkinnedMesh(g,mats);mesh.name=name+'_corpo';mesh.castShadow=true;mesh.receiveShadow=false;mesh.frustumCulled=false;
 const sk=new T.Skeleton(this.list);root.add(this.rootBone);mesh.bind(sk);root.add(mesh);
 return {root,mesh,verts:vo,tris:idx.length/3,mats:mats.length};};
F6.Rig6=Rig6;

/* ---------------- LOFT: tubo/casca por anéis ----------------
 ring: {c:Vector3, rx, rzF, rzB, w:[[osso,peso],...], wv:(a)=>pesos, cf:(a,j)=>Color(linear), bump:(a)=>dr}
 o: {N:segmentos, front:Vector3 de referência, a0,a1 (casca aberta), thick (espessura), capA, capB} */
const _X=new T.Vector3(1,0,0),_Y=new T.Vector3(0,1,0),_Z=new T.Vector3(0,0,1);
function frames(rings,front){const n=rings.length,out=[];
 for(let i=0;i<n;i++){const a=rings[Math.max(0,i-1)].c,b=rings[Math.min(n-1,i+1)].c;const t=b.clone().sub(a);if(t.lengthSq()<1e-12)t.set(0,-1,0);t.normalize();
  const ref=front||(Math.abs(t.y)>.6?_Z:_Y);let Nx=_X.clone();if(Math.abs(t.dot(_X))>.9)Nx=ref===_Y?_Z.clone():_Y.clone();
  Nx.addScaledVector(t,-t.dot(Nx)).normalize();const F=ref.clone().addScaledVector(t,-t.dot(ref)).addScaledVector(Nx,-Nx.dot(ref));if(F.lengthSq()<1e-8)F.crossVectors(t,Nx);F.normalize();
  out.push({t,N:Nx,F});}
 return out;}
function ringPt(r,fr,a,extra,out){const ca=Math.cos(a),sa=Math.sin(a);const rz=sa>=0?r.rzF:r.rzB;let x=ca*r.rx,f=sa*rz;
 const d=fr.N.clone().multiplyScalar(x).addScaledVector(fr.F,f);const L=d.length()||1;const dn=d.clone().multiplyScalar(1/L);
 const b=(r.bump?r.bump(a):0)+(extra||0);out.copy(r.c).add(d).addScaledVector(dn,b);if(r.dy)out.y+=r.dy(a);return dn;}
// 11/12/2026: recorte de bainha "rasgada" — dentes em V de profundidade irregular (determinístico por semente)
F6.tearJag=function(a,n,seed){const u=(a/TAU+10)*n,i=Math.floor(u),f=u-i;const h=Math.abs(Math.sin(i*91.7+seed*13.1)*437.58)%1,h2=Math.abs(Math.sin(i*27.3+seed*5.7)*921.3)%1;
 const peak=.3+.4*h2,tri=f<peak?f/peak:(1-f)/(1-peak);return Math.pow(tri,1.4)*(.35+.65*h)*(h>.82?1.7:1);};
F6.ringPt=ringPt;F6.frames=frames;
function normW(list,R){const m=new Map();for(const [b,w] of list){if(w<=0)continue;const i=typeof b==='number'?b:R.bi(b);m.set(i,(m.get(i)||0)+w);}
 let arr=[...m.entries()].sort((a,b)=>b[1]-a[1]).slice(0,4);const s=arr.reduce((q,x)=>q+x[1],0)||1;arr=arr.map(([i,w])=>[i,w/s]);while(arr.length<4)arr.push([0,0]);return arr;}
F6.loft=function(R,rings,o={}){
 const M=o.N||14,open=o.a0!=null,a0=open?o.a0:0,a1=open?o.a1:TAU,cols=open?M+1:M,thick=open?(o.thick||0):0;
 const fr=frames(rings,o.front);const pos=[],cl=[],ski=[],skw=[],idx=[];const p=new T.Vector3();
 const pushV=(pt,c,w)=>{pos.push(pt.x,pt.y,pt.z);cl.push(c.r,c.g,c.b);for(const [i,x] of w){ski.push(i);skw.push(x);}};
 const cdef=o.color?lin(o.color):lin('#ffffff');
 const layer=(inset)=>{const base=pos.length/3;
  for(let i=0;i<rings.length;i++){const r=rings[i];const W0=r.w?normW(r.w,R):null;
   for(let j=0;j<cols;j++){const a=open?a0+(a1-a0)*j/M:j/M*TAU;ringPt(r,fr[i],a,-inset,p);
    const c=r.cf?r.cf(a,j,i):(r.c2||cdef);const w=r.wv?normW(r.wv(a),R):W0;pushV(p,c,w);}}
  return base;};
 const quads=(base,flip)=>{for(let i=0;i<rings.length-1;i++)for(let j=0;j<(open?cols-1:cols);j++){const j2=(j+1)%cols;
   const a=base+i*cols+j,b=base+i*cols+j2,c=base+(i+1)*cols+j,d=base+(i+1)*cols+j2;if(flip)idx.push(a,b,c,b,d,c);else idx.push(a,c,b,b,c,d);}};
 const outer=layer(0);quads(outer,false);
 if(thick>0){const inner=layer(thick);quads(inner,true);const RN=rings.length;
  for(let j=0;j<cols-1;j++){// bordas de cima e de baixo
   const oa=outer+j,ob=outer+j+1,ia=inner+j,ib=inner+j+1;idx.push(oa,ob,ia,ob,ib,ia);
   const la=outer+(RN-1)*cols+j,lb=la+1,ma=inner+(RN-1)*cols+j,mb=ma+1;idx.push(la,ma,lb,lb,ma,mb);}
  for(let i=0;i<RN-1;i++){// laterais
   const oa=outer+i*cols,oc=outer+(i+1)*cols,ia=inner+i*cols,ic=inner+(i+1)*cols;idx.push(oa,ia,oc,oc,ia,ic);
   const ob=outer+i*cols+cols-1,od=outer+(i+1)*cols+cols-1,ib=inner+i*cols+cols-1,id=inner+(i+1)*cols+cols-1;idx.push(ob,od,ib,od,id,ib);}}
 if(!open){for(const [cap,ri] of [[o.capA,0],[o.capB,rings.length-1]]){if(!cap)continue;const r=rings[ri];const c0=pos.length/3;
   const cpt=r.c.clone().addScaledVector(fr[ri].t,(ri===0?-1:1)*(typeof cap==='number'?cap:0));pushV(cpt,r.cf?r.cf(0,0,ri):(r.c2||cdef),r.w?normW(r.w,R):normW([[0,1]],R));
   for(let j=0;j<cols;j++){const a=ri*cols+j,b=ri*cols+(j+1)%cols;if(ri===0)idx.push(c0,a,b);else idx.push(c0,b,a);}}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(cl,3));
 g.setAttribute('skinIndex',new T.Float32BufferAttribute(ski,4));g.setAttribute('skinWeight',new T.Float32BufferAttribute(skw,4));g.setIndex(idx);g.computeVertexNormals();
 // orientação: normais para fora
 if(rings.length>2){const P=g.attributes.position,Nn=g.attributes.normal;const i=Math.floor(rings.length/2)*cols+Math.floor(cols/2);
  const vv=new T.Vector3(P.getX(i),P.getY(i),P.getZ(i)).sub(rings[Math.floor(rings.length/2)].c);const nn=new T.Vector3(Nn.getX(i),Nn.getY(i),Nn.getZ(i));
  if(vv.dot(nn)<0){const I=g.index.array;for(let k=0;k<I.length;k+=3){const t=I[k+1];I[k+1]=I[k+2];I[k+2]=t;}g.index.needsUpdate=true;g.computeVertexNormals();}}
 return g;};
// tubo fino ao longo de pontos (filetes dourados, alças, correntes): pts=[{p:Vector3,w:[[osso,peso]]}]
F6.tube=function(R,pts,r,o={}){const rings=pts.map(q=>({c:q.p,rx:q.r||r,rzF:q.r||r,rzB:q.r||r,w:q.w,c2:q.c?lin(q.c):null}));return F6.loft(R,rings,{N:o.N||6,color:o.color,capA:o.cap,capB:o.cap});};

/* ---------------- geometria rígida ---------------- */
F6.G={sph:(r,a=16,b=12,...x)=>new T.SphereGeometry(r,a,b,...x),cyl:(t,b,h,s=14,open)=>new T.CylinderGeometry(t,b,h,s,1,!!open),box:(w,h,d)=>new T.BoxGeometry(w,h,d),
 cone:(r,h,s=12)=>new T.ConeGeometry(r,h,s),tor:(r,t,rs=8,ts=28,arc)=>new T.TorusGeometry(r,t,rs,ts,arc||TAU),ico:(r,d=0)=>new T.IcosahedronGeometry(r,d),oct:r=>new T.OctahedronGeometry(r,0),
 cap:(r,len,rs=10)=>{const pts=[],n=5;for(let i=0;i<=n;i++){const a=-Math.PI/2+i/n*Math.PI/2;pts.push(new T.Vector2(Math.cos(a)*r,Math.sin(a)*r-len/2));}for(let i=0;i<=n;i++){const a=i/n*Math.PI/2;pts.push(new T.Vector2(Math.cos(a)*r,Math.sin(a)*r+len/2));}return new T.LatheGeometry(pts,rs);},
 lathe:(pts,seg=18)=>new T.LatheGeometry(pts.map(p=>new T.Vector2(p[0],p[1])),seg)};
// deforma vértices de uma geometria: fn(v) altera o Vector3
F6.deform=function(g,fn){const P=g.attributes.position,v=new T.Vector3();for(let i=0;i<P.count;i++){v.fromBufferAttribute(P,i);fn(v,i);P.setXYZ(i,v.x,v.y,v.z);}P.needsUpdate=true;g.computeVertexNormals();return g;};
// remove triângulos cujos vértices falham no teste keep(v)
F6.clip=function(g,keep){const P=g.attributes.position,I=g.index.array,v=new T.Vector3(),ok=[];for(let i=0;i<P.count;i++){v.fromBufferAttribute(P,i);ok.push(keep(v));}
 const ni=[];for(let k=0;k<I.length;k+=3)if(ok[I[k]]&&ok[I[k+1]]&&ok[I[k+2]])ni.push(I[k],I[k+1],I[k+2]);g.setIndex(ni);return g;};
// colore uma geometria por vértice (fn(v)→Color sRGB)
F6.paint=function(g,fn){const P=g.attributes.position,v=new T.Vector3(),c=[];for(let i=0;i<P.count;i++){v.fromBufferAttribute(P,i);const k=lin(fn(v));c.push(k.r,k.g,k.b);}g.setAttribute('color',new T.Float32BufferAttribute(c,3));return g;};
// lâmina extrudada com bisel a partir de contorno 2D (x,y) — espessura no eixo Z local
F6.blade=function(pts,depth,bevel){const sh=new T.Shape();pts.forEach((p,i)=>i?sh.lineTo(p[0],p[1]):sh.moveTo(p[0],p[1]));sh.closePath();
 const g=new T.ExtrudeGeometry(sh,{depth,bevelEnabled:true,bevelThickness:bevel,bevelSize:bevel*.9,bevelSegments:1,steps:1,curveSegments:6});g.translate(0,0,-depth/2);
 const ng=g.index?g:g;return ng;};

/* ---------------- ambiente (reflexo dos metais) ----------------
   Mapa de ambiente em equiretangular pintado em canvas (céu em degradê, sol e horizonte),
   pré-filtrado pelo PMREM do Three para reflexos suaves conforme a rugosidade. */
F6.envCanvas=function(o={}){const w=256,h=128,cv=document.createElement('canvas');cv.width=w;cv.height=h;const g=cv.getContext('2d');
 const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,o.top||'#6f9ad8');gr.addColorStop(.45,o.hor||'#f2e2c4');gr.addColorStop(.52,o.hor2||'#c9b896');gr.addColorStop(1,o.bot||'#3a3024');g.fillStyle=gr;g.fillRect(0,0,w,h);
 const sun=(x,y,r,c)=>{const rg=g.createRadialGradient(x,y,0,x,y,r);rg.addColorStop(0,c);rg.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=rg;g.fillRect(x-r,y-r,r*2,r*2);};
 sun(w*.62,h*.22,26,o.sun||'rgba(255,248,220,1)');sun(w*.12,h*.36,40,'rgba(255,255,255,.55)');sun(w*.9,h*.4,30,o.rim||'rgba(160,200,255,.6)');
 const t=new T.CanvasTexture(cv);t.mapping=T.EquirectangularReflectionMapping;t.encoding=T.sRGBEncoding;return t;};
F6.envFor=function(renderer,o={}){if(!renderer)return null;const key=JSON.stringify(o);F6._env=F6._env||{};if(F6._env[key])return F6._env[key];
 let tex=null;try{const pm=new T.PMREMGenerator(renderer);const src=F6.envCanvas(o);const rt=pm.fromEquirectangular(src);pm.dispose();src.dispose();tex=rt.texture;}catch(e){console.warn('env',e);}
 F6._env[key]=tex;return tex;};
})();
