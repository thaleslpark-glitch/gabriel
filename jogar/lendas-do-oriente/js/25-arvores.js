// v9.9 (Claude) — Árvores procedurais detalhadas + Árvore Mágica (símbolo do jogo)
// Cada espécie é um PROTÓTIPO gerado uma vez (madeira = tronco+raízes+galhos ramificados, alguns quebrados;
// folhagem = cartões de folhas recortadas com alfa) e depois instanciado no mapa (poucas chamadas de desenho).
// Casca com textura e relevo gerados em canvas; Árvore Mágica com veios de luz no tronco e folhas que brilham.
(function(){
 'use strict';
 const T=window.THREE,E=window.E=window.E||{};
 let seed=4242;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647,R=(a,b)=>a+rnd()*(b-a);
 const cv=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return [c,c.getContext('2d')];};

 // ---------- texturas ----------
 function barkTex(base,glow){
  const W=256,H=512,[c,g]=cv(W,H),[hc,hg]=cv(W,H);g.fillStyle=base;g.fillRect(0,0,W,H);hg.fillStyle='#808080';hg.fillRect(0,0,W,H);
  // sulcos verticais ondulados da casca
  for(let i=0;i<46;i++){let x=R(0,W);const w=R(2,7),dark=R(.25,.55);g.strokeStyle=`rgba(20,12,6,${dark})`;hg.strokeStyle='#202020';g.lineWidth=hg.lineWidth=w;g.beginPath();hg.beginPath();g.moveTo(x,0);hg.moveTo(x,0);
   for(let y=0;y<=H;y+=16){x+=R(-5,5);g.lineTo(x,y);hg.lineTo(x,y);}g.stroke();hg.stroke();}
  // placas de casca com luz no topo
  for(let i=0;i<220;i++){const x=R(0,W),y=R(0,H),w=R(6,16),h=R(14,40);g.fillStyle=`rgba(255,240,215,${R(.03,.09)})`;g.fillRect(x,y,w,2);g.fillStyle=`rgba(0,0,0,${R(.05,.15)})`;g.fillRect(x,y+h,w,2);hg.fillStyle=`rgba(255,255,255,${R(.05,.18)})`;hg.fillRect(x,y,w,h);}
  // líquen/musgo
  for(let i=0;i<60;i++){const x=R(0,W),y=R(H*.55,H),r=R(3,12);g.fillStyle=`rgba(${R(70,110)|0},${R(110,140)|0},${R(50,70)|0},${R(.15,.35)})`;g.beginPath();g.arc(x,y,r,0,7);g.fill();}
  // nós da madeira
  for(let i=0;i<7;i++){const x=R(20,W-20),y=R(20,H-20);g.strokeStyle='rgba(30,18,8,.6)';g.lineWidth=2;g.beginPath();g.ellipse(x,y,R(5,9),R(9,15),0,0,7);g.stroke();hg.fillStyle='#303030';hg.beginPath();hg.ellipse(x,y,6,10,0,0,7);hg.fill();}
  let em=null;
  if(glow){const [ec,eg]=cv(W,H);eg.fillStyle='#000';eg.fillRect(0,0,W,H);
   // veios de luz que sobem pela casca e se ramificam
   for(let i=0;i<5;i++){let x=R(0,W),y=H;eg.strokeStyle=glow;eg.shadowColor=glow;eg.shadowBlur=10;eg.lineWidth=R(2,4);eg.beginPath();eg.moveTo(x,y);
    while(y>0){y-=R(10,24);x+=R(-14,14);eg.lineTo(x,y);if(rnd()<.18){eg.stroke();eg.lineWidth*=.7;eg.beginPath();eg.moveTo(x,y);}}eg.stroke();}
   for(let i=0;i<40;i++){eg.fillStyle=glow;eg.globalAlpha=R(.3,.9);eg.beginPath();eg.arc(R(0,W),R(0,H),R(1,3),0,7);eg.fill();}eg.globalAlpha=1;
   em=new T.CanvasTexture(ec);em.wrapS=em.wrapT=T.RepeatWrapping;}
  const map=new T.CanvasTexture(c),bump=new T.CanvasTexture(hc);[map,bump].forEach(t=>{t.wrapS=t.wrapT=T.RepeatWrapping;});map.encoding=T.sRGBEncoding;
  return {map,bump,em};
 }
 // cartão de folhagem: um galhinho com dezenas de folhas recortadas (alfa), nervura e brilho
 function leafCard(cols,shape,glow){
  const S=256,[c,g]=cv(S,S);g.clearRect(0,0,S,S);
  const twig=(x0,y0,x1,y1)=>{g.strokeStyle='#4a3420';g.lineWidth=3;g.beginPath();g.moveTo(x0,y0);g.quadraticCurveTo((x0+x1)/2+R(-20,20),(y0+y1)/2,x1,y1);g.stroke();};
  twig(S/2,S,S/2,S*.15);for(let i=0;i<6;i++){const y=S*R(.25,.85);twig(S/2,y,S*R(.1,.9),y-S*R(.1,.3));}
  const N=shape==='needle'?520:shape==='petal'?120:90;
  for(let i=0;i<N;i++){const a=R(0,Math.PI*2),r=Math.sqrt(rnd())*S*.44,x=S/2+Math.cos(a)*r,y=S*.52+Math.sin(a)*r*.95,rot=R(0,Math.PI*2),col=cols[(rnd()*cols.length)|0];
   g.save();g.translate(x,y);g.rotate(rot);
   if(shape==='needle'){g.strokeStyle=col;g.lineWidth=3;g.beginPath();g.moveTo(0,0);g.lineTo(0,R(14,22));g.stroke();}
   else if(shape==='petal'){g.fillStyle=col;for(let k=0;k<5;k++){g.rotate(Math.PI*2/5);g.beginPath();g.ellipse(0,5,4,7,0,0,7);g.fill();}g.fillStyle='#ffe9a0';g.beginPath();g.arc(0,0,2,0,7);g.fill();}
   else if(shape==='willow'){g.fillStyle=col;g.beginPath();g.ellipse(0,0,2.6,13,0,0,7);g.fill();}
   else if(shape==='maple'){g.fillStyle=col;g.beginPath();for(let k=0;k<5;k++){const aa=k/5*Math.PI*2-Math.PI/2;g.lineTo(Math.cos(aa)*12,Math.sin(aa)*12);g.lineTo(Math.cos(aa+.63)*5,Math.sin(aa+.63)*5);}g.closePath();g.fill();}
   else{const L=R(10,16),W2=L*.45;g.fillStyle=col;g.beginPath();g.moveTo(0,-L);g.quadraticCurveTo(W2,-L*.2,0,L);g.quadraticCurveTo(-W2,-L*.2,0,-L);g.fill();g.strokeStyle='rgba(0,0,0,.25)';g.lineWidth=1;g.beginPath();g.moveTo(0,-L);g.lineTo(0,L);g.stroke();g.fillStyle='rgba(255,255,230,.18)';g.beginPath();g.ellipse(-W2*.25,-L*.3,W2*.3,L*.35,0,0,7);g.fill();}
   g.restore();}
  if(glow){for(let i=0;i<26;i++){const x=R(S*.1,S*.9),y=R(S*.1,S*.9),q=g.createRadialGradient(x,y,0,x,y,9);q.addColorStop(0,'#fff');q.addColorStop(.3,glow);q.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=q;g.fillRect(x-9,y-9,18,18);}}
  const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;return t;
 }
 // ---------- geometria: tubo afunilado ao longo de uma curva + junção de geometrias ----------
 function merge(list){let n=0,ni=0;list.forEach(g=>{n+=g.attributes.position.count;ni+=g.index?g.index.count:g.attributes.position.count;});
  const pos=new Float32Array(n*3),nor=new Float32Array(n*3),uv=new Float32Array(n*2),idx=new Uint32Array(ni);let o=0,oi=0;
  list.forEach(g=>{const p=g.attributes.position,nn=g.attributes.normal,u=g.attributes.uv;pos.set(p.array,o*3);nor.set(nn.array,o*3);if(u)uv.set(u.array,o*2);
   if(g.index){const a=g.index.array;for(let i=0;i<a.length;i++)idx[oi+i]=a[i]+o;oi+=a.length;}else{for(let i=0;i<p.count;i++)idx[oi+i]=o+i;oi+=p.count;}o+=p.count;});
  const G=new T.BufferGeometry();G.setAttribute('position',new T.BufferAttribute(pos,3));G.setAttribute('normal',new T.BufferAttribute(nor,3));G.setAttribute('uv',new T.BufferAttribute(uv,2));G.setIndex(new T.BufferAttribute(idx,1));G.computeBoundingSphere();return G;}
 function limb(p0,dir,len,r0,r1,bend,segs){ // tubo com curvatura e leve torção
  const pts=[];let p=p0.clone(),d=dir.clone().normalize();for(let i=0;i<=segs;i++){pts.push(p.clone());d.add(new T.Vector3(R(-bend,bend),R(-bend*.3,bend*.5),R(-bend,bend))).normalize();p.addScaledVector(d,len/segs);}
  const curve=new T.CatmullRomCurve3(pts);const thin=r0<.07,tub=thin?Math.max(2,segs):segs*2,rad=thin?4:r0<.15?5:7;const g=new T.TubeGeometry(curve,tub,1,rad,false);
  const P=g.attributes.position,N=g.attributes.normal,ring=rad+1;for(let i=0;i<P.count;i++){const s=Math.floor(i/ring)/tub,r=r0+(r1-r0)*s,c=curve.getPointAt(Math.min(1,s));P.setXYZ(i,c.x+(P.getX(i)-c.x)*r,c.y+(P.getY(i)-c.y)*r,c.z+(P.getZ(i)-c.z)*r);}
  // TubeGeometry já sai com raio 1: reescala ao redor do eixo
  g.computeVertexNormals();return {g,end:pts[pts.length-1],dir:d};}
 // ---------- protótipos ----------
 const SP={
  carvalho:{h:3.4,r:.32,br:5,lv:3,bend:.25,cols:['#3f7a36','#4f8c3c','#5f9a44','#2f6a30'],shape:'leaf',cards:34,bark:'#5e4630',spread:1.3},
  pinheiro:{h:5.6,r:.26,br:16,lv:1,bend:.05,cols:['#2c5a36','#386a3e','#24502e','#1e4628'],shape:'needle',cards:90,bark:'#5a3e2a',spread:.7,conic:1},
  sakura:{h:3,r:.26,br:5,lv:3,bend:.35,cols:['#f2a6c4','#ffc4d5','#e78bac','#fff0f4'],shape:'petal',cards:30,bark:'#4a3428',spread:1.4},
  salgueiro:{h:3.4,r:.3,br:6,lv:2,bend:.2,cols:['#7c9a48','#90ad52','#a4bd62'],shape:'willow',cards:40,bark:'#544030',spread:1.2,droop:1},
  bordo:{h:3.6,r:.3,br:5,lv:3,bend:.25,cols:['#d58b31','#e5a43d','#f0bd54','#c4562a'],shape:'maple',cards:32,bark:'#5a3c2a',spread:1.25},
  pinheiro_neve:{h:5.2,r:.26,br:14,lv:1,bend:.05,cols:['#f4f8ff','#e8f0fa','#2c5a46','#386a52','#dfe9f5'],shape:'needle',cards:80,bark:'#4a3a2e',spread:.7,conic:1},
  palmeira:{h:5.4,r:.22,br:0,lv:0,bend:.06,cols:['#4f8a3a','#62a046','#3c7230'],shape:'willow',cards:14,bark:'#7a5a38',spread:.4,palm:1},
  magica:{h:4.2,r:.46,br:7,lv:3,bend:.3,cols:['#6fe0d0','#9af0ff','#c79bff','#7affc8','#4fb8a8'],shape:'leaf',cards:52,bark:'#5a4a5e',spread:1.6,glow:'#7ff6ff'}
 };
 const PROTO={};
 function buildProto(kind){if(PROTO[kind])return PROTO[kind];const s=SP[kind];seed=1000+kind.length*97;
  const wood=[],tips=[];
  // tronco com base alargada (raízes)
  const tr=limb(new T.Vector3(0,-.1,0),new T.Vector3(0,1,0),s.h,s.r,s.r*.45,s.bend*.25,6);wood.push(tr.g);
  for(let i=0;i<(s.palm?3:6);i++){const a=i/6*Math.PI*2+R(-.3,.3),d=new T.Vector3(Math.cos(a),-.45,Math.sin(a));wood.push(limb(new T.Vector3(Math.cos(a)*s.r*.6,.35,Math.sin(a)*s.r*.6),d,s.r*2.4,s.r*.55,.04,.1,3).g);}
  // galhos recursivos
  const grow=(p,d,len,r,lv)=>{const L=limb(p,d,len,r,r*.55,s.bend,4);wood.push(L.g);
   if(lv<=0){tips.push({p:L.end,d:L.dir,s:len});return;}
   const n=lv>=2?3:lv===1?1:2;for(let k=0;k<n;k++){const a=R(0,Math.PI*2),nd=L.dir.clone().add(new T.Vector3(Math.cos(a)*.9,R(.1,.6)*(s.droop?-.5:1),Math.sin(a)*.9)).normalize();
    if(rnd()<.1){wood.push(limb(L.end,nd,len*.35,r*.5,r*.35,.05,2).g);continue;} // galho quebrado (toco)
    grow(L.end.clone(),nd,len*R(.6,.78),r*.6,lv-1);}};
  if(s.palm){tips.push({p:tr.end,d:new T.Vector3(0,1,0),s:1.4});}
  else for(let i=0;i<s.br;i++){const y=s.conic?s.h*(.25+.7*i/s.br):s.h*R(.45,.85),a=i*2.4+R(-.3,.3),up=s.conic?-.15:R(.35,.8);
   grow(new T.Vector3(0,y,0),new T.Vector3(Math.cos(a),up,Math.sin(a)),(s.conic?s.h*.42*(1-i/s.br)+.4:s.h*.42)*s.spread,s.r*(s.conic?.35:.55),s.lv);}
  const wg=merge(wood);
  // folhagem: cartões cruzados nas pontas dos galhos
  const cards=[],q=new T.PlaneGeometry(1,1);const m4=new T.Matrix4(),qq=new T.Quaternion(),sc=new T.Vector3();
  const addCard=(p,size,rx,ry)=>{const g=q.clone();g.applyMatrix4(m4.compose(p,qq.setFromEuler(new T.Euler(rx,ry,R(-.4,.4))),sc.set(size,size*(s.droop?1.8:1),size)));cards.push(g);};
  if(s.palm){for(let i=0;i<9;i++){const a=i/9*Math.PI*2;const p=tr.end.clone().add(new T.Vector3(Math.cos(a)*1.1,-.3,Math.sin(a)*1.1));const g=q.clone();g.applyMatrix4(m4.compose(p.add(new T.Vector3(Math.cos(a)*.8,-.2,Math.sin(a)*.8)),qq.setFromEuler(new T.Euler(-1.0,-a+Math.PI/2,0)),sc.set(1.6,3.6,1)));cards.push(g);}}
  tips.forEach(t=>{const n=s.conic?3:3;for(let k=0;k<n;k++){const p=t.p.clone().add(new T.Vector3(R(-.35,.35),R(-.25,.3),R(-.35,.35)).multiplyScalar(s.spread));addCard(p,R(1.1,1.6)*(s.conic?1.5:1)*(kind==='magica'?1.2:1),R(-.6,.6),R(0,Math.PI));addCard(p,R(1,1.5),Math.PI/2+R(-.3,.3),R(0,Math.PI));}});
  // copa extra para encher a silhueta
  for(let i=0;i<Math.max(s.cards-tips.length*2,Math.round(s.cards*1.3))&&!s.palm;i++){const top=s.h*(s.conic?R(.3,1.05):R(.7,1.15)),rad=s.conic?(1-top/(s.h*1.1))*s.h*.42:s.h*.42*s.spread,a=R(0,6.28),rr=Math.sqrt(rnd())*rad;addCard(new T.Vector3(Math.cos(a)*rr,top,Math.sin(a)*rr),R(1.1,1.7)*(s.conic?1.4:1),R(-.8,.8),R(0,Math.PI));}
  const lg=merge(cards);
  // cor variando por cartão (sombra interna: mais escuro embaixo/dentro)
  const P=lg.attributes.position,col=new Float32Array(P.count*3);for(let i=0;i<P.count;i++){const y=P.getY(i),h=Math.min(1,Math.max(0,y/(s.h*1.15))),k=.62+.45*h;col[i*3]=col[i*3+1]=col[i*3+2]=k;}lg.setAttribute('color',new T.BufferAttribute(col,3));
  const bt=barkTex(s.bark,s.glow);bt.map.repeat.set(2,3);bt.bump.repeat.set(2,3);if(bt.em)bt.em.repeat.set(2,3);
  const woodMat=new T.MeshStandardMaterial({map:bt.map,bumpMap:bt.bump,bumpScale:.06,roughness:.93,metalness:0});
  if(bt.em){woodMat.emissiveMap=bt.em;woodMat.emissive=new T.Color(s.glow);woodMat.emissiveIntensity=1.1;}
  const lt=leafCard(s.cols,s.shape,s.glow);
  const leafMat=new T.MeshStandardMaterial({map:lt,alphaTest:.45,side:T.DoubleSide,roughness:.75,vertexColors:true,transparent:false});
  if(s.glow){leafMat.emissive=new T.Color(s.glow);leafMat.emissiveMap=lt;leafMat.emissiveIntensity=.55;}
  return PROTO[kind]={wood:wg,leaf:lg,woodMat,leafMat,h:s.h};}
 E.TREE_KINDS=['carvalho','sakura','salgueiro','bordo','pinheiro','palmeira'];
 E.treeProto=buildProto;
 // árvore avulsa (para cenas, menu, prancha)
 E.buildTree2=function(kind,scale){const p=buildProto(kind),g=new T.Group();const w=new T.Mesh(p.wood,p.woodMat),l=new T.Mesh(p.leaf,p.leafMat);w.castShadow=l.castShadow=true;w.receiveShadow=l.receiveShadow=true;g.add(w,l);if(scale)g.scale.setScalar(scale);return g;};
 // Árvore Mágica: protótipo + partículas de luz subindo + luz própria (só nas gigantes)
 E.buildMagicTree=function(scale,withLight){const g=E.buildTree2('magica',scale);
  const n=60,geo=new T.BufferGeometry(),pos=new Float32Array(n*3),sp=[];for(let i=0;i<n;i++){const a=R(0,6.28),r=R(.5,3.2);pos[i*3]=Math.cos(a)*r;pos[i*3+1]=R(0,6);pos[i*3+2]=Math.sin(a)*r;sp.push(R(.3,.9));}
  geo.setAttribute('position',new T.BufferAttribute(pos,3));const pm=new T.PointsMaterial({color:0x9ffcff,size:.18,transparent:true,opacity:.85,depthWrite:false,blending:T.AdditiveBlending});const pts=new T.Points(geo,pm);g.add(pts);
  if(withLight){const L=new T.PointLight(0x7ff6ff,1.6,18*scale/2,2);L.position.y=4;g.add(L);}
  g.userData.magic={pts,sp,t:0};return g;};
 E.tickMagicTrees=function(list,dt,t){for(const g of list){const m=g.userData.magic;if(!m)continue;const P=m.pts.geometry.attributes.position;for(let i=0;i<P.count;i++){let y=P.getY(i)+m.sp[i]*dt;if(y>6.5)y=0;P.setY(i,y);}P.needsUpdate=true;
  const L=g.children.find(c=>c.isPointLight);if(L)L.intensity=1.3+Math.sin(t*1.7)*.35;}};

 // ===== v9.9 ÁRVORE MÁGICA — símbolo do jogo (referência: arte do dono, 22/11) =====
 // tronco torcido de 3 fibras, raízes enormes, galho grosso quebrado (sem luz), veias roxas nas rachaduras,
 // copa lilás e feixes de luz roxa que pulsam: 1 s fraco (só veias) ↔ 1 s forte (feixes saindo das rachaduras)
 const VIOLET='#c46bff';
 function magicBark(glow){const W=512,H=256,[c,g]=cv(W,H),[hc,hg]=cv(W,H),[ec,eg]=cv(W,H);
  g.fillStyle='#16121a';g.fillRect(0,0,W,H);hg.fillStyle='#808080';hg.fillRect(0,0,W,H);
  for(let i=0;i<60;i++){let y=R(0,H);const w=R(2,6);g.strokeStyle=`rgba(22,12,8,${R(.3,.6)})`;hg.strokeStyle='#1c1c1c';g.lineWidth=hg.lineWidth=w;g.beginPath();hg.beginPath();g.moveTo(0,y);hg.moveTo(0,y);for(let x=0;x<=W;x+=14){y+=R(-4,4);g.lineTo(x,y);hg.lineTo(x,y);}g.stroke();hg.stroke();}
  for(let i=0;i<320;i++){const x=R(0,W),y=R(0,H),w=R(14,38),h=R(5,12);g.fillStyle=`rgba(${R(70,100)|0},${R(60,85)|0},${R(80,110)|0},${R(.08,.18)})`;g.fillRect(x,y,w,h);hg.fillStyle=`rgba(255,255,255,${R(.06,.2)})`;hg.fillRect(x,y,w,h);}
  for(let i=0;i<90;i++){const x=R(0,W*.45),y=R(0,H),r=R(3,13);g.fillStyle=`rgba(${R(30,45)|0},${R(40,55)|0},${R(25,35)|0},${R(.25,.45)})`;g.beginPath();g.arc(x,y,r,0,7);g.fill();}
  eg.fillStyle='#000';eg.fillRect(0,0,W,H);
  // rachaduras em forma de veias: ramificam ao longo do comprimento; centro escuro no mapa de cor, brilho no emissivo
  const vein=(x,y,w,dep)=>{let a=R(-.4,.4);const pts=[[x,y]];while(x<W&&w>.6){const st=R(10,22);a+=R(-.5,.5);a*=.8;x+=Math.cos(a)*st;y+=Math.sin(a)*st;pts.push([x,y]);
    if(dep<3&&rnd()<.16)vein(x,y,w*.6,dep+1);w*=.985;}
   for(const [ctx,col,lw,blur] of [[eg,glow,w*1.5,5],[eg,'#f4dcff',w*.45,0],[g,'#050207',w*1.6,0],[hg,'#000',w*2,0]]){ctx.save();ctx.strokeStyle=col;ctx.lineWidth=lw;ctx.shadowColor=glow;ctx.shadowBlur=blur;ctx.lineCap='round';ctx.beginPath();pts.forEach((q,i)=>i?ctx.lineTo(q[0],q[1]):ctx.moveTo(q[0],q[1]));ctx.stroke();ctx.restore();}};
  for(let i=0;i<6;i++)vein(R(-20,40),(i+.5)*H/6+R(-12,12),R(2.4,3.8),1);
  const T3=[c,hc,ec].map(x=>{const t=new T.CanvasTexture(x);t.wrapS=t.wrapT=T.RepeatWrapping;return t;});T3[0].encoding=T.sRGBEncoding;return {map:T3[0],bump:T3[1],em:T3[2]};}
 function tubeAlong(pts,r0,r1,rad){const curve=new T.CatmullRomCurve3(pts),n=pts.length*3,g=new T.TubeGeometry(curve,n,1,rad||10,false),P=g.attributes.position,ring=(rad||10)+1;
  for(let i=0;i<P.count;i++){const s=Math.floor(i/ring)/n,r=r0+(r1-r0)*Math.pow(s,.8),c=curve.getPointAt(Math.min(1,s));P.setXYZ(i,c.x+(P.getX(i)-c.x)*r,c.y+(P.getY(i)-c.y)*r,c.z+(P.getZ(i)-c.z)*r);}g.computeVertexNormals();return g;}
 function beamTex(){const [c,g]=cv(64,256);const q=g.createLinearGradient(0,256,0,0);q.addColorStop(0,'rgba(255,240,255,1)');q.addColorStop(.12,'rgba(214,140,255,.9)');q.addColorStop(.6,'rgba(170,80,255,.35)');q.addColorStop(1,'rgba(120,40,220,0)');g.fillStyle=q;g.fillRect(0,0,64,256);
  const m=g.getImageData(0,0,64,256);for(let y=0;y<256;y++)for(let x=0;x<64;x++){const k=Math.pow(Math.max(0,1-Math.abs(x-32)/32*(1+ (256-y)/256*0)),1.6);m.data[(y*64+x)*4+3]*=k;}g.putImageData(m,0,0);return new T.CanvasTexture(c);}
 let MAGIC=null;
 function buildMagic(){if(MAGIC)return MAGIC;seed=777;const wood=[],plain=[],tips=[];
  // tronco: 3 fibras torcendo uma na outra (como a arte), base larga
  for(let k=0;k<3;k++){const pts=[];for(let i=0;i<=8;i++){const y=i*.45,a=k*2.09+y*.75,rr=(.62-.04*i);pts.push(new T.Vector3(Math.cos(a)*rr,y-.1,Math.sin(a)*rr));}wood.push(tubeAlong(pts,.9,.42));}
  wood.push(tubeAlong([new T.Vector3(0,-.1,0),new T.Vector3(.05,1.6,0),new T.Vector3(0,3.4,.05)],1.15,.55));
  // raízes enormes que se espalham e mergulham no chão
  for(let i=0;i<11;i++){const a=i/11*6.283+R(-.2,.2),L=R(2.8,4.6),pts=[];for(let j=0;j<=5;j++){const s=j/5,d=.35+s*L;pts.push(new T.Vector3(Math.cos(a+s*R(-.25,.25))*d,.75*(1-s)*(1-s)+.02-.12*s,Math.sin(a+s*R(-.25,.25))*d));}wood.push(tubeAlong(pts,R(.45,.62),.06,8));}
  // galhos-mestres torcidos que abrem a copa larga
  const grow=(p,d,len,r,lv)=>{const L=limb(p,d,len,r,r*.6,.28,5);wood.push(L.g);if(lv<=0){tips.push({p:L.end});return;}
   for(let k=0;k<(lv>=2?3:2);k++){const a=R(0,6.28),nd=L.dir.clone().add(new T.Vector3(Math.cos(a)*1.1,R(-.05,.45),Math.sin(a)*1.1)).normalize();if(rnd()<.08){plain.push(limb(L.end,nd,len*.3,r*.5,r*.35,.05,2).g);continue;}grow(L.end.clone(),nd,len*R(.62,.8),r*.62,lv-1);}};
  for(let i=0;i<6;i++){const a=i*1.05+R(-.2,.2);if(i===2)continue;grow(new T.Vector3(Math.cos(a)*.2,R(2.6,3.4),Math.sin(a)*.2),new T.Vector3(Math.cos(a),R(.35,.75),Math.sin(a)),R(2.2,2.8),.36,3);}
  // galho grosso QUEBRADO: casca normal, ponta irregular, sem luz
  const ba=2*1.05,bd=new T.Vector3(Math.cos(ba),.18,Math.sin(ba)).normalize(),b0=new T.Vector3(Math.cos(ba)*.5,2.1,Math.sin(ba)*.5),bend=b0.clone().addScaledVector(bd,3.1);
  plain.push(tubeAlong([b0,b0.clone().addScaledVector(bd,1.2).add(new T.Vector3(0,.2,0)),bend],.62,.5,12));
  const cap=new T.CylinderGeometry(.46,.5,.14,12,1);const P=cap.attributes.position;for(let i=0;i<P.count;i++)if(P.getY(i)>0)P.setY(i,P.getY(i)+R(0,.32)*(rnd()<.5?1:.3));cap.computeVertexNormals();
  cap.applyMatrix4(new T.Matrix4().compose(bend,new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),bd),new T.Vector3(1,1,1)));plain.push(cap);
  for(let i=0;i<6;i++){const sp=new T.ConeGeometry(R(.05,.09),R(.3,.6),4);sp.applyMatrix4(new T.Matrix4().compose(bend.clone().add(new T.Vector3(R(-.25,.25),R(-.25,.25),R(-.25,.25))),new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),bd.clone().add(new T.Vector3(R(-.4,.4),R(-.4,.4),R(-.4,.4))).normalize()),new T.Vector3(1,1,1)));plain.push(sp);}
  // musgo pendurado do galho quebrado
  const moss=[];for(let i=0;i<14;i++){const t=R(.2,1),p=b0.clone().lerp(bend,t);const q=new T.PlaneGeometry(.12,R(.5,1.2));q.translate(0,-.4,0);q.applyMatrix4(new T.Matrix4().compose(p.add(new T.Vector3(R(-.2,.2),-.35,R(-.2,.2))),new T.Quaternion().setFromEuler(new T.Euler(0,R(0,6),0)),new T.Vector3(1,1,1)));moss.push(q);}
  // copa lilás: cartões grandes nas pontas + enchimento em cúpula larga
  const cards=[],q=new T.PlaneGeometry(1,1),m4=new T.Matrix4(),qq=new T.Quaternion(),sc=new T.Vector3();const add=(p,s,rx,ry)=>{const g=q.clone();g.applyMatrix4(m4.compose(p,qq.setFromEuler(new T.Euler(rx,ry,R(-.4,.4))),sc.set(s,s,s)));cards.push(g);};
  tips.forEach(t=>{for(let k=0;k<3;k++){const p=t.p.clone().add(new T.Vector3(R(-.5,.5),R(-.3,.4),R(-.5,.5)));add(p,R(1.4,2),R(-.6,.6),R(0,3.1));add(p,R(1.2,1.8),1.57+R(-.3,.3),R(0,3.1));}});
  for(let i=0;i<70;i++){const a=R(0,6.28),rr=Math.sqrt(rnd())*4.6,top=4.4+R(-.6,1)-rr*.18;add(new T.Vector3(Math.cos(a)*rr,top,Math.sin(a)*rr),R(1.5,2.2),R(-.8,.8),R(0,3.1));}
  const lg=merge(cards),LP=lg.attributes.position,col=new Float32Array(LP.count*3);for(let i=0;i<LP.count;i++){const k=.55+.5*Math.min(1,Math.max(0,(LP.getY(i)-3)/3));col[i*3]=col[i*3+1]=col[i*3+2]=k;}lg.setAttribute('color',new T.BufferAttribute(col,3));
  const bt=magicBark(VIOLET);bt.map.repeat.set(1,2);bt.bump.repeat.set(1,2);bt.em.repeat.set(1,2);
  const woodMat=new T.MeshStandardMaterial({map:bt.map,bumpMap:bt.bump,bumpScale:.09,roughness:.7,metalness:.15,emissiveMap:bt.em,emissive:new T.Color(VIOLET),emissiveIntensity:1});
  const plainMat=new T.MeshStandardMaterial({map:bt.map,bumpMap:bt.bump,bumpScale:.09,roughness:.95});
  const mossMat=new T.MeshStandardMaterial({color:0x2c2a30,roughness:1,side:T.DoubleSide});
  const lt=leafCard(['#1c1622','#241a2e','#15111a','#2e2238','#3a2650','#0f0c12'],'leaf','#c46bff');
  const leafMat=new T.MeshStandardMaterial({map:lt,alphaTest:.45,side:T.DoubleSide,roughness:.7,vertexColors:true,emissive:new T.Color('#9b4ae0'),emissiveMap:lt,emissiveIntensity:.15});
  // feixes de luz saindo das rachaduras do tronco e das raízes (dois planos cruzados cada)
  const bt2=beamTex(),beams=[];for(let i=0;i<15;i++){const a=R(0,6.28),y=i<4?R(.15,.5):R(.7,2.8),r0=y<.6?R(.9,1.5):R(.6,.8),o=new T.Vector3(Math.cos(a)*r0,y,Math.sin(a)*r0),d=new T.Vector3(Math.cos(a),R(.25,.9),Math.sin(a)).normalize(),len=R(2.4,4.4),w=R(.28,.5);
   for(const rot of [0,1.57]){const g=new T.PlaneGeometry(w,len);g.translate(0,len/2,0);g.rotateY(rot);g.applyMatrix4(new T.Matrix4().compose(o,new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d),new T.Vector3(1,1,1)));beams.push(g);}}
  const beamMat=new T.MeshBasicMaterial({map:bt2,color:0xd9a0ff,transparent:true,opacity:.7,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide});
  return MAGIC={wood:merge(wood),plain:merge(plain),moss:merge(moss),leaf:lg,beam:merge(beams),woodMat,plainMat,mossMat,leafMat,beamMat};}
 E.buildMagicTree=function(scale,withLight){const M=buildMagic(),g=new T.Group();
  [[M.wood,M.woodMat],[M.plain,M.plainMat],[M.moss,M.mossMat],[M.leaf,M.leafMat]].forEach(([geo,mat])=>{const m=new T.Mesh(geo,mat);m.castShadow=m.receiveShadow=true;g.add(m);});
  const bm=new T.Mesh(M.beam,M.beamMat);bm.renderOrder=5;g.add(bm);
  const n=80,geo=new T.BufferGeometry(),pos=new Float32Array(n*3),sp=[];for(let i=0;i<n;i++){const a=R(0,6.28),r=R(.4,4.2);pos[i*3]=Math.cos(a)*r;pos[i*3+1]=R(0,7);pos[i*3+2]=Math.sin(a)*r;sp.push(R(.3,.9));}
  geo.setAttribute('position',new T.BufferAttribute(pos,3));const pts=new T.Points(geo,new T.PointsMaterial({color:0xe0a8ff,size:.16,transparent:true,opacity:.9,depthWrite:false,blending:T.AdditiveBlending}));g.add(pts);
  if(withLight){const L=new T.PointLight(0xb36bff,1.6,9*scale,2);L.position.y=2;g.add(L);}
  if(scale)g.scale.setScalar(scale);g.userData.magic={pts,sp};return g;};
 // pulso: k=0 → veias brilhando pouco (imagem 3); k=1 → feixes fortes saindo das rachaduras (imagem 2). Ciclo 2 s: ~1 s fraco, ~1 s forte.
 E.magicPulse=t=>{const s=Math.sin(t*Math.PI-Math.PI/2);return .5+.5*Math.sign(s)*Math.pow(Math.abs(s),.45);};
 E.tickMagicTrees=function(list,dt,t){const M=MAGIC;if(M){const k=E.magicPulse(t);M.woodMat.emissiveIntensity=.08+2.2*k;M.beamMat.opacity=.9*k;M.leafMat.emissiveIntensity=.05+.5*k;}
  for(const g of list){const m=g.userData.magic;if(!m)continue;const P=m.pts.geometry.attributes.position;for(let i=0;i<P.count;i++){let y=P.getY(i)+m.sp[i]*dt;if(y>7)y=0;P.setY(i,y);}P.needsUpdate=true;
   const L=g.children.find(c=>c.isPointLight);if(L&&M)L.intensity=.15+2.6*E.magicPulse(t);}};
})();
