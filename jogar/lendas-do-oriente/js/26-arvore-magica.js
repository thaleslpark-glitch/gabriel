// v9.9 (Claude) — ÁRVORE MÁGICA 2.0, símbolo do jogo. Alvo de detalhe: arte do dono feita no ChatGPT (docs/pranchas/arvore-magica-referencia.png).
// Técnica (pesquisa: árvores "hero" de MMO/UE5 = tronco ESCULPIDO único + raízes que nascem da base + musgo + casca com relevo;
// brilho sem pós-processamento = fonte em plano/sprite aditivo + feixe em gradiente transparente):
//  • tronco esculpido em UMA malha: base larga com lóbulos que viram raízes, torção, sulcos na geometria, nó em anéis;
//  • raízes arqueadas que saem dos lóbulos e mergulham no chão; galhos-mestres torcidos; galho grosso QUEBRADO com lascas;
//  • casca 512×1024 gerada: placas com fendas fundas, musgo, mapa de normais e oclusão; rachaduras-veia escavadas no relevo;
//  • veias roxas (núcleo claro + halo) que APAGAM e ACENDEM (1 s / 1 s); halos e feixes saindo das rachaduras; brilho no chão;
//  • copa lilás densa em cartões com normais "de nuvem" (apontando para fora do centro da copa), partículas e vaga-lumes.
(function(){
 'use strict';
 const T=window.THREE,E=window.E=window.E||{};if(!T)return;
 let seed=9137;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647,R=(a,b)=>a+rnd()*(b-a);
 const cv=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return [c,c.getContext('2d')];};
 function noise2(sx,sy){const g=new Float32Array(sx*sy);for(let i=0;i<g.length;i++)g[i]=rnd();const s=t=>t*t*(3-2*t);
  return (x,y)=>{x=((x%sx)+sx)%sx;y=((y%sy)+sy)%sy;const x0=x|0,y0=y|0,x1=(x0+1)%sx,y1=(y0+1)%sy,fx=s(x-x0),fy=s(y-y0),a=g[y0*sx+x0],b=g[y0*sx+x1],c=g[y1*sx+x0],d=g[y1*sx+x1];return (a+(b-a)*fx)*(1-fy)+(c+(d-c)*fx)*fy;};}
 const VIOLET='#b25cff';

 // ---------------- CASCA: altura → cor, normal, musgo; veias escavadas ----------------
 function barkSet(){const W=512,H=1024,n1=noise2(16,8),n2=noise2(22,24),n3=noise2(96,96),n4=noise2(8,8);
  const h=new Float32Array(W*H),moss=new Float32Array(W*H);
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const u=x/W,v=y/H;
   const warp=n1(u*16,v*8)*1.6;
   const f=n2(u*22+warp*2.2,v*24*.22);           // fibras longas
   const ridge=1-Math.abs(2*f-1);               // cristas das placas
   const plates=Math.pow(ridge,.55);
   const cross=n3(u*96,v*96);                   // fissuras curtas transversais
   let hh=plates*.75+cross*.25-(cross>.78?(cross-.78)*2.2:0);
   h[y*W+x]=hh;moss[y*W+x]=Math.max(0,n4(u*8,v*8)*1.4-.62)*plates;}
  // veias: caminhos ramificados que sobem seguindo as fendas (ruído) — desenhados em canvas e lidos como máscara
  const [vc,vg]=cv(W,H),[ec,eg]=cv(W,H);eg.fillStyle='#000';eg.fillRect(0,0,W,H);vg.fillStyle='#000';vg.fillRect(0,0,W,H);
  const paths=[];const walk=(x,y,w,d)=>{const pts=[[x,y]];let a=-Math.PI/2+R(-.3,.3);while(y>-10&&w>.5){a+=R(-.55,.55);a=-Math.PI/2+(a+Math.PI/2)*.7;const st=R(6,14);x+=Math.cos(a)*st*1.2;y+=Math.sin(a)*st;pts.push([x,y]);
    if(d<3&&rnd()<.08){const b=pts.length;walk(x,y,w*.62,d+1);}w*=.992;}paths.push({pts,w});};
  for(let i=0;i<2;i++)walk((i+R(-.2,.2))*W/2+W*.25,H+5,R(5.5,7),1);
  const stroke=(g,col,lw,blur,ox)=>{for(const P of paths){g.save();g.strokeStyle=col;g.lineWidth=lw(P.w);g.lineCap=g.lineJoin='round';if(blur){g.shadowColor=col;g.shadowBlur=blur;}g.beginPath();P.pts.forEach((q,i)=>i?g.lineTo(q[0]+ox,q[1]):g.moveTo(q[0]+ox,q[1]));g.stroke();g.restore();}};
  for(const ox of [-W,0,W]){stroke(vg,'#fff',w=>w*1.5,0,ox);
   stroke(eg,'#4a0c96',w=>w*1.9,7,ox);stroke(eg,'#c060ff',w=>w*1.1,3,ox);stroke(eg,'#ffffff',w=>w*.55,0,ox);}
  const vm=vg.getImageData(0,0,W,H).data;const vein=new Float32Array(W*H);for(let i=0;i<W*H;i++){vein[i]=vm[i*4]/255;h[i]-=vein[i]*.8;}
  // cor + normal
  const [cc,cg]=cv(W,H),[nc,ng]=cv(W,H),ci=cg.createImageData(W,H),ni=ng.createImageData(W,H),HH=(x,y)=>h[((y+H)%H)*W+((x+W)%W)];
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x,v=h[i],ao=Math.min(1,Math.max(0,(v+.05)*1.25));
   // casca escura (carvão-marrom) com cristas claras e fendas quase pretas — "árvore negra" lendo o relevo
   let r=24+78*ao*ao,g=20+64*ao*ao,b=19+54*ao*ao;
   const m=Math.min(.85,moss[i]*1.6);r=r*(1-m)+(58+34*ao)*m;g=g*(1-m)+(68+40*ao)*m;b=b*(1-m)+(38+16*ao)*m;
   if(vein[i]>.05){const k=vein[i];r*=1-k*.8;g*=1-k*.85;b*=1-k*.7;}
   ci.data[i*4]=r;ci.data[i*4+1]=g;ci.data[i*4+2]=b;ci.data[i*4+3]=255;
   const dx=(HH(x+1,y)-HH(x-1,y))*5,dy=(HH(x,y+1)-HH(x,y-1))*5,l=Math.hypot(dx,dy,1);
   ni.data[i*4]=(-dx/l*.5+.5)*255;ni.data[i*4+1]=(dy/l*.5+.5)*255;ni.data[i*4+2]=(1/l*.5+.5)*255;ni.data[i*4+3]=255;}
  cg.putImageData(ci,0,0);ng.putImageData(ni,0,0);
  const tex=c=>{const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t;};
  const map=tex(cc);map.encoding=T.sRGBEncoding;const em=tex(ec);em.encoding=T.sRGBEncoding;
  return {map,normal:tex(nc),em,vein,W,H};}

 // ---------------- GEOMETRIA ESCULPIDA ----------------
 // tubo ao longo de uma curva com raio r(s,θ); UV: u ao redor, v ao longo (mesma densidade de textura em tudo)
 function sculpt(pts,rFn,nR,nL,o={}){const curve=new T.CatmullRomCurve3(pts),F=curve.computeFrenetFrames(nL,false),len=curve.getLength();
  const uRep=o.uRep||Math.max(1,Math.round(2*Math.PI*(o.r0||.5)/3.2)),vOff=o.vOff||rnd()*4,extra=o.splinter?3:0;
  const pos=[],uv=[],idx=[],row=nR+1;
  for(let i=0;i<=nL;i++){const s=i/nL,c=curve.getPointAt(s),N=F.normals[i],B=F.binormals[i];
   for(let j=0;j<=nR;j++){const th=j/nR*Math.PI*2,r=rFn(s,th);pos.push(c.x+(Math.cos(th)*N.x+Math.sin(th)*B.x)*r,c.y+(Math.cos(th)*N.y+Math.sin(th)*B.y)*r,c.z+(Math.cos(th)*N.z+Math.sin(th)*B.z)*r);uv.push(j/nR*uRep,s*len/6.3+vOff);}}
  // ponta quebrada: anéis que se fecham com lascas de comprimento aleatório
  if(o.splinter){const c=curve.getPointAt(1),Tg=F.tangents[nL],N=F.normals[nL],B=F.binormals[nL],sp=[];for(let j=0;j<=nR;j++)sp.push(j===nR?null:R(0,1));sp[nR]=sp[0];
   [[.86,.12],[.55,.4],[.12,.75]].forEach(([k,f],e)=>{for(let j=0;j<=nR;j++){const th=j/nR*Math.PI*2,r=rFn(1,th)*k*(e===2?R(.3,1):1),fw=sp[j]*f*(o.splinter)+(e===2?R(0,.15):0);
     pos.push(c.x+(Math.cos(th)*N.x+Math.sin(th)*B.x)*r+Tg.x*fw,c.y+(Math.cos(th)*N.y+Math.sin(th)*B.y)*r+Tg.y*fw,c.z+(Math.cos(th)*N.z+Math.sin(th)*B.z)*r+Tg.z*fw);uv.push(j/nR*uRep,1+vOff+e*.05);}});}
  const rows=nL+1+extra;for(let i=0;i<rows-1;i++)for(let j=0;j<nR;j++){const a=i*row+j,b=a+row;idx.push(a,a+1,b,b,a+1,b+1);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
  // costura: média das normais da 1ª e última coluna
  const Nn=g.attributes.normal;for(let i=0;i<rows;i++){const a=i*row,b=a+nR;const x=Nn.getX(a)+Nn.getX(b),y=Nn.getY(a)+Nn.getY(b),z=Nn.getZ(a)+Nn.getZ(b),l=Math.hypot(x,y,z)||1;Nn.setXYZ(a,x/l,y/l,z/l);Nn.setXYZ(b,x/l,y/l,z/l);}
  return {g,curve,end:pts[pts.length-1],dir:F.tangents[nL].clone()};}
 function merge(list){let n=0,ni=0;list.forEach(g=>{n+=g.attributes.position.count;ni+=g.index.count;});
  const P=new Float32Array(n*3),N=new Float32Array(n*3),U=new Float32Array(n*2),I=new Uint32Array(ni);let o=0,oi=0;const hasC=list.every(g=>g.attributes.color),C=hasC?new Float32Array(n*3):null;
  list.forEach(g=>{P.set(g.attributes.position.array,o*3);N.set(g.attributes.normal.array,o*3);U.set(g.attributes.uv.array,o*2);if(C)C.set(g.attributes.color.array,o*3);const a=g.index.array;for(let i=0;i<a.length;i++)I[oi+i]=a[i]+o;oi+=a.length;o+=g.attributes.position.count;});
  const G=new T.BufferGeometry();G.setAttribute('position',new T.BufferAttribute(P,3));G.setAttribute('normal',new T.BufferAttribute(N,3));G.setAttribute('uv',new T.BufferAttribute(U,2));if(C)G.setAttribute('color',new T.BufferAttribute(C,3));G.setIndex(new T.BufferAttribute(I,1));G.computeBoundingSphere();return G;}
 // oclusão no pé da árvore + tom de musgo nas faces viradas para cima (cor por vértice)
 function shade(g,mossy){const P=g.attributes.position,N=g.attributes.normal,c=new Float32Array(P.count*3);for(let i=0;i<P.count;i++){const y=P.getY(i),ao=.42+.58*Math.min(1,Math.max(0,(y+.15)/1.1)),up=Math.max(0,N.getY(i));const m=mossy?Math.max(0,up-.55)*.7*(y<3.2?1:.4):0;
  c[i*3]=ao*(1-m*.2);c[i*3+1]=ao*(1+m*.25);c[i*3+2]=ao*(1-m*.3);}g.setAttribute('color',new T.BufferAttribute(c,3));return g;}

 function leafCluster(){const S=512,[c,g]=cv(S,S);
  const cols=['#5a1f8c','#7a2fb8','#9b45dc','#b766f0','#cf8cff','#e2b3ff','#f1d6ff'];
  for(let i=0;i<14;i++){g.strokeStyle='#2a1a22';g.lineWidth=R(2,4);g.beginPath();g.moveTo(S/2,S);g.quadraticCurveTo(S/2+R(-80,80),S*.6,R(S*.1,S*.9),R(S*.1,S*.6));g.stroke();}
  for(let i=0;i<900;i++){const a=R(0,6.283),rr=Math.pow(rnd(),.7)*S*.45,x=S/2+Math.cos(a)*rr,y=S*.5+Math.sin(a)*rr*.85,d=rr/(S*.45);
   const k=Math.min(cols.length-1,Math.max(0,Math.round((1-d)*2+rnd()*4+(y<S*.5?1.2:0))));
   g.save();g.translate(x,y);g.rotate(R(0,6.283));const L=R(9,17),Wd=L*R(.45,.6);
   g.fillStyle=cols[k];g.beginPath();g.moveTo(0,-L);g.bezierCurveTo(Wd,-L*.5,Wd*.8,L*.5,0,L);g.bezierCurveTo(-Wd*.8,L*.5,-Wd,-L*.5,0,-L);g.fill();
   g.strokeStyle='rgba(40,10,60,.35)';g.lineWidth=1;g.beginPath();g.moveTo(0,-L);g.lineTo(0,L);g.stroke();g.restore();}
  for(let i=0;i<60;i++){const x=R(S*.12,S*.88),y=R(S*.12,S*.85),q=g.createRadialGradient(x,y,0,x,y,7);q.addColorStop(0,'rgba(255,240,255,1)');q.addColorStop(.4,'rgba(220,150,255,.8)');q.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=q;g.fillRect(x-7,y-7,14,14);}
  const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.anisotropy=4;return t;}
 function radial(stops,S=128){const [c,g]=cv(S,S),q=g.createRadialGradient(S/2,S/2,0,S/2,S/2,S/2);stops.forEach(s=>q.addColorStop(s[0],s[1]));g.fillStyle=q;g.fillRect(0,0,S,S);return new T.CanvasTexture(c);}
 function starTex(){const S=128,[c,g]=cv(S,S);g.globalCompositeOperation='lighter';const q=g.createRadialGradient(64,64,0,64,64,40);q.addColorStop(0,'rgba(255,245,255,1)');q.addColorStop(.25,'rgba(220,150,255,.7)');q.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=q;g.fillRect(0,0,S,S);
  for(const [a,l,w] of [[0,64,3],[Math.PI/2,64,3],[Math.PI/4,34,1.6],[-Math.PI/4,34,1.6]]){g.save();g.translate(64,64);g.rotate(a);const r=g.createLinearGradient(-l,0,l,0);r.addColorStop(0,'rgba(0,0,0,0)');r.addColorStop(.5,'rgba(255,230,255,.95)');r.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=r;g.beginPath();g.ellipse(0,0,l,w,0,0,7);g.fill();g.restore();}return new T.CanvasTexture(c);}
 function beamTex(){const [c,g]=cv(64,256),im=g.createImageData(64,256);for(let y=0;y<256;y++)for(let x=0;x<64;x++){const v=1-y/255,side=Math.pow(Math.max(0,1-Math.abs(x-31.5)/32),2.2),a=side*Math.pow(v,1.6)*(.88+.12*Math.sin(y*.09+x*.05));const i=(y*64+x)*4;
  im.data[i]=200+55*v;im.data[i+1]=120+110*v*v;im.data[i+2]=255;im.data[i+3]=255*a;}g.putImageData(im,0,0);return new T.CanvasTexture(c);}
 function strandTex(){const [c,g]=cv(32,256);for(let i=0;i<9;i++){const x=R(4,28);g.strokeStyle=`rgba(${R(70,100)|0},${R(90,120)|0},${R(35,55)|0},${R(.7,1)})`;g.lineWidth=R(1.5,3.5);g.beginPath();g.moveTo(x,0);let xx=x;for(let y=0;y<R(140,256);y+=12){xx+=R(-2,2);g.lineTo(xx,y);}g.stroke();}return new T.CanvasTexture(c);}

 let MG=null;
 function build(){if(MG)return MG;seed=9137;const bark=barkSet(),wood=[],plain=[],tips=[];
  // ---- TRONCO esculpido ----
  const NROOT=9,rootA=[];for(let k=0;k<NROOT;k++)rootA.push(k/NROOT*Math.PI*2+R(-.22,.22));
  const tn=noise2(12,12),knot={th:R(0,6.28),s:.42};
  const trunkR=(s,th)=>{const y=s*4.6-.35,tw=th-s*1.4;let lob=0;for(const a of rootA){const d=Math.cos(tw-a);lob+=Math.pow(Math.max(0,d),7);}
   const base=2.1-.75*Math.min(1,s*1.25),flare=Math.pow(Math.max(0,1-(y+.35)/2.8),1.8);
   let r=base+flare*(.3+lob*1.5)+lob*.25*(1-s);
   r*=1+.085*Math.sin(tw*7+tn(s*6,th*1.9)*3)+.06*(tn(s*12,th/6.283*12)-.5);        // sulcos grandes torcidos
   const dk=Math.atan2(Math.sin(th-knot.th),Math.cos(th-knot.th)),dd=Math.hypot(dk*1.2,(s-knot.s)*5.5);  // nó em anéis
   r+= -.28*Math.exp(-dd*dd/.02)+.13*Math.exp(-Math.pow(dd-.22,2)/.004)+.07*Math.exp(-Math.pow(dd-.36,2)/.003);
   return r;};
  const tp=[];for(let i=0;i<=8;i++){const s=i/8;tp.push(new T.Vector3(Math.sin(s*2.2)*.35,s*4.6-.35,Math.cos(s*1.7)*.25-.12));}
  const trunk=sculpt(tp,trunkR,96,64,{uRep:4,r0:1.6});wood.push(shade(trunk.g,1));
  // ---- RAÍZES arqueadas saindo dos lóbulos ----
  rootA.forEach((a,k)=>{const L=R(4.4,6.2),w1=R(-.25,.25),w2=w1+R(-.3,.3),arch=R(.15,.55);
   const pts=[new T.Vector3(Math.cos(a)*1.2,1.5,Math.sin(a)*1.2),new T.Vector3(Math.cos(a+w1*.3)*2.5,.85+arch*.3,Math.sin(a+w1*.3)*2.5),new T.Vector3(Math.cos(a+w1)*L*.66,.35+arch*.6,Math.sin(a+w1)*L*.66),new T.Vector3(Math.cos(a+w2)*L*.88,.08,Math.sin(a+w2)*L*.88),new T.Vector3(Math.cos(a+w2)*L,-.12,Math.sin(a+w2)*L)];
   const r0=R(.85,1.1),rn=noise2(8,4);const rt=sculpt(pts,(s,th)=>(r0*(1-s*.86)+.05)*(1+.12*Math.sin(th*5+s*9)+.1*(rn(s*8,th/6.283*4)-.5))*(th>Math.PI*1.15&&th<Math.PI*1.85?.82:1),18,26,{r0});wood.push(shade(rt.g,1));
   if(rnd()<.75){const p=rt.curve.getPointAt(.45),b=a+R(.5,.9)*(rnd()<.5?1:-1),l2=R(1.4,2.4);const pt2=[p.clone(),p.clone().add(new T.Vector3(Math.cos(b)*l2*.5,.12,Math.sin(b)*l2*.5)),p.clone().add(new T.Vector3(Math.cos(b)*l2,-.5-p.y,Math.sin(b)*l2))];
    wood.push(shade(sculpt(pt2,(s,th)=>(.24*(1-s*.85)+.03)*(1+.1*Math.sin(th*4+s*7)),10,12,{r0:.25}).g,1));}});
  // ---- GALHOS-MESTRES torcidos + ramificação ----
  const top=trunk.curve.getPointAt(.86);
  const grow=(p,d,len,r,lv)=>{const pts=[p.clone()];let q=p.clone(),dd=d.clone();for(let i=0;i<4;i++){dd.add(new T.Vector3(R(-.32,.32),R(-.12,.18)-(lv<=1?.05:0),R(-.32,.32))).normalize();q=q.clone().addScaledVector(dd,len/4);pts.push(q);}
   const rn=noise2(6,4),S=sculpt(pts,(s,th)=>(r*(1-s*.42))*(1+.1*Math.sin(th*5+s*8)+.08*(rn(s*6,th/6.283*4)-.5)),lv>=2?14:8,lv>=2?16:8,{r0:r});wood.push(shade(S.g,lv>=2?1:0));
   if(lv<=0){tips.push(S.end.clone());return;}
   const n=lv>=3?3:lv===2?3:2;for(let k=0;k<n;k++){const a=R(0,6.283),nd=S.dir.clone().multiplyScalar(.9).add(new T.Vector3(Math.cos(a)*.95,R(-.05,.5),Math.sin(a)*.95)).normalize();
    const t0=k===0?1:R(.55,.9),sp=S.curve.getPointAt(t0);grow(sp,nd,len*R(.6,.76),r*R(.52,.62),lv-1);}};
  for(let i=0;i<5;i++){const a=i/5*6.283+R(-.25,.25);if(i===0)continue;const d=new T.Vector3(Math.cos(a),R(.45,.85),Math.sin(a)).normalize();grow(top.clone().add(new T.Vector3(Math.cos(a)*.3,-.5,Math.sin(a)*.3)),d,R(4,5),1.1,3);}
  grow(top.clone().add(new T.Vector3(0,.2,0)),new T.Vector3(.1,1,.05).normalize(),4.2,1.0,3);
  // ---- GALHO GROSSO QUEBRADO (casca normal, ponta lascada, SEM luz) ----
  const ba=0,bd=new T.Vector3(Math.cos(ba),.32,Math.sin(ba)).normalize(),b0=trunk.curve.getPointAt(.5).add(new T.Vector3(Math.cos(ba)*.6,0,Math.sin(ba)*.6));
  const bp=[b0,b0.clone().addScaledVector(bd,1.3).add(new T.Vector3(0,.35,0)),b0.clone().addScaledVector(bd,2.7).add(new T.Vector3(0,.45,0)),b0.clone().addScaledVector(bd,4.6).add(new T.Vector3(0,.3,0))];
  const brn=noise2(6,4),broken=sculpt(bp,(s,th)=>(.95-.15*s)*(1+.1*Math.sin(th*6+s*7)+.08*(brn(s*6,th/6.283*4)-.5)),24,24,{r0:.6,splinter:.7});plain.push(shade(broken.g,1));
  // musgo pendurado do galho quebrado
  const strands=[],sq=new T.PlaneGeometry(.16,1);sq.translate(0,-.5,0);for(let i=0;i<26;i++){const p=broken.curve.getPointAt(R(.15,.97)),L=R(.6,1.7),g=sq.clone();g.scale(1,L,1);g.rotateY(R(0,6.28));g.translate(p.x+R(-.25,.25),p.y-.45,p.z+R(-.25,.25));strands.push(g);}
  // ---- COPA lilás densa: cachos nas pontas + cúpula; normais "de nuvem" ----
  const cards=[],q=new T.PlaneGeometry(1,1),m4=new T.Matrix4(),qq=new T.Quaternion(),sc=new T.Vector3();const add=(p,s)=>{const g=q.clone();g.applyMatrix4(m4.compose(p,qq.setFromEuler(new T.Euler(R(-1.2,1.2),R(0,6.28),R(-.6,.6))),sc.set(s,s,s)));cards.push(g);};
  let cx=0,cy=0,cz=0;tips.forEach(t=>{cx+=t.x;cy+=t.y;cz+=t.z;});const C=new T.Vector3(cx/tips.length,cy/tips.length-.6,cz/tips.length);
  tips.forEach(t=>{for(let k=0;k<6;k++)add(t.clone().add(new T.Vector3(R(-.7,.7),R(-.35,.55),R(-.7,.7))),R(1.5,2.3));});
  for(let i=0;i<230;i++){const a=R(0,6.283),u=Math.pow(rnd(),.6),rr=u*7.5,h=Math.max(C.y+.8,C.y+2.6-rr*rr*.04)+R(-.8,.9);add(new T.Vector3(C.x+Math.cos(a)*rr,h,C.z+Math.sin(a)*rr*.92),R(1.6,2.4));}
  const leaf=merge(cards.map(g=>{g.deleteAttribute&&g.attributes.normal;return g;}));
  {const P=leaf.attributes.position,N=leaf.attributes.normal,col=new Float32Array(P.count*3),v=new T.Vector3();for(let i=0;i<P.count;i++){v.set(P.getX(i)-C.x,(P.getY(i)-C.y)*1.4,P.getZ(i)-C.z).normalize();N.setXYZ(i,v.x,v.y,v.z);
   const k=.5+.62*Math.min(1,Math.max(0,(P.getY(i)-C.y+1.6)/4));col[i*3]=k;col[i*3+1]=k*.96;col[i*3+2]=k;}leaf.setAttribute('color',new T.BufferAttribute(col,3));}
  // ---- MATERIAIS ----
  const woodMat=new T.MeshStandardMaterial({map:bark.map,normalMap:bark.normal,normalScale:new T.Vector2(1.6,1.6),roughness:.86,metalness:.05,vertexColors:true,emissiveMap:bark.em,emissive:new T.Color(0xffffff),emissiveIntensity:1});
  const plainMat=new T.MeshStandardMaterial({map:bark.map,normalMap:bark.normal,normalScale:new T.Vector2(1.6,1.6),roughness:.9,vertexColors:true});
  const mossMat=new T.MeshStandardMaterial({map:strandTex(),alphaTest:.3,side:T.DoubleSide,roughness:1,color:0x9aa070});
  const lt=leafCluster(),leafMat=new T.MeshStandardMaterial({map:lt,alphaTest:.42,side:T.DoubleSide,roughness:.72,vertexColors:true,emissive:new T.Color(0xffffff),emissiveMap:lt,emissiveIntensity:.12});
  // ---- PONTOS DE LUZ nas rachaduras: vértices do tronco/raízes sobre as veias ----
  const allWood=merge(wood),P=allWood.attributes.position,Nw=allWood.attributes.normal,UV=allWood.attributes.uv,cand=[];
  for(let i=0;i<P.count;i+=3){const u=((UV.getX(i)%1)+1)%1,v=((UV.getY(i)%1)+1)%1,px=Math.min(bark.W-1,u*bark.W|0),py=Math.min(bark.H-1,(1-v)*bark.H|0);if(bark.vein[py*bark.W+px]>.5&&P.getY(i)<4.4&&P.getY(i)>-.1)cand.push(i);}
  const pick=n=>{const out=[];for(let k=0;k<n&&cand.length;k++)out.push(cand.splice(rnd()*cand.length|0,1)[0]);return out;};
  const halos=pick(46),beamsI=pick(11),stars=pick(14),crys=pick(9);
  const hp=new Float32Array(halos.length*3);halos.forEach((i,k)=>{hp[k*3]=P.getX(i)+Nw.getX(i)*.06;hp[k*3+1]=P.getY(i)+Nw.getY(i)*.06;hp[k*3+2]=P.getZ(i)+Nw.getZ(i)*.06;});
  const haloGeo=new T.BufferGeometry();haloGeo.setAttribute('position',new T.BufferAttribute(hp,3));
  const sp3=new Float32Array(stars.length*3);stars.forEach((i,k)=>{sp3[k*3]=P.getX(i)+Nw.getX(i)*.12;sp3[k*3+1]=P.getY(i)+Nw.getY(i)*.12;sp3[k*3+2]=P.getZ(i)+Nw.getZ(i)*.12;});const starGeo=new T.BufferGeometry();starGeo.setAttribute('position',new T.BufferAttribute(sp3,3));
  const starMat=new T.PointsMaterial({map:starTex(),size:1.6,transparent:true,depthWrite:false,blending:T.AdditiveBlending});
  const haloMat=new T.PointsMaterial({map:radial([[0,'rgba(255,235,255,1)'],[.18,'rgba(210,130,255,.85)'],[.5,'rgba(140,50,230,.25)'],[1,'rgba(0,0,0,0)']]),size:1.25,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:1});
  // feixes: trapézio que abre (fonte estreita na rachadura → leque largo) em 2 planos cruzados
  const bt=beamTex(),beams=[];beamsI.forEach(i=>{const o=new T.Vector3(P.getX(i),P.getY(i),P.getZ(i)),n=new T.Vector3(Nw.getX(i),Nw.getY(i)*.4+.35,Nw.getZ(i)).normalize(),len=R(2.2,4),w0=R(.06,.12),w1=R(.5,1);
   for(const rot of [0,Math.PI/2]){const g=new T.PlaneGeometry(1,1,1,1),pa=g.attributes.position;for(let k=0;k<pa.count;k++){const top=pa.getY(k)>0;pa.setX(k,Math.sign(pa.getX(k))*(top?w1:w0)/2);pa.setY(k,top?len:0);}
    g.rotateY(rot);g.applyMatrix4(new T.Matrix4().compose(o,new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),n),new T.Vector3(1,1,1)));beams.push(g);}});
  const beamMat=new T.MeshBasicMaterial({map:bt,transparent:true,opacity:.9,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide});
  const groundMat=new T.MeshBasicMaterial({map:radial([[0,'rgba(200,110,255,.9)'],[.35,'rgba(130,50,220,.35)'],[1,'rgba(0,0,0,0)']],256),transparent:true,depthWrite:false,blending:T.AdditiveBlending});
  // CRISTAIS encravados: cachos de prismas hexagonais com ponta, facetados (flat), núcleo que pulsa; nascem das rachaduras
  const crystal=(h,r)=>{const g=new T.CylinderGeometry(r,r*1.05,h,6,1);g.translate(0,h/2,0);const tip=new T.ConeGeometry(r,r*1.9,6);tip.translate(0,h+r*.95,0);
   const m=[g,tip].map(x=>x.toNonIndexed());const P2=new Float32Array(m[0].attributes.position.count*3+m[1].attributes.position.count*3);P2.set(m[0].attributes.position.array);P2.set(m[1].attributes.position.array,m[0].attributes.position.array.length);
   const G=new T.BufferGeometry();G.setAttribute('position',new T.BufferAttribute(P2,3));G.computeVertexNormals();return G;};
  const cs=[],cores=[];crys.forEach((i,ci)=>{const o=new T.Vector3(P.getX(i),P.getY(i),P.getZ(i)),n=new T.Vector3(Nw.getX(i),Nw.getY(i),Nw.getZ(i)).normalize();const big=ci<3;
   const nC=big?R(5,8)|0:R(2,4)|0;for(let k=0;k<nC;k++){const h=(big?R(.5,1.3):R(.25,.6))*(k===0?1.3:1),r=h*R(.16,.24),g=crystal(h,r);
    const d=n.clone().add(new T.Vector3(R(-.55,.55),R(-.2,.6),R(-.55,.55))).normalize();const qd=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),R(0,6.28)));
    const base=o.clone().addScaledVector(n,-.12).add(new T.Vector3(R(-.12,.12),R(-.1,.1),R(-.12,.12)));g.applyMatrix4(new T.Matrix4().compose(base,qd,new T.Vector3(1,1,1)));cs.push(g);
    const c2=crystal(h*.82,r*.45);c2.applyMatrix4(new T.Matrix4().compose(base.clone().addScaledVector(d,.04),qd,new T.Vector3(1,1,1)));cores.push(c2);}});
  const catt=gs=>{let n=0;gs.forEach(g=>n+=g.attributes.position.count);const a=new Float32Array(n*3),nn=new Float32Array(n*3);let o=0;gs.forEach(g=>{a.set(g.attributes.position.array,o*3);nn.set(g.attributes.normal.array,o*3);o+=g.attributes.position.count;});const G=new T.BufferGeometry();G.setAttribute('position',new T.BufferAttribute(a,3));G.setAttribute('normal',new T.BufferAttribute(nn,3));return G;};
  const crysGeo=cs.length?catt(cs):null,coreGeo=cores.length?catt(cores):null;
  const crysMat=new T.MeshStandardMaterial({color:0x8a3cff,emissive:new T.Color(0x7a2cff),emissiveIntensity:.4,roughness:.12,metalness:.1,transparent:true,opacity:.82,flatShading:true});
  const coreMat=new T.MeshBasicMaterial({color:0xf0c8ff,transparent:true,opacity:.9,blending:T.AdditiveBlending,depthWrite:false});
  const beamGeo=beams.length?merge(beams.map(g=>{if(!g.index)g.setIndex([0,2,1,2,3,1]);return g;})):null;
  return MG={wood:allWood,plain:merge(plain),moss:merge(strands),leaf,woodMat,plainMat,mossMat,leafMat,crysGeo,coreGeo,crysMat,coreMat,haloGeo,haloMat,starGeo,starMat,beamGeo,beamMat,groundMat,crown:C};}

 E.buildMagicTree=function(scale,withLight){const M=build(),g=new T.Group();
  [[M.wood,M.woodMat],[M.plain,M.plainMat],[M.moss,M.mossMat],[M.leaf,M.leafMat]].forEach(([geo,mat])=>{const m=new T.Mesh(geo,mat);m.castShadow=true;m.receiveShadow=true;g.add(m);});
  if(M.crysGeo){const c=new T.Mesh(M.crysGeo,M.crysMat);c.castShadow=true;g.add(c);const k=new T.Mesh(M.coreGeo,M.coreMat);k.renderOrder=5;g.add(k);}
  const h=new T.Points(M.haloGeo,M.haloMat);h.renderOrder=6;g.add(h);const st=new T.Points(M.starGeo,M.starMat);st.renderOrder=8;g.add(st);
  if(M.beamGeo){const b=new T.Mesh(M.beamGeo,M.beamMat);b.renderOrder=7;g.add(b);}
  const gl=new T.Mesh(new T.PlaneGeometry(18,18),M.groundMat);gl.rotation.x=-Math.PI/2;gl.position.y=.04;gl.renderOrder=4;g.add(gl);
  const n=110,geo=new T.BufferGeometry(),pos=new Float32Array(n*3),sp=[];for(let i=0;i<n;i++){const a=R(0,6.28),r=R(.6,6);pos[i*3]=Math.cos(a)*r;pos[i*3+1]=R(0,9);pos[i*3+2]=Math.sin(a)*r;sp.push(R(.25,.8));}
  geo.setAttribute('position',new T.BufferAttribute(pos,3));const pts=new T.Points(geo,new T.PointsMaterial({map:M.haloMat.map,color:0xe9c4ff,size:.32,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));g.add(pts);
  /* v9.9: sem PointLight (pesava todos os materiais do jogo); o brilho vem das veias, halos e chão */
  if(scale)g.scale.setScalar(scale);g.userData.magic={pts,sp};return g;};
 // pulso: 0 = veias apagadas (quase escuro) · 1 = rachaduras acesas com feixes. ~1 s apagado / ~1 s aceso, transição rápida.
 E.magicPulse=t=>{const s=Math.sin(t*Math.PI-Math.PI/2);return .5+.5*Math.sign(s)*Math.pow(Math.abs(s),.35);};
 E.tickMagicTrees=function(list,dt,t){const M=MG,k=E.magicPulse(t);if(M){M.woodMat.emissiveIntensity=.1+3.4*k;M.beamMat.opacity=.7*k*k;M.haloMat.opacity=.08+.92*k;M.haloMat.size=.8+.7*k;M.groundMat.opacity=.15+.85*k;M.leafMat.emissiveIntensity=.08+.3*k;M.starMat.opacity=k*k;M.crysMat.emissiveIntensity=.35+1.6*k;M.coreMat.opacity=.25+.75*k;M.starMat.size=.6+1.6*k*(1+.15*Math.sin(t*9));}
  for(const g of list){const m=g.userData.magic;if(!m)continue;const P=m.pts.geometry.attributes.position;for(let i=0;i<P.count;i++){let y=P.getY(i)+m.sp[i]*dt;if(y>9)y=0;P.setY(i,y);P.setX(i,P.getX(i)+Math.sin(t*1.3+i)*dt*.12);}P.needsUpdate=true;
   const L=g.children.find(c=>c.isPointLight);if(L)L.intensity=.2+2.8*k;}};
 E.magicVisibility=function(list,px,pz){for(const g of list){g.visible=Math.hypot(g.position.x-px,g.position.z-pz)<(E.LEVE?60:95);}};
})();
