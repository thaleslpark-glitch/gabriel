/* =====================================================================
   LENDAS DO ORIENTE v10.1 — PEDRAS v2 (estilo pintado à mão, procedural)
   Forma: interseção de planos de corte (facetas grandes, "pedra fraturada")
   + ruído fino + suavização leve (chanfro). Cor por vértice: degradê vertical,
   aresta clara, cavidade escura, musgo no topo, sujeira na base.
   Uso: PEDRA.mesh(tamanho, tipo, semente) → THREE.Mesh (geometria em cache).
   Tipos: granito, arenito, basalto, calcario, rio, musgo.
   ===================================================================== */
(function(){
'use strict';
const T=THREE;
function rng(s){s=(s>>>0)||1;return()=>{s^=s<<13;s>>>=0;s^=s>>17;s^=s<<5;s>>>=0;return s/4294967296;};}
// ruído de valor 3D com fbm
function hash3(x,y,z){let h=(x*374761393+y*668265263+z*1274126177)|0;h=(h^(h>>>13))*1274126177|0;return((h^(h>>>16))>>>0)/4294967296;}
function vnoise(x,y,z){const xi=Math.floor(x),yi=Math.floor(y),zi=Math.floor(z),xf=x-xi,yf=y-yi,zf=z-zi,u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf),w=zf*zf*(3-2*zf);
 const L=(a,b,t)=>a+(b-a)*t,c=(i,j,k)=>hash3(xi+i,yi+j,zi+k);
 return L(L(L(c(0,0,0),c(1,0,0),u),L(c(0,1,0),c(1,1,0),u),v),L(L(c(0,0,1),c(1,0,1),u),L(c(0,1,1),c(1,1,1),u),v),w);}
function fbm(x,y,z,o){let a=0,f=1,s=0,am=.5;for(let i=0;i<(o||4);i++){a+=am*vnoise(x*f,y*f,z*f);s+=am;f*=2.03;am*=.5;}return a/s;}
const TIPOS={
 granito:{base:[.40,.39,.37],var:.06,cortes:[11,15],achata:[.6,.85],musgo:[.20,.30,.10],mz:.42,faixa:0,arred:0},
 arenito:{base:[.54,.42,.31],var:.05,cortes:[10,13],achata:[.55,.75],musgo:[.36,.34,.16],mz:.2,faixa:1,arred:0},
 basalto:{base:[.20,.20,.22],var:.04,cortes:[12,16],achata:[.85,1.3],musgo:[.18,.27,.10],mz:.3,faixa:0,arred:0},
 calcario:{base:[.56,.54,.48],var:.05,cortes:[10,13],achata:[.6,.8],musgo:[.22,.33,.11],mz:.55,faixa:0,arred:.15},
 rio:{base:[.38,.38,.36],var:.08,cortes:[3,4],achata:[.42,.55],musgo:[.20,.30,.12],mz:.15,faixa:0,arred:1.4},
 musgo:{base:[.36,.35,.33],var:.05,cortes:[10,13],achata:[.6,.85],musgo:[.17,.30,.08],mz:.95,faixa:0,arred:.1}};
const lin=v=>Math.pow(v,2.2);
const cache=new Map();
function build(tipo,seed,lod){
 const P=TIPOS[tipo]||TIPOS.granito,R=rng(seed*9781+tipo.length*131);
 const src=new T.IcosahedronGeometry(1,lod?4:10),sp=src.attributes.position;
 // indexar vértices repetidos
 const key=new Map(),pos=[],idx=[];
 for(let i=0;i<sp.count;i++){const x=sp.getX(i),y=sp.getY(i),z=sp.getZ(i),k=Math.round(x*1e4)+','+Math.round(y*1e4)+','+Math.round(z*1e4);
  let id=key.get(k);if(id===undefined){id=pos.length/3;key.set(k,id);pos.push(x,y,z);}idx.push(id);}
 src.dispose();
 const n=pos.length/3;
 // planos de corte → facetas grandes
 const nc=P.cortes[0]+Math.floor(R()*(P.cortes[1]-P.cortes[0]+1)),cuts=[];
 for(let c=0;c<nc;c++){let a=R()*Math.PI*2,b=Math.acos(2*R()-1);if(c===0)b=R()*.35;// um corte quase vertical por cima: topo plano
  cuts.push([Math.sin(b)*Math.cos(a),Math.cos(b),Math.sin(b)*Math.sin(a),.5+R()*.22]);}
 cuts.push([0,-1,0,.35+R()*.15]);// base achatada (assenta no chão)
 const ox=R()*50,oy=R()*50,oz=R()*50;
 for(let i=0;i<n;i++){let x=pos[i*3],y=pos[i*3+1],z=pos[i*3+2];
  let r=1;for(const c of cuts){const d=x*c[0]+y*c[1]+z*c[2];if(d>1e-3)r=Math.min(r,c[3]/d);}
  r=Math.max(r,.45);
  // arredondamento (seixos de rio) mistura com a esfera
  const k=Math.min(1,P.arred*.5);r=r*(1-k)+k*.85;
  const w=fbm(x*1.7+ox,y*1.7+oy,z*1.7+oz,3);r*=.985+w*.03;// ondulação larga
  r+= (fbm(x*6+oz,y*6+ox,z*6+oy,3)-.5)*.018;// grão fino
  pos[i*3]=x*r;pos[i*3+1]=y*r;pos[i*3+2]=z*r;}
 // vizinhos
 const nb=Array.from({length:n},()=>new Set());
 for(let t=0;t<idx.length;t+=3){const a=idx[t],b=idx[t+1],c=idx[t+2];nb[a].add(b).add(c);nb[b].add(a).add(c);nb[c].add(a).add(b);}
 // chanfro: 1 passada de suavização Laplaciana leve
 const sm=pos.slice();for(let i=0;i<n;i++){let ax=0,ay=0,az=0;for(const j of nb[i]){ax+=pos[j*3];ay+=pos[j*3+1];az+=pos[j*3+2];}const m=nb[i].size;
  sm[i*3]=pos[i*3]*.85+ax/m*.15;sm[i*3+1]=pos[i*3+1]*.85+ay/m*.15;sm[i*3+2]=pos[i*3+2]*.85+az/m*.15;}
 // escala e assentar no chão
 const ach=P.achata[0]+R()*(P.achata[1]-P.achata[0]),sx=.85+R()*.4,sz=.85+R()*.4;let minY=1e9,maxY=-1e9;
 for(let i=0;i<n;i++){sm[i*3]*=sx;sm[i*3+1]*=ach;sm[i*3+2]*=sz;minY=Math.min(minY,sm[i*3+1]);maxY=Math.max(maxY,sm[i*3+1]);}
 for(let i=0;i<n;i++)sm[i*3+1]-=minY;const hY=maxY-minY;
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(sm,3));g.setIndex(idx);g.computeVertexNormals();
 const nr=g.attributes.normal;
 // curvatura (convexo = aresta, côncavo = cavidade)
 const curv=new Float32Array(n);let cmax=1e-6;
 for(let i=0;i<n;i++){let ax=0,ay=0,az=0;for(const j of nb[i]){ax+=sm[j*3];ay+=sm[j*3+1];az+=sm[j*3+2];}const m=nb[i].size;
  const dx=sm[i*3]-ax/m,dy=sm[i*3+1]-ay/m,dz=sm[i*3+2]-az/m;curv[i]=dx*nr.getX(i)+dy*nr.getY(i)+dz*nr.getZ(i);cmax=Math.max(cmax,Math.abs(curv[i]));}
 const col=new Float32Array(n*3),tint=1+(R()-.5)*P.var*2,hue=(R()-.5)*.04;
 for(let i=0;i<n;i++){const x=sm[i*3],y=sm[i*3+1],z=sm[i*3+2],ny=nr.getY(i),hn=y/hY;
  let c=[P.base[0]*tint+hue,P.base[1]*tint,P.base[2]*tint-hue];
  // degradê vertical (base escura → topo claro) + manchas grandes
  const grad=.62+.48*Math.pow(hn,.8),blot=.9+fbm(x*1.3+ox,y*1.3,z*1.3+oz,3)*.2;c=c.map(v=>v*grad*blot);
  if(P.faixa){const f=Math.sin(y*9+fbm(x*2,y*2,z*2,2)*3);c=c.map((v,k)=>v*(1+.09*f)+(k===0?.02*f:0));}
  // aresta clara / cavidade escura
  let ed=0;{const ax=nr.getX(i),ay=nr.getY(i),az=nr.getZ(i);for(const j of nb[i]){const d=ax*nr.getX(j)+ay*nr.getY(j)+az*nr.getZ(j);ed=Math.max(ed,1-d);}}ed=lod?Math.max(0,Math.min(1,(ed-.12)/.3)):Math.max(0,Math.min(1,(ed-.07)/.16));ed=ed*ed*(3-2*ed);const cv=(curv[i]>=0?1:-1)*ed;if(cv>0){const e=Math.pow(Math.min(1,cv*2.2),1.5);c=c.map(v=>v+(Math.min(1,v*1.7+.08)-v)*.55*e);}else{const d=Math.min(1,-cv*1.2);c=c.map(v=>v*(1-.42*d));}
  // luz pintada: faces para cima mais quentes, faces para baixo frias
  c[0]*=1+.05*ny;c[2]*=1-.05*ny;
  // musgo no topo
  const mn=fbm(x*2.6+oy,y*2.6+oz,z*2.6+ox,4),mz=P.mz*(window.PEDRA&&PEDRA.umidade!=null?PEDRA.umidade:1);
  const moss=Math.max(0,Math.min(1,(ny-.55)*4))*Math.max(0,Math.min(1,(mn-(1-mz)*.75)*2.5));
  if(moss>0){const m=P.musgo.map((v,k)=>v*(.85+mn*.4));c=c.map((v,k)=>v*(1-moss)+m[k]*moss);}
  // sujeira na base (contato com o chão)
  const dirt=Math.max(0,1-hn*4.5);c=c.map((v,k)=>v*(1-.5*dirt)+[.30,.24,.17][k]*.5*dirt);
  col[i*3]=lin(Math.max(0,Math.min(1,c[0])));col[i*3+1]=lin(Math.max(0,Math.min(1,c[1])));col[i*3+2]=lin(Math.max(0,Math.min(1,c[2])));}
 g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.computeBoundingSphere();g.userData.altura=hY;
 return g;}
let MAT=null;
const PEDRA=window.PEDRA={TIPOS,umidade:1,
 mat(){if(!MAT)MAT=new T.MeshStandardMaterial({vertexColors:true,roughness:.9,metalness:0});return MAT;},
 geo(tipo,seed,lod){tipo=TIPOS[tipo]?tipo:'granito';const k=tipo+':'+((seed>>>0)%8)+(lod?':b':'');let g=cache.get(k);if(!g){g=build(tipo,(seed>>>0)%8+1,lod);cache.set(k,g);}return g;},
 mesh(tam,tipo,seed,lod){if(seed==null)seed=Math.floor(Math.random()*1e6);if(lod==null)lod=(tam||1)<.6;const m=new T.Mesh(PEDRA.geo(tipo,seed,lod),PEDRA.mat());const s=tam||1;
  m.scale.set(s*(.9+((seed*7)%10)/50),s,s*(.9+((seed*13)%10)/50));m.rotation.y=(seed%628)/100;m.castShadow=true;m.receiveShadow=true;return m;},
 tipoBioma(b){return{montanha:'granito',deserto:'arenito',savana:'arenito',pantano:'musgo',floresta:'musgo',rio:'rio',vulcao:'basalto',campo:'calcario',aldeia:'granito'}[b]||'granito';}};
})();
