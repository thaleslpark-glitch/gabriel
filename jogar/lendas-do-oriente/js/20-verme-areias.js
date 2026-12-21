/* Lendas do Oriente v9.7 — GRANDE VERME DAS AREIAS (chefe do Deserto de Âmbar)
   Referências estudadas (só linguagem visual, nada copiado): vermes de areia do cinema/literatura de ficção científica,
   o verme de masmorra das cartas, o verme bobbit (cerdas iridescentes e antenas listradas) e ilustrações de vermes gigantes
   com fileiras de dentes. Resultado: corpo segmentado com dobras, cerdas laterais furta-cor, espinhos dorsais,
   boca de 4 pétalas que se abre mostrando anéis de dentes e a garganta em brasa, 4 antenas listradas e um monte de areia na base.
   Comportamento (no motor): balança, avança mordendo e, de tempos em tempos, MERGULHA e EXPLODE do chão sob o herói. */
(function(){
const T=THREE;const lin=c=>new T.Color(c).convertSRGBToLinear();
function skinTex(){const c=document.createElement('canvas');c.width=256;c.height=256;const g=c.getContext('2d');
 const gr=g.createLinearGradient(0,0,0,256);gr.addColorStop(0,'#c9a46a');gr.addColorStop(.5,'#9a7444');gr.addColorStop(1,'#6e5130');g.fillStyle=gr;g.fillRect(0,0,256,256);
 for(let i=0;i<5200;i++){g.fillStyle=`rgba(${60+Math.random()*80|0},${40+Math.random()*50|0},20,${Math.random()*.18})`;g.fillRect(Math.random()*256,Math.random()*256,1+Math.random()*3,1);}
 for(let k=0;k<7;k++){const y=k*38+8;g.strokeStyle='rgba(40,26,12,.55)';g.lineWidth=3;g.beginPath();for(let x=0;x<=256;x+=8)g.lineTo(x,y+Math.sin(x*.07+k)*4);g.stroke();g.strokeStyle='rgba(255,230,180,.22)';g.lineWidth=2;g.beginPath();for(let x=0;x<=256;x+=8)g.lineTo(x,y+5+Math.sin(x*.07+k)*4);g.stroke();}
 for(let i=0;i<60;i++){g.strokeStyle='rgba(50,30,14,.3)';g.lineWidth=1;g.beginPath();const x=Math.random()*256,y=Math.random()*256;g.moveTo(x,y);g.lineTo(x+Math.random()*6-3,y+10+Math.random()*14);g.stroke();}
 const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.encoding=T.sRGBEncoding;return t;}
function fleshTex(){const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');g.fillStyle='#8a1a12';g.fillRect(0,0,128,128);
 for(let i=0;i<260;i++){const r=1+Math.random()*4;g.fillStyle=`rgba(${200+Math.random()*55|0},${40+Math.random()*50|0},30,${.3+Math.random()*.5})`;g.beginPath();g.arc(Math.random()*128,Math.random()*128,r,0,7);g.fill();}
 const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;return t;}
function stripeTex(){const c=document.createElement('canvas');c.width=16;c.height=128;const g=c.getContext('2d');for(let i=0;i<16;i++){g.fillStyle=i%2?'#efe6d2':'#3a2a22';g.fillRect(0,i*8,16,8);}const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;return t;}
let TX=null;
E.buildWorm=function(){if(!TX)TX={skin:skinTex(),flesh:fleshTex(),stripe:stripeTex()};
 const root=new T.Group(),body=new T.Group();root.add(body);
 const skinM=new T.MeshStandardMaterial({map:TX.skin,color:0xffffff,roughness:.62,metalness:.08,envMapIntensity:.3});
 const ridgeM=new T.MeshStandardMaterial({color:lin(0x5a4228),envMapIntensity:.3,roughness:.75});
 const fleshM=new T.MeshStandardMaterial({map:TX.flesh,color:0xffffff,roughness:.45,emissive:0x5a0804,emissiveIntensity:.6,side:T.DoubleSide});
 const toothM=new T.MeshStandardMaterial({color:lin(0xf2e6c4),envMapIntensity:.3,roughness:.35,metalness:.05});
 const spikeM=new T.MeshStandardMaterial({color:lin(0x3a2a1a),envMapIntensity:.3,roughness:.5,metalness:.15});
 const stripeM=new T.MeshStandardMaterial({map:TX.stripe,roughness:.5});
 const N=18,segs=[];
 for(let i=0;i<N;i++){const u=i/(N-1),r=1.75-u*.55+(i>N-3?.25:0),g=new T.Group();
  const cyl=new T.Mesh(new T.CylinderGeometry(r*.97,r,1.12,22,1,true),skinM);cyl.material=skinM;g.add(cyl);
  const rid=new T.Mesh(new T.TorusGeometry(r*1.01,.13,6,24),ridgeM);rid.rotation.x=Math.PI/2;rid.position.y=-.56;g.add(rid);
  // cerdas laterais furta-cor (verme bobbit)
  const hue=(.08+i*.045)%1,bm=new T.MeshStandardMaterial({color:new T.Color().setHSL(hue,.55,.62),roughness:.25,metalness:.55,emissive:new T.Color().setHSL(hue,.8,.22),emissiveIntensity:.5});
  for(const sd of [-1,1])for(let k=0;k<3;k++){const b=new T.Mesh(new T.ConeGeometry(.07,.75,5),bm);b.position.set(sd*(r+.25),-.25+k*.25,(k-1)*.35);b.rotation.z=-sd*Math.PI/2+sd*.25;b.rotation.y=(k-1)*.3;g.add(b);}
  // espinhos dorsais em gancho
  if(i>1&&i<N-2){const sp=new T.Mesh(new T.ConeGeometry(.18,.9,6),spikeM);sp.position.set(0,0,-r-.25);sp.rotation.x=-Math.PI/2-.5;g.add(sp);}
  g.traverse(o=>{if(o.isMesh){o.castShadow=true;}});body.add(g);segs.push({g,r});}
 // cabeça: colar largo + 4 pétalas da boca com dentes + anéis de dentes na garganta
 const head=new T.Group();body.add(head);const R0=segs[N-1].r*1.08;
 const collar=new T.Mesh(new T.CylinderGeometry(R0*1.12,R0,1.0,24,1,true),skinM);collar.position.y=.2;head.add(collar);
 const lip=new T.Mesh(new T.TorusGeometry(R0*1.1,.2,8,28),ridgeM);lip.rotation.x=Math.PI/2;lip.position.y=.7;head.add(lip);
 const throat=new T.Mesh(new T.CircleGeometry(R0*1.05,24),new T.MeshBasicMaterial({color:0xff4a1a}));throat.rotation.x=-Math.PI/2;throat.position.y=.1;head.add(throat);
 for(let ring=0;ring<3;ring++){const rr=R0*(.95-ring*.25),n=14-ring*3;for(let k=0;k<n;k++){const a=k/n*Math.PI*2+ring*.3,t=new T.Mesh(new T.ConeGeometry(.09+ring*.01,.55-ring*.08,5),toothM);t.position.set(Math.cos(a)*rr,.35-ring*.12,Math.sin(a)*rr);t.lookAt(0,.5-ring*.12,0);t.rotateX(Math.PI/2);head.add(t);}}
 const glow=new T.Sprite(new T.SpriteMaterial({map:(E.GLOWTEX||null),color:0xff5a1a,transparent:true,opacity:.75,blending:T.AdditiveBlending,depthWrite:false}));glow.scale.set(4,4,1);glow.position.y=.6;head.add(glow);
 const petals=[];
 for(let k=0;k<4;k++){const hinge=new T.Group(),a=k/4*Math.PI*2;hinge.position.set(Math.cos(a)*R0*1.08,.75,Math.sin(a)*R0*1.08);hinge.rotation.y=-a+Math.PI/2;head.add(hinge);
  const sh=new T.Shape();sh.moveTo(-1.35,0);sh.quadraticCurveTo(-1.1,1.8,0,3.4);sh.quadraticCurveTo(1.1,1.8,1.35,0);sh.lineTo(-1.35,0);
  const pg=new T.ShapeGeometry(sh,10);const pp=pg.attributes.position;for(let i=0;i<pp.count;i++){const x=pp.getX(i),y=pp.getY(i);pp.setZ(i,-(x*x)*.22-y*.08);}pg.computeVertexNormals();
  const outer=new T.Mesh(pg,skinM.clone());outer.material.side=T.DoubleSide;outer.position.z=-.06;const inner=new T.Mesh(pg,fleshM);
  const pivot=new T.Group();pivot.add(outer,inner);hinge.add(pivot);
  // dentes na face interna da pétala
  for(let row=0;row<3;row++)for(let j=0;j<5-row;j++){const x=(j-(4-row)/2)*.42,y=.5+row*.85,t=new T.Mesh(new T.ConeGeometry(.08,.42,5),toothM);t.position.set(x,y,.12-(x*x)*.22-y*.08);t.rotation.x=Math.PI/2+.4;pivot.add(t);}
  pivot.traverse(o=>{if(o.isMesh)o.castShadow=true;});petals.push(pivot);}
 // antenas listradas
 const feel=[];for(let k=0;k<4;k++){let par=head;const a=k/4*Math.PI*2+Math.PI/4,chain=[];const base=new T.Group();base.position.set(Math.cos(a)*R0*.9,.9,Math.sin(a)*R0*.9);head.add(base);par=base;
  for(let j=0;j<8;j++){const s=new T.Group();s.position.y=j?.42:0;const c=new T.Mesh(new T.CylinderGeometry(.05-j*.004,.06-j*.004,.44,6),stripeM);c.position.y=.21;s.add(c);par.add(s);chain.push(s);par=s;}feel.push({chain,a});}
 // base: monte de areia e pedras
 const sandM=new T.MeshStandardMaterial({color:lin(0xc9a46a),envMapIntensity:.3,roughness:1});const mound=new T.Mesh(new T.SphereGeometry(3.6,24,10,0,Math.PI*2,0,Math.PI/2),sandM);mound.scale.y=.35;mound.receiveShadow=true;root.add(mound);
 const rockM=new T.MeshStandardMaterial({color:lin(0x8a7a62),envMapIntensity:.3,roughness:.95});for(let i=0;i<9;i++){const a=i/9*6.28+Math.random()*.4,rk=new T.Mesh(new T.DodecahedronGeometry(.35+Math.random()*.4,0),rockM);rk.position.set(Math.cos(a)*(3.6+Math.random()),.15,Math.sin(a)*(3.6+Math.random()));rk.rotation.set(Math.random()*3,Math.random()*3,0);rk.castShadow=true;root.add(rk);}
 // poeira
 const dust=[];const dm=new T.SpriteMaterial({map:(E.MISTTEX||null),color:0xd8b884,transparent:true,opacity:0,depthWrite:false});for(let i=0;i<10;i++){const d=new T.Sprite(dm.clone());d.userData={a:Math.random()*6.28,t:Math.random()*3};root.add(d);dust.push(d);}
 const P={root,worm:1,segs,head,petals,feel,dust,erupt:0};
 const tmpA=new T.Vector3(),tmpB=new T.Vector3(),up=new T.Vector3(0,1,0),q=new T.Quaternion();
 // pose: espinha ao longo de uma curva que sai do chão e se inclina para frente (+Z)
 P.custom=function(st,t,p){p=p||0;let H=9.5,lean=6.5,sway=Math.sin(t*.9)*.9,open=.18+Math.sin(t*1.7)*.08,dip=0,shake=0,sink=0;
  if(st==='walk'){H=8.2;lean=3;sway=Math.sin(t*3.2)*1.6;open=.12;}
  if(st==='attack'){const k=Math.sin(Math.min(1,p)*Math.PI);dip=k;open=.2+Math.min(1,p*2.2)*1.0;if(p>.55)open=1.2-(p-.55)*2;}
  if(st==='hit'){shake=Math.sin(t*60)*.25;open=.6;}
  if(st==='die'||st==='death'){sink=Math.min(1,p||0);open=1.1;}
  if(P.erupt>0){sink=Math.max(sink,P.erupt);}
  const pts=[];for(let i=0;i<=N;i++){const u=i/N;let y=H*Math.pow(u,.85)-1.2-dip*u*u*5.5-sink*(H+2)*(1-u*.2);let z=lean*u*u+dip*u*u*6.5;let x=sway*Math.sin(u*Math.PI*1.3+t*(st==='walk'?3:1))*u+shake*u;
   if(st==='walk')x+=Math.sin(u*9-t*6)*.5*u;if(sink>0)z+=sink*u*4;pts.push(tmpA.set(x,y,z).clone());}
  for(let i=0;i<N;i++){const a=pts[i],b=pts[i+1],g=segs[i].g;g.position.copy(a).lerp(b,.5);tmpB.subVectors(b,a).normalize();q.setFromUnitVectors(up,tmpB);g.quaternion.copy(q);}
  const a=pts[N-1],b=pts[N];P.head.position.copy(b);tmpB.subVectors(b,a).normalize();q.setFromUnitVectors(up,tmpB);P.head.quaternion.copy(q);
  for(const pv of petals)pv.rotation.x=-(.15+open*1.05);
  feel.forEach((f,k)=>f.chain.forEach((s,j)=>{s.rotation.x=Math.sin(t*2.3+k*1.7+j*.5)*.22+(j?0:-.5);s.rotation.z=Math.cos(t*1.9+k+j*.4)*.18;}));
  dust.forEach((d,i)=>{const u=d.userData;u.t+=.016;const ph=(u.t%3)/3;d.position.set(Math.cos(u.a)*(3+ph*2),.3+ph*2.2,Math.sin(u.a)*(3+ph*2));d.scale.setScalar(1.5+ph*2.5);d.material.opacity=Math.sin(ph*Math.PI)*(st==='walk'||P.erupt>0?.55:.22);});};
 P.custom('idle',0,0);return P;};
// registro do monstro
E.registerWorm=function(){const MT=E.MONSTERS;if(!MT||MT.verme_areia)return;const lv=130,k=14;
 MT.verme_areia={n:'Grande Verme das Areias',lv,hp:Math.round((20+17*lv+1.5*lv*lv)*k),dmg:Math.round((3+2*lv)*2.1),spd:2.8,xp:Math.round(8*Math.pow(lv,1.3)*30),ouro:[lv*60,lv*110],r:3.2,alc:6.5,cdA:2.4,h:11,chefe:1,esc:1,worm:1,build:()=>E.buildWorm()};};
E.registerWorm();
})();
