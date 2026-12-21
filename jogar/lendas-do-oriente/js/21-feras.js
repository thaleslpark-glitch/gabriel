/* Lendas do Oriente v9.7 — FERAS: pets refeitos, formas de Lobo e Urso do Domador e serpentes.
   Quadrúpede procedural estilizado (proporção de MOBA): peito largo, cintura fina, patas fortes, cabeça expressiva,
   pelagem em 3 tons (dorso escuro, corpo, peito/barriga clara), olhos com brilho, orelhas e cauda por espécie.
   Referências de anatomia: lobo-cinzento, raposa-vermelha, pantera-negra, panda-gigante, urso-pardo; serpentes:
   naja (capuz), víbora (cabeça triangular), jiboia (corpo grosso com manchas). */
(function(){
const T=THREE;
// ===== v9.7b: anatomia por SEÇÕES (loft) — corpo, pescoço, cabeça, patas e cauda são superfícies contínuas =====
// Cada espécie é descrita por perfis laterais (posição ao longo do corpo, altura, meia-largura, meia-altura), como num desenho
// de anatomia: peito fundo e cintura recolhida no lobo; tronco baixo e comprido na pantera; barril redondo no panda;
// cernelha alta no urso; pescoço curvo, corcova e pernas longas no camelo. Pelagem em contra-sombra (dorso escuro, barriga clara).
const lin=c=>new T.Color(c).convertSRGBToLinear();
function smoothPts(P,k){const out=[];for(let i=0;i<P.length-1;i++){const a=P[i],b=P[i+1],a0=P[Math.max(0,i-1)],b1=P[Math.min(P.length-1,i+2)];for(let j=0;j<k;j++){const t=j/k,t2=t*t,t3=t2*t;const cr=(p0,p1,p2,p3)=>.5*((2*p1)+(-p0+p2)*t+(2*p0-5*p1+4*p2-p3)*t2+(-p0+3*p1-3*p2+p3)*t3);out.push(a.map((_,q)=>cr(a0[q],a[q],b[q],b1[q])));}}out.push(P[P.length-1]);return out;}
// P: [x,y,z,rx,ry]  · colorFn(top 0..1, u 0..1, x,y,z) → [r,g,b]
function loft(P0,seg,colorFn,k=4){const P=smoothPts(P0,k),pos=[],col=[],idx=[],up=new T.Vector3(),tg=new T.Vector3(),sd=new T.Vector3(),u2=new T.Vector3();
 for(let i=0;i<P.length;i++){const a=P[Math.max(0,i-1)],b=P[Math.min(P.length-1,i+1)];tg.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize();up.set(0,1,0);if(Math.abs(tg.y)>.92)up.set(0,0,-1);sd.crossVectors(tg,up).normalize();u2.crossVectors(sd,tg).normalize();
  const [x,y,z,rx,ry]=P[i];for(let j=0;j<=seg;j++){const an=j/seg*Math.PI*2,c=Math.cos(an),s=Math.sin(an);const px=x+sd.x*c*rx+u2.x*s*ry,py=y+sd.y*c*rx+u2.y*s*ry,pz=z+sd.z*c*rx+u2.z*s*ry;pos.push(px,py,pz);const C=colorFn((s+1)/2,i/(P.length-1),px,py,pz,c);col.push(C[0],C[1],C[2]);}}
 const W=seg+1;for(let i=0;i<P.length-1;i++)for(let j=0;j<seg;j++){const A=i*W+j,B=A+W;idx.push(A,B,A+1,B,B+1,A+1);}
 // tampas
 for(const [ri,sgn] of [[0,-1],[P.length-1,1]]){const c0=pos.length/3,[x,y,z]=P[ri];pos.push(x,y,z);const C=colorFn(.5,ri?1:0,x,y,z,0);col.push(C[0],C[1],C[2]);for(let j=0;j<seg;j++){const A=ri*W+j;if(sgn<0)idx.push(c0,A+1,A);else idx.push(c0,A,A+1);}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setIndex(idx);g.computeVertexNormals();return g;}
const SP={
 lobo:{c:0x80858e,back:0x3e434c,belly:0xe4e2da,sock:0x5a5e66,eye:0xffcc40,size:1,ear:'pt',tail:'bushy',body:'lobo',legH:.5,head:'lobo',BS:1.25,HS:.85},
 lobo_forma:{c:0x6c7180,back:0x262a38,belly:0xd8d6cc,sock:0x30343e,eye:0x7affff,size:1.75,ear:'pt',tail:'bushy',body:'lobo',legH:.55,head:'lobo',BS:1.35,HS:.9,glow:0x6ae0ff,fang:1},
 raposa:{c:0xd9742a,back:0xb0501a,belly:0xf6efe0,sock:0x2a1e1a,eye:0xffc040,size:.8,ear:'big',tail:'fox',body:'raposa',legH:.4,head:'raposa',BS:1.2,HS:.85},
 pantera:{c:0x1f1d26,back:0x0f0d14,belly:0x34303c,sock:0x15131a,eye:0xb8ff4a,size:1.05,ear:'cat',tail:'long',body:'pantera',legH:.44,head:'gato',sheen:1,BS:1.2,HS:.8},
 panda:{c:0xf2f0ea,back:0xf0eee6,belly:0xfaf8f2,sock:0x18181c,eye:0x2a1a10,size:.95,ear:'panda',tail:'stub',body:'panda',legH:.36,head:'panda',patch:1,BS:1.05,HS:.88},
 urso:{c:0x6e4628,back:0x40280f,belly:0x8e6644,sock:0x35200f,eye:0xffa040,size:1.9,ear:'round',tail:'stub',body:'urso',legH:.44,head:'urso',fang:1,BS:1.1,HS:.88},
 camelo:{c:0xc89a62,back:0xa87a46,belly:0xe0c49a,sock:0x9a7046,eye:0x2a1a10,size:1.25,ear:'small',tail:'thin',body:'camelo',legH:.95,head:'camelo',BS:1.55,HS:1},
 leao_draco:{c:0xc88736,back:0x81471e,belly:0xe6c17c,sock:0x69401e,eye:0xffc345,size:1.42,ear:'round',tail:'thin',body:'urso',legH:.58,head:'urso',BS:1.28,HS:1.05,mane:1},
 espirito:{c:0x8fd8ff,back:0x4a98e0,belly:0xe0f6ff,sock:0x6ab8ff,eye:0xffffff,size:1,ear:'pt',tail:'bushy',body:'lobo',legH:.5,head:'lobo',ghost:1,BS:1.25,HS:.85},
 sombrio:{c:0x2e2a34,back:0x121018,belly:0x5a5462,sock:0x121018,eye:0xff3a2a,size:1,ear:'pt',tail:'bushy',body:'lobo',legH:.5,head:'lobo',fang:1,BS:1.25,HS:.85}
};
E.QUAD_SPECIES=SP;
function mat(c,o={}){const m=new T.MeshStandardMaterial(Object.assign({roughness:.78,metalness:0},o));m.color=lin(c);m.envMapIntensity=.35;return m;}
// perfis do tronco: [z, y, meia-largura, meia-altura] do pescoço (frente) até a garupa
const BODY={
 lobo:[[.62,.34,.08,.1],[.52,.24,.11,.14],[.4,.1,.16,.2],[.26,.0,.19,.25],[.1,.03,.16,.21],[-.08,.08,.12,.15],[-.26,.07,.15,.17],[-.4,.06,.12,.13],[-.48,.07,.06,.07]],
 raposa:[[.6,.32,.07,.08],[.5,.22,.09,.11],[.38,.08,.13,.16],[.24,.0,.15,.19],[.08,.03,.13,.16],[-.1,.07,.1,.12],[-.28,.06,.12,.14],[-.42,.06,.09,.1],[-.5,.07,.05,.05]],
 pantera:[[.64,.24,.08,.1],[.54,.14,.11,.13],[.42,.04,.15,.17],[.26,-.02,.17,.19],[.04,.0,.15,.17],[-.18,.02,.14,.15],[-.38,.05,.16,.17],[-.54,.06,.12,.12],[-.62,.08,.06,.06]],
 panda:[[.5,.28,.14,.14],[.42,.18,.2,.2],[.28,.06,.29,.3],[.06,.04,.32,.32],[-.16,.05,.3,.3],[-.34,.04,.24,.24],[-.44,.05,.12,.12]],
 urso:[[.56,.24,.12,.14],[.46,.16,.18,.2],[.32,.12,.25,.3],[.14,.06,.27,.3],[-.06,.04,.25,.27],[-.26,.04,.23,.25],[-.42,.04,.16,.17],[-.5,.05,.07,.07]],
 camelo:[[.4,.16,.09,.12],[.3,.07,.15,.21],[.2,.06,.17,.26],[.08,.12,.17,.34],[-.04,.15,.165,.37],[-.16,.1,.165,.3],[-.28,.05,.15,.2],[-.38,.06,.12,.15],[-.45,.08,.06,.07]]
};
// cabeças: [z, y, meia-largura, meia-altura] da nuca ao focinho
const HEAD={
 lobo:[[-.08,.0,.1,.1],[0,.02,.13,.12],[.1,.0,.12,.1],[.18,-.03,.075,.07],[.27,-.04,.055,.05],[.33,-.045,.035,.035]],
 raposa:[[-.07,.0,.09,.09],[0,.01,.11,.1],[.09,-.01,.09,.08],[.18,-.03,.05,.045],[.27,-.04,.03,.028],[.31,-.042,.02,.02]],
 gato:[[-.08,.0,.11,.1],[0,.01,.14,.12],[.08,.0,.13,.1],[.14,-.025,.085,.065],[.19,-.035,.05,.042]],
 panda:[[-.1,.0,.15,.15],[0,.01,.19,.18],[.1,-.01,.17,.15],[.17,-.05,.09,.075],[.22,-.06,.05,.045]],
 urso:[[-.1,.0,.13,.13],[0,.02,.16,.15],[.1,.0,.14,.12],[.19,-.04,.085,.075],[.27,-.05,.06,.055],[.3,-.05,.04,.04]],
 camelo:[[-.06,.0,.07,.08],[0,.01,.08,.09],[.1,-.01,.07,.08],[.2,-.04,.065,.07],[.28,-.06,.055,.06],[.32,-.065,.04,.045]]
};
function mkMat(s,o={}){const m=new T.MeshStandardMaterial(Object.assign({vertexColors:true,roughness:s.sheen?.42:.86,metalness:s.sheen?.2:0},o));m.envMapIntensity=.35;if(s.ghost){m.transparent=true;m.opacity=.8;m.emissive=lin(s.c);m.emissiveIntensity=.5;}return m;}
const hash=(x,y,z)=>{const v=Math.sin(x*127.1+y*311.7+z*74.7)*43758.5453;return v-Math.floor(v);};
E.buildQuad=function(kind){const s=SP[kind]||SP.lobo;const root=new T.Group();const LH=s.legH;
 const cC=lin(s.c),cB=lin(s.back),cW=lin(s.belly),cS=lin(s.sock),cK=lin(0x141418);
 const fur=(top,u,x,y,z,cs)=>{const n=.9+hash(x*9,y*9,z*9)*.18;let c;
  if(top>.62)c=cC.clone().lerp(cB,Math.min(1,(top-.62)/.3));else if(top<.32)c=cC.clone().lerp(cW,Math.min(1,(.32-top)/.25));else c=cC.clone();
  if(s.body==='panda'&&z>.12&&z<.36&&top>.15)c=cK.clone();            // faixa preta dos ombros do panda
  if(s.body==='urso'&&top>.8)c=cB.clone().lerp(cC,.2);
  return [c.r*n,c.g*n,c.b*n];};
 const legFur=(top,u)=>{const c=u>.55?cS.clone():cC.clone().lerp(cS,Math.max(0,(u-.25)/.3));if(s.body==='panda')return [cK.r,cK.g,cK.b];return [c.r,c.g,c.b];};
 const M=mkMat(s);const body=new T.Group();body.position.y=LH+.035;root.add(body);
 const BS=s.BS||1,prof=BODY[s.body].map(q=>[q[0]*BS,q[1]*BS,q[2]*BS,q[3]*BS]);const bm=new T.Mesh(loft(prof.map(q=>[0,q[1],q[0],q[2],q[3]]),18,fur),M);bm.castShadow=true;body.add(bm);
 // corcova do camelo e cernelha do urso
 // corcova: agora faz parte do próprio perfil do tronco (nasce do dorso e se funde à linha das costas)
 // pescoço + cabeça (o pescoço do camelo é longo e curvo)
 const nk=s.body==='camelo'?[[0,-.02,.26,.12,.15],[0,.1,.36,.085,.105],[0,.3,.48,.07,.08],[0,.52,.54,.065,.07],[0,.7,.52,.06,.065]]:null;
 const neck=new T.Group();const n0=prof[0];neck.position.set(0,n0[1],n0[0]);body.add(neck);
 if(nk){const ns=BS*.75;const nm=new T.Mesh(loft(nk.map(q=>[q[0],(q[1]-.1)*ns,(q[2]-.36)*ns,q[3]*ns*1.2,q[4]*ns*1.2]),12,fur),M);neck.add(nm);}
 const head=new T.Group();head.position.set(0,nk?.62*BS*.75:.1,nk?.16*BS*.75:.05);head.scale.setScalar(s.HS||1);neck.add(head);
 const hp=HEAD[s.head];
 // pescoço contínuo ligando o tronco à nuca (preenche o vão entre cabeça e corpo)
 if(!nk){const HS=s.HS||1,hb=hp[0],hz=.05+hb[0]*HS,hy=.1+hb[1]*HS;const pts=[[0,-.05,-.12,n0[2]*1.05,n0[3]*1.05],[0,.0,-.04,(n0[2]+hb[2]*HS)*.55,(n0[3]+hb[3]*HS)*.55],[0,hy-.02,hz-.02,hb[2]*HS*1.02,hb[3]*HS*1.02],[0,hy,hz+.03,hb[2]*HS*.9,hb[3]*HS*.9]];
  const nm=new T.Mesh(loft(pts,16,(top,u,x,y,z)=>{if(s.body==='panda')return [cK.r,cK.g,cK.b];return top<.35?[cW.r,cW.g,cW.b]:fur(top,u,x,y,z);}),M);nm.castShadow=true;neck.add(nm);}const hm=new T.Mesh(loft(hp.map(q=>[0,q[1],q[0],q[2],q[3]]),16,(top,u,x,y,z)=>{if(s.patch&&Math.abs(x)>.06&&z>.04&&z<.14&&y>-.03&&y<.06)return [cK.r,cK.g,cK.b];if(u>.55&&top<.45)return [cW.r,cW.g,cW.b];return fur(top,u,x,y,z);}),M);hm.castShadow=true;head.add(hm);
 if(s.mane){const mane=new T.Group();mane.position.set(0,.025,-.035);head.add(mane);const baseM=mat(0x754019,{roughness:.88}),goldM=mat(0xb96c25,{roughness:.84}),litM=mat(0xd89a3d,{roughness:.82});const core=new T.Mesh(new T.SphereGeometry(.255,16,12),baseM);core.scale.set(1.25,1.24,.92);core.castShadow=true;mane.add(core);for(let i=0;i<14;i++){const a=i/14*Math.PI*2,rr=.24,tuft=new T.Mesh(new T.ConeGeometry(.09,.27,6),i%4===0?litM:goldM);tuft.position.set(Math.cos(a)*rr,Math.sin(a)*rr,.01);tuft.rotation.z=a-Math.PI/2;tuft.rotation.x=(i%2?-.12:.16);tuft.castShadow=true;mane.add(tuft);}}
 const tipZ=hp[hp.length-1][0],tipY=hp[hp.length-1][1];const nose=new T.Mesh(new T.SphereGeometry(.028,10,8),new T.MeshStandardMaterial({color:lin(0x121214),roughness:.35}));nose.position.set(0,tipY+.01,tipZ+.01);nose.scale.set(1.2,.85,.8);head.add(nose);
 const eyeM=new T.MeshStandardMaterial({color:lin(s.eye),emissive:lin(s.eye),emissiveIntensity:(s.ghost||kind==='sombrio'||kind==='lobo_forma')?1.6:.4,roughness:.15});
 const eZ=hp[2][0]-.01,eX=hp[2][2]*.72,eY=hp[2][1]+hp[2][3]*.45;
 for(const sd of [-1,1]){const e=new T.Mesh(new T.SphereGeometry(.024,10,8),eyeM);e.position.set(sd*eX,eY,eZ);e.scale.set(1,.8,.7);head.add(e);const pu=new T.Mesh(new T.SphereGeometry(.011,6,4),new T.MeshBasicMaterial({color:0x050505}));pu.position.set(sd*(eX+.006),eY,eZ+.016);head.add(pu);
  // orelhas: triângulo curvo com parte interna clara
  const er=s.ear,ew=er==='big'?.075:er==='pt'?.06:er==='small'?.03:er==='cat'?.05:.05,eh=er==='big'?.2:er==='pt'?.15:er==='small'?.05:er==='cat'?.075:.07;
  const sh=new T.Shape();if(er==='round'||er==='panda'){sh.absellipse(0,eh*.6,ew,eh*.75,0,Math.PI*2);}else{sh.moveTo(-ew,0);sh.quadraticCurveTo(-ew*.6,eh*.6,0,eh);sh.quadraticCurveTo(ew*.6,eh*.6,ew,0);sh.lineTo(-ew,0);}
  const eg=new T.ExtrudeGeometry(sh,{depth:.015,bevelEnabled:true,bevelThickness:.008,bevelSize:.008,bevelSegments:2});const ecol=s.patch?cK:cB;const em=new T.Mesh(eg,new T.MeshStandardMaterial({color:ecol,roughness:.85}));
  em.position.set(sd*hp[1][2]*.62,hp[1][1]+hp[1][3]*.78,hp[1][0]-.02);em.rotation.set(-.25,sd*.35,-sd*.28);head.add(em);
  if(er!=='panda'&&er!=='small'){const ig=new T.ShapeGeometry(sh);const im=new T.Mesh(ig,new T.MeshStandardMaterial({color:lin(0xe8c8b8),roughness:.9,side:T.DoubleSide}));im.scale.setScalar(.65);im.position.set(0,eh*.12,.026);em.add(im);}}
 if(s.ruff)for(let i=0;i<9;i++){const a=(i/8-.5)*2.6,c=new T.Mesh(new T.ConeGeometry(.045,.18,5),new T.MeshStandardMaterial({color:cC.clone().lerp(cW,.35),roughness:.9}));c.position.set(Math.sin(a)*.13,-.06+Math.cos(a)*.05,-.04);c.rotation.set(-1.9,0,a*.7);head.add(c);}
 if(s.fang)for(const sd of [-1,1]){const f=new T.Mesh(new T.ConeGeometry(.012,.06,5),new T.MeshStandardMaterial({color:lin(0xf4ecd8)}));f.position.set(sd*.025,tipY-.045,tipZ-.03);f.rotation.x=Math.PI;head.add(f);}
 // patas: coxa musculosa → canela fina → pata; posteriores com jarrete (dobra para trás); urso e panda plantígrados
 const legs=[];const plant=s.body==='urso'||s.body==='panda';const LW=s.body==='panda'||s.body==='urso'?1.5:s.body==='camelo'?.8:1;
 const zF=prof[2][0]-.02,zB=prof[prof.length-3][0];
 for(const [x,z,fr] of [[.11*BS,zF,1],[-.11*BS,zF,1],[.11*BS,zB,0],[-.11*BS,zB,0]]){const hip=new T.Group();hip.position.set(x*(s.body==='panda'||s.body==='urso'?1.9:1),-.02,z);body.add(hip);
  const L1=LH*.5,L2=LH*.55,LW2=LW*BS*.95;
  const up=fr?[[0,.12,0,.1*LW2,.13*LW2],[0,-L1*.4,.01,.075*LW2,.085*LW2],[0,-L1,0,.05*LW2,.055*LW2]]:[[0,.12,0,.12*LW2,.15*LW2],[0,-L1*.4,.05,.085*LW2,.1*LW2],[0,-L1,.03,.05*LW2,.06*LW2]];
  hip.add(Object.assign(new T.Mesh(loft(up,12,(t,u)=>legFur(t,u*.4)),M),{castShadow:true}));
  const knee=new T.Group();knee.position.set(0,-L1,fr?0:.03);hip.add(knee);
  const lo=fr||plant?[[0,.02,0,.05*LW2,.055*LW2],[0,-L2*.55,0,.036*LW2,.038*LW2],[0,-L2*.9,.0,.034*LW2,.036*LW2],[0,-L2,.04,.055*LW2,.032*LW2]]
                     :[[0,.02,0,.05*LW2,.055*LW2],[0,-L2*.35,-.07,.042*LW2,.042*LW2],[0,-L2*.88,-.04,.032*LW2,.034*LW2],[0,-L2,.0,.052*LW2,.032*LW2]];
  knee.add(Object.assign(new T.Mesh(loft(lo,12,(t,u)=>legFur(t,.4+u*.6)),M),{castShadow:true}));
  legs.push({hip,knee,fr});}
 // cauda
 const tail=new T.Group();tail.scale.setScalar(BS);const tb=prof[prof.length-1];tail.position.set(0,tb[1]+.02,tb[0]);body.add(tail);const tsegs=[];let par=tail;
 const TP={bushy:[.05,.08,.1,.1,.085,.06,.025],fox:[.05,.09,.11,.12,.11,.08,.03],long:[.045,.04,.037,.034,.031,.028,.025,.022,.02],stub:[.06,.05,.02],thin:[.025,.02,.018,.015,.03,.01]}[s.tail]||[.05,.04,.02];
 {const n=TP.length,pts=[];for(let i=0;i<n;i++){const u=i/(n-1),curl=s.tail==='long'?Math.sin(u*Math.PI*.9)*.18:s.tail==='thin'?-u*.35:-.05*u;pts.push([0,curl,-u*(n*.1),TP[i],TP[i]]);}
  const tm=new T.Mesh(loft(pts,12,(top,u)=>{const c=(s.tail==='fox'&&u>.72)?cW:(s.tail==='bushy'&&u>.8?cB:(top>.6?cC.clone().lerp(cB,.5):cC));return [c.r,c.g,c.b];},3),M);tm.castShadow=true;const g=new T.Group();g.add(tm);tail.add(g);tsegs.push(g);}
 if(s.glow){const gl=new T.Sprite(new T.SpriteMaterial({map:E.GLOWTEX||null,color:s.glow,transparent:true,opacity:.45,blending:T.AdditiveBlending,depthWrite:false}));gl.scale.set(2.4,1.6,1);gl.position.y=.6;root.add(gl);}
 root.scale.setScalar(s.size);
 const P={root,quad:1,body,neck,head,legs,tsegs,kind};
 // V2.0: passos com fase de apoio, arco de suspensão e IK analítica de dois segmentos.
 // Yaw/escala do root são aplicados sem percorrer a árvore de meshes por criatura/frame.
 const gaitLegs=legs.map((l,i)=>Object.assign(l,{L1:LH*.5,L2:LH*.55,phaseOffset:(i===0||i===3)?0:.5,stance:false,anchor:null,previous:null,next:null,seeded:false}));
 const gaitWorld=v=>{const sc=root.scale.x||1,a=root.rotation.y,c=Math.cos(a),sn=Math.sin(a);return new T.Vector3(root.position.x+(v.x*c+v.z*sn)*sc,root.position.y+v.y*sc,root.position.z+(-v.x*sn+v.z*c)*sc);};
 const gaitLocal=v=>{const sc=root.scale.x||1,a=root.rotation.y,c=Math.cos(a),sn=Math.sin(a),dx=(v.x-root.position.x)/sc,dz=(v.z-root.position.z)/sc;return new T.Vector3(dx*c-dz*sn,(v.y-root.position.y)/sc,-dx*sn+dz*c);};
 function plantTarget(l,v){const local=gaitLocal(v);return new T.Vector3(local.x-l.hip.position.x,local.y-body.position.y-l.hip.position.y,local.z-l.hip.position.z);}
 function solveFoot(l,target){const L1=l.L1,L2=l.L2,dy=target.y,dz=target.z,d=Math.max(.05,Math.min(L1+L2-.012,Math.hypot(dy,dz))),cosK=Math.max(-1,Math.min(1,(d*d-L1*L1-L2*L2)/(2*L1*L2))),k=Math.acos(cosK),phi=Math.atan2(-dz,-dy),alpha=Math.atan2(L2*Math.sin(k),L1+L2*Math.cos(k));l.hip.rotation.x=phi-alpha;l.knee.rotation.x=k;}
 P.gaitInfo={feet:gaitLegs,solver:'two-link analytic',stance:.62};
 P._stepFeet=function(st,t,f,walk,isRun){const duty=.62,stride=LH*(isRun?2:1.45),rate=f/(Math.PI*2),ground=typeof P.groundAt==='function'?P.groundAt:null;
  gaitLegs.forEach(l=>{const phase=((t*rate+l.phaseOffset)%1+1)%1,inStance=walk&&phase<duty;
   if(!walk){l.stance=false;l.seeded=false;l.anchor=null;l.previous=null;l.next=null;l.hip.rotation.x=0;l.knee.rotation.x=0;return;}
   const base=gaitWorld(new T.Vector3(l.hip.position.x,.02,l.hip.position.z)),ahead=gaitWorld(new T.Vector3(l.hip.position.x,.02,l.hip.position.z+stride*.5));ahead.y=ground?ground(ahead.x,ahead.z):root.position.y;
   if(inStance){if(!l.stance||!l.seeded){l.anchor=ahead.clone();l.anchor.y=ground?ground(l.anchor.x,l.anchor.z):root.position.y;l.stance=true;l.seeded=true;}solveFoot(l,plantTarget(l,l.anchor));}
   else{if(l.stance){l.previous=l.anchor?l.anchor.clone():base.clone();l.stance=false;l.next=ahead.clone();}if(!l.previous)l.previous=base.clone();if(!l.next)l.next=ahead.clone();const u=Math.max(0,Math.min(1,(phase-duty)/(1-duty))),v=l.previous.clone().lerp(l.next,u);v.y=(ground?ground(v.x,v.z):root.position.y)+Math.sin(Math.PI*u)*Math.min(.22,LH*.28);solveFoot(l,plantTarget(l,v));}
  });
 };
 P.custom=function(st,t,p){p=p||0;const walk=st==='walk'||st==='run',run=st==='run'||!!P.run,gt=P.gait,stepSpan=LH*(run?2:1.45)*(root.scale.x||1),f=walk&&P.gaitSpeed>0?2*Math.PI*P.gaitSpeed/Math.max(.25,stepSpan):(run?13:8)*(s.body==='camelo'?.7:1)*(gt==='heavy'||gt==='waddle'?.8:gt==='zig'?1.2:1),tr=P.turn||0;
  body.position.y=LH+.035+(walk?Math.abs(Math.sin(t*f))*.025:Math.sin(t*2)*.006);body.rotation.z=walk?Math.sin(t*f)*.025:0;body.rotation.x=0;P._stepFeet(st,t,f,walk,run);
  neck.rotation.x=walk?(run?.14:.06):Math.sin(t*.7)*.04;head.rotation.y=walk?0:Math.sin(t*.45)*.22;head.rotation.x=0;
  // v9.8: corpo curva na direção da virada (pescoço/cabeça para dentro, cauda para fora, inclinação lateral)
  neck.rotation.y=tr*.55;head.rotation.y+=tr*.35;body.rotation.z+=-tr*.12;body.rotation.y=tr*.18;if(gt==='waddle'&&walk)body.rotation.z+=Math.sin(t*f*.5)*.07;if(gt==='float')body.position.y+=.25+Math.sin(t*2.2)*.12;if(run)body.rotation.x=-.05;
  tsegs.forEach((g,i)=>{g.rotation.y=Math.sin(t*(walk?8:3))*(walk?.35:.22)-tr*.45;g.rotation.x=(s.tail==='long'?.25:s.tail==='thin'?.6:-.35)+Math.sin(t*2)*.05;});
  if(st==='attack'){const k=Math.sin(Math.min(1,p)*Math.PI);body.rotation.x=k*.22;neck.rotation.x=k*.45;head.rotation.x=-k*.25;legs[0].hip.rotation.x=-k*.9;legs[1].hip.rotation.x=-k*.7;body.position.y+=k*.1;if(s.mane){head.rotation.x-=k*.35;body.rotation.y=Math.sin(t*36)*k*.08;}}
  if(st==='hit'){body.rotation.z=Math.sin(t*50)*.08;}
  if(st==='die'||st==='death'){const k=Math.min(1,p*1.6);body.rotation.z=k*1.45;body.position.y=LH+.035-k*(LH+.05);}};
  P.custom('idle',0,0);return P;};
 // Forma WYD do Invocador: tronco, braços e pernas humanoides com uma cabeça feral original.
 E.buildHumanoidBeast=function(kind){
  const wolf=kind==='lobo_forma',root=new T.Group(),body=new T.Group(),head=new T.Group();
  const fur=mat(wolf?0x596b7c:0x765137,{roughness:.82}),light=mat(wolf?0xc2d5df:0xc69b6c,{roughness:.9}),dark=mat(wolf?0x293442:0x3a2418),cloth=mat(wolf?0x254e63:0x49301f),gold=mat(0xc5a64b,{metalness:.55,roughness:.4}),eye=mat(wolf?0x72e8ff:0xffbe56,{emissive:wolf?0x2788a4:0xa84a12,emissiveIntensity:1.2});
  root.add(body);const sphere=(par,m,x,y,z,sx,sy,sz)=>{const q=new T.Mesh(new T.SphereGeometry(1,16,12),m);q.position.set(x,y,z);q.scale.set(sx,sy,sz);q.castShadow=true;q.receiveShadow=true;par.add(q);return q;};
  const rod=(par,m,x,y,z,len,r1,r2,rz=0)=>{const q=new T.Mesh(new T.CylinderGeometry(r2,r1,len,10),m);q.position.set(x,y,z);q.rotation.z=rz;q.castShadow=true;par.add(q);return q;};
  // peitoral, cintura, ombreiras e detalhes dourados dão a leitura de guerreiro erguido.
  sphere(body,cloth,0,1.26,0,.39,.51,.25);sphere(body,fur,0,1.43,.015,.37,.39,.26);sphere(body,dark,0,.91,-.015,.3,.22,.22);
  sphere(body,gold,0,1.02,.2,.33,.055,.045);sphere(body,gold,0,1.78,0,.42,.12,.28);
  for(const side of [-1,1]){sphere(body,fur,side*.43,1.67,0,.19,.17,.19);}
  head.position.set(0,1.88,.02);body.add(head);sphere(head,fur,0,.02,.015,wolf?.235:.28,wolf?.245:.265,wolf?.23:.25);sphere(head,light,0,-.09,.11,wolf?.14:.18,wolf?.12:.14,wolf?.17:.14);
  // focinho alongado e orelhas pontudas no lobo; focinho curto e orelhas redondas no urso.
  sphere(head,wolf?light:fur,0,-.035,wolf?.245:.205,wolf?.12:.15,wolf?.095:.105,wolf?.205:.15);sphere(head,dark,0,-.015,wolf?.4:.32,.075,.055,.065);
  for(const side of [-1,1]){if(wolf){const e=new T.Mesh(new T.ConeGeometry(.105,.32,6),fur);e.position.set(side*.17,.28,-.01);e.rotation.z=-side*.18;e.castShadow=true;head.add(e);}else{sphere(head,dark,side*.2,.22,0,.11,.12,.1);sphere(head,light,side*.2,.23,.055,.06,.065,.035);}
   sphere(head,eye,side*.115,.07,.195,.038,.032,.025);sphere(head,dark,side*.115,.07,.215,.014,.023,.012);
  }
  const arms=[];for(const side of [-1,1]){const a=new T.Group();a.position.set(side*.48,1.57,0);body.add(a);rod(a,cloth,side*.02,-.2,0,.44,.12,.095,side*.04);rod(a,fur,side*.035,-.51,.02,.24,.08,.06);sphere(a,light,side*.04,-.66,.09,.1,.11,.12);arms.push(a);}
  const legs=[];for(const side of [-1,1]){const l=new T.Group();l.position.set(side*.17,.9,0);body.add(l);rod(l,cloth,0,-.22,0,.43,.15,.11);rod(l,fur,0,-.62,.02,.44,.095,.075);sphere(l,dark,0,-.85,.12,.16,.085,.25);legs.push(l);}
  const glow=new T.Sprite(new T.SpriteMaterial({map:E.GLOWTEX||null,color:wolf?0x76e6ff:0xffbd71,transparent:true,opacity:.18,blending:T.AdditiveBlending,depthWrite:false}));glow.scale.set(1.5,2.2,1);glow.position.set(0,1.15,-.12);root.add(glow);
  const P={root,body,head,arms,legs,humanoidForm:1};P.custom=function(st,t,p){const walking=st==='walk'||st==='run',amp=walking?(st==='run'?.48:.3):0,f=st==='run'?12:8;legs.forEach((l,i)=>l.rotation.x=walking?Math.sin(t*f+i*Math.PI)*amp:0);arms.forEach((a,i)=>a.rotation.x=walking?-Math.sin(t*f+i*Math.PI)*amp*.7:Math.sin(t*1.4+i)*.025);body.position.y=walking?Math.abs(Math.sin(t*f))*.035:Math.sin(t*1.7)*.012;body.rotation.z=walking?Math.sin(t*f)*.018:0;head.rotation.y=Math.sin(t*.7)*.07;if(st==='attack'||st==='cast'){const k=Math.sin(Math.min(1,p||0)*Math.PI);arms[1].rotation.x=-.9*k;body.rotation.x=-.08*k;}if(st==='die'||st==='death'){const k=Math.min(1,(p||0)*1.5);body.rotation.z=k*1.4;body.position.y=-k*.8;}};P.custom('idle',0,0);return P;
 };
// ===== Criaturas do Deserto de Âmbar (v9.8a) =====
function orbMesh(parent,r,material,x,y,z,sx=1,sy=1,sz=1){const m=new T.Mesh(new T.SphereGeometry(r,12,9),material);m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.castShadow=true;parent.add(m);return m;}
function rodMesh(parent,r1,r2,len,material,x,y,z,rotX=0,rotZ=0){const m=new T.Mesh(new T.CylinderGeometry(r1,r2,len,8),material);m.position.set(x,y,z);m.rotation.set(rotX,0,rotZ);m.castShadow=true;parent.add(m);return m;}
E.buildScorpion=function(){const root=new T.Group(),body=new T.Group();root.add(body);const shell=mat(0xb5792f,{roughness:.36,metalness:.28}),edge=mat(0xe1b85e,{roughness:.34,metalness:.34}),dark=mat(0x49301b,{roughness:.5,metalness:.12}),under=mat(0x5b3925,{roughness:.75}),eyeM=new T.MeshStandardMaterial({color:0xff573a,emissive:0xb51f12,emissiveIntensity:1.7,roughness:.18});
 orbMesh(body,.62,shell,0,.46,-.08,1,.34,1.35);orbMesh(body,.42,under,0,.28,.13,1,.38,1.55);
 // placas sobrepostas dão leitura de carapaça sem deixar a barriga exposta
 const plates=[];for(let i=0;i<4;i++){const z=.64-i*.38,p=orbMesh(body,.39,i%2?edge:shell,0,.72,z,.92,.22,.66);p.rotation.x=-.1;plates.push(p);const seam=orbMesh(body,.18,dark,0,.75,z-.2,.92,.13,.12);}
 const head=new T.Group();head.position.set(0,.58,.82);body.add(head);orbMesh(head,.27,shell,0,0,.08,1.25,.72,.8);for(const s of [-1,1]){orbMesh(head,.055,eyeM,s*.18,.1,.28,1,.8,.7);const fang=new T.Mesh(new T.ConeGeometry(.055,.22,6),edge);fang.position.set(s*.11,-.17,.34);fang.rotation.x=Math.PI;head.add(fang);}
 const legs=[];for(const side of [-1,1])for(let i=0;i<4;i++){const z=.38-i*.35,hip=new T.Group();hip.position.set(side*.38,.42,z);body.add(hip);rodMesh(hip,.075,.06,.36,shell,side*.19,-.08,.02,0,side*.62);orbMesh(hip,.075,edge,side*.34,-.15,.02,.9,.8,.9);rodMesh(hip,.055,.035,.42,dark,side*.45,-.35,.09,0,-side*.66);orbMesh(hip,.05,edge,side*.56,-.55,.2,1,.7,1.4);legs.push({hip,side,i});}
 const claws=[];for(const side of [-1,1]){const arm=new T.Group();arm.position.set(side*.42,.53,.68);body.add(arm);rodMesh(arm,.11,.08,.42,shell,side*.2,.02,.16,.4,side*.48);const pinc=new T.Group();pinc.position.set(side*.34,.03,.38);arm.add(pinc);orbMesh(pinc,.19,edge,0,0,.03,1.1,.75,1.3);for(const s of [-1,1]){const tip=new T.Mesh(new T.ConeGeometry(.085,.3,6),dark);tip.position.set(s*.1,-.06,.23);tip.rotation.x=Math.PI/2;tip.rotation.z=s*.3;pinc.add(tip);}claws.push({arm,pinc,side});}
 const tail=new T.Group();tail.position.set(0,.63,-.66);body.add(tail);const tailSeg=[];for(let i=0;i<6;i++){const seg=orbMesh(tail,.18-i*.012,i%2?edge:shell,0,.1+i*.13,-i*.18,.85,.82,1.12);tailSeg.push(seg);}const sting=new T.Mesh(new T.ConeGeometry(.16,.46,7),dark);sting.position.set(0,.91,-.96);sting.rotation.x=-.48;tail.add(sting);const glint=orbMesh(sting,.035,eyeM,0,.12,.04,.8,.8,.8);
 const P={root,body,head,legs,claws,tail,tailSeg,sting,plates,t0:Math.random()*9};P.custom=function(st,t,p){const walk=st==='walk'||st==='run',run=st==='run',amp=walk?(run?.58:.38):0;legs.forEach(l=>{const ph=t*9+l.i*Math.PI*.7+(l.side<0?Math.PI:0);l.hip.rotation.x=Math.sin(ph)*amp;l.hip.rotation.y=l.side*(.15+Math.cos(ph)*amp*.45);});claws.forEach(c=>{c.arm.rotation.y=c.side*(.1+Math.sin(t*2+c.side)*.08);c.pinc.rotation.x=Math.sin(t*3+c.side)*.08;});tail.rotation.x=-.18+Math.sin(t*2.2)*.12;tail.rotation.z=Math.sin(t*1.7)*.07;tailSeg.forEach((q,i)=>{q.position.x=Math.sin(t*3-i*.55)*(.018+i*.008);q.position.y=.1+i*.13+Math.sin(t*2.4-i*.4)*.018;});sting.rotation.x=-.48+Math.sin(t*2.4)*.08;if(st==='attack'){const k=Math.sin(Math.min(1,p)*Math.PI);tail.rotation.x=-.48-k*1.05;tail.rotation.z=Math.sin(t*45)*k*.12;sting.rotation.x=-.72-k*.4;claws.forEach(c=>c.pinc.rotation.x=-k*.45);}if(st==='hit')body.rotation.z=Math.sin(t*48)*.04;else body.rotation.z=walk?Math.sin(t*9)*.025:0;if(st==='die'||st==='death'){body.rotation.z=Math.min(1,p*1.7)*1.3;body.position.y=.45-Math.min(1,p*1.7)*.4;}else body.position.y=.0;};P.custom('idle',0,0);return P;};
E.buildRingHerald=function(){const root=new T.Group(),body=new T.Group();root.add(body);const skin=mat(0x372a3f,{roughness:.68}),cloth=mat(0x241729,{roughness:.8}),bone=mat(0xd7c4a0,{roughness:.65}),gold=mat(0x9b7b3c,{roughness:.3,metalness:.65}),eye=new T.MeshStandardMaterial({color:0xe9b84d,emissive:0xff6a22,emissiveIntensity:1.7,roughness:.2});
 orbMesh(body,.28,skin,0,1.05,0,.65,1.55,.62);orbMesh(body,.2,skin,0,1.57,.06,.95,1.05,.82);orbMesh(body,.22,cloth,0,.66,-.02,.85,1.5,.65);orbMesh(body,.09,bone,0,1.6,.22,1,.85,.6);for(const s of [-1,1]){orbMesh(body,.035,eye,s*.09,1.61,.29,1,.8,.5);rodMesh(body,.055,.018,.27,bone,s*.08,1.87,.02,-.25,s*.4);}
 const wingGeo=()=>{const sh=new T.Shape();sh.moveTo(0,0);sh.lineTo(.78,.38);sh.lineTo(.55,-.08);sh.lineTo(.92,-.62);sh.lineTo(.18,-.42);sh.lineTo(0,-.7);sh.closePath();return new T.ShapeGeometry(sh);};const wings=[];for(const s of [-1,1]){const w=new T.Group();w.position.set(s*.17,1.22,-.08);body.add(w);const m=new T.Mesh(wingGeo(),new T.MeshStandardMaterial({color:0x522943,side:T.DoubleSide,roughness:.9,transparent:true,opacity:.88,emissive:0x1d0d19,emissiveIntensity:.3}));m.scale.x=s;m.castShadow=true;w.add(m);const rib=rodMesh(w,.018,.012,.66,bone,s*.42,0,-.01,Math.PI/2,s*.2);wings.push({w,s});}
 const relic=new T.Group();relic.position.set(.52,1.28,.38);body.add(relic);const ring=new T.Mesh(new T.TorusGeometry(.39,.055,10,32),gold);relic.add(ring);const inner=new T.Mesh(new T.TorusGeometry(.3,.025,8,28),bone);relic.add(inner);for(let i=0;i<10;i++){const a=i/10*Math.PI*2,spike=new T.Mesh(new T.ConeGeometry(.07,.25,5),i%2?bone:gold);spike.position.set(Math.cos(a)*.42,Math.sin(a)*.42,0);spike.rotation.z=a-Math.PI/2;relic.add(spike);}orbMesh(relic,.19,skin,0,0,.035,1,.95,.6);for(const s of [-1,1])orbMesh(relic,.027,eye,s*.07,.035,.14,1,.8,.5);const jaw=new T.Mesh(new T.ConeGeometry(.08,.13,6),bone);jaw.position.set(0,-.14,.13);jaw.rotation.x=Math.PI;relic.add(jaw);
 const P={root,body,wings,relic,t0:Math.random()*8};P.custom=function(st,t,p){body.position.y=.08+Math.sin(t*2.4+P.t0)*.08;body.rotation.z=Math.sin(t*1.4+P.t0)*.035;wings.forEach(({w,s})=>{w.rotation.z=s*(.42+Math.sin(t*4.8+P.t0)*.22);});relic.rotation.z=t*1.4;relic.rotation.y=Math.sin(t*1.8)*.15;if(st==='attack'){const k=Math.sin(Math.min(1,p)*Math.PI);body.rotation.x=-k*.5;relic.rotation.z=t*7;}if(st==='hit')body.rotation.x=Math.sin(t*44)*.08;if(st==='die'||st==='death')body.rotation.z=Math.min(1,p*1.5)*1.1;};P.custom('idle',0,0);return P;};
const DESERT_MONSTERS=E.MONSTERS;
DESERT_MONSTERS.escorpiao={n:'Escorpião de Âmbar',lv:52,hp:3300,dmg:78,spd:3.35,xp:2200,ouro:[650,1400],r:1.25,alc:2.1,cdA:1.8,h:2.5,el:1,esc:1.1,build:()=>E.buildScorpion()};
DESERT_MONSTERS.leao_draco={n:'Leão do Draco',lv:68,hp:6200,dmg:116,spd:3.9,xp:4700,ouro:[1300,2600],r:1.35,alc:2.3,cdA:1.6,h:2.8,chefe:1,esc:1.2,build:()=>E.buildQuad('leao_draco')};
DESERT_MONSTERS.arauto_anel={n:'Arauto do Anel',lv:88,hp:16500,dmg:184,spd:3.1,xp:12500,ouro:[3800,7200],r:1.5,alc:11,cdA:2.1,h:3.1,chefe:1,esc:1.15,ranged:1,build:()=>E.buildRingHerald()};
// pets e invocações usam as feras novas
const QK={lobo:'lobo',raposa:'raposa',pantera:'pantera',panda:'panda',espirito:'espirito',sombrio:'sombrio',lobo_sombrio:'sombrio',urso:'urso',urso_runico:'urso',lobo_infernal:'sombrio',pantera_espectral:'pantera'};
const oldB=E.buildBeast,oldA=E.animBeast;E.QKIND=k=>QK[k];
E.buildBeast=function(kind,col){if(QK[kind])return E.buildQuad(QK[kind]);return oldB(kind,col);};
E.animBeast=function(P,st,t,p){if(P&&P.custom){P.custom(st,t,p);return;}return oldA(P,st,t,p);};
// ===== serpentes (Ninho de Serpentes do Domador) =====
E.buildSnake=function(kind){const pal={naja:[0x2a3a1a,0xd8c06a,0x0a0a0a],vibora:[0x5a6a2a,0x2a3010,0xc8b060],jiboia:[0x6a5030,0x3a2a14,0xc8a878]}[kind]||[0x2a3a1a,0xd8c06a,0x0a0a0a];
 const root=new T.Group(),segs=[];const mA=mat(pal[0],{roughness:.35,metalness:.15}),mB=mat(pal[1],{roughness:.4}),mBelly=mat(pal[2]==0x0a0a0a?0xe8d8a8:pal[2]);
 const n=16;for(let i=0;i<n;i++){const r=(kind==='jiboia'?.13:.09)*(1-i/n*.75);const g=new T.Mesh(new T.SphereGeometry(r,10,8),i%3===1?mB:mA);g.scale.set(1,.85,1.4);g.castShadow=true;root.add(g);segs.push(g);}
 const head=new T.Group();root.add(head);const hm=new T.Mesh(new T.SphereGeometry(kind==='jiboia'?.15:.12,12,8),mA);hm.scale.set(kind==='vibora'?1.25:1,.7,1.5);head.add(hm);
 if(kind==='naja'){const hood=new T.Mesh(new T.SphereGeometry(.22,14,8,0,Math.PI*2,0,Math.PI/2),mB);hood.scale.set(1.3,.25,1);hood.rotation.x=-Math.PI/2;hood.position.set(0,0,-.12);head.add(hood);}
 const eM=new T.MeshStandardMaterial({color:0xffd02a,emissive:0xff9a00,emissiveIntensity:1});for(const sd of [-1,1]){const e=new T.Mesh(new T.SphereGeometry(.025,6,4),eM);e.position.set(sd*.07,.04,.08);head.add(e);const f=new T.Mesh(new T.ConeGeometry(.012,.07,4),mat(0xffffff));f.position.set(sd*.035,-.05,.15);f.rotation.x=Math.PI;head.add(f);}
 const tongue=new T.Mesh(new T.BoxGeometry(.015,.005,.16),mat(0xd02a3a));tongue.position.set(0,-.02,.24);head.add(tongue);
 const P={root,segs,head,tongue,t0:Math.random()*10};
 P.update=function(t,dir){const tt=t+P.t0;for(let i=0;i<n;i++){const u=i*.13;segs[i].position.set(Math.sin(tt*5-u*4)*.18*(1-i/n*.3),.08,-u);}const rise=Math.max(0,Math.sin(tt*1.3))*.35;head.position.set(Math.sin(tt*5)*.18,.12+rise,.16);head.rotation.x=-rise*.8;tongue.scale.z=Math.sin(tt*14)>.3?1:.1;};
 return P;};
})();
