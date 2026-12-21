/* 21/12/2026 · AMBIENTE: sombras de nuvens no chão e anéis de água ao nadar.
   Nuvens: entram no próprio material do chão, das estradas, da grama e das árvores (não é placa por cima),
   então só o que está embaixo da nuvem escurece e o resto continua no sol. Herói e monstros não escurecem.
   Anéis: desenhados por cima da superfície (sem teste de profundidade), crescem e somem. */
(()=>{const E=window.E;if(!E)return;
const U={value:new THREE.Vector4(0,0,0,0)},NU=E.NUVEM={U,ox:0,oz:0,ult:0};
const VS='varying vec3 vNuvW;\n',FS=`uniform vec4 uNuv;varying vec3 vNuvW;
float nuvH(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float nuvN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(nuvH(i),nuvH(i+vec2(1,0)),f.x),mix(nuvH(i+vec2(0,1)),nuvH(i+vec2(1,1)),f.x),f.y);}
float nuvem(vec2 w){vec2 p=(w+uNuv.yz)/34.;float n=nuvN(p)*.55+nuvN(p*2.03+7.1)*.3+nuvN(p*4.1+3.3)*.15;return smoothstep(.44-.16*uNuv.w,.58-.12*uNuv.w,n);}
`;
NU.aplica=sc=>{let n=0;sc.traverse(o=>{if(!o.isMesh&&!o.isInstancedMesh)return;const ms=Array.isArray(o.material)?o.material:[o.material];for(const m of ms){if(!m||m.userData.nuv||!(m.isMeshLambertMaterial||m.isMeshStandardMaterial||m.isMeshPhongMaterial||m.isMeshToonMaterial))continue;
 if(o.userData&&(o.userData.heroi||o.userData.mob))continue;m.userData.nuv=1;n++;const prev=m.onBeforeCompile,pk=m.customProgramCacheKey;
 m.onBeforeCompile=function(sh,r){if(prev)prev.call(this,sh,r);sh.uniforms.uNuv=U;
  sh.vertexShader=VS+sh.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n#ifdef USE_INSTANCING\n vNuvW=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;\n#else\n vNuvW=(modelMatrix*vec4(transformed,1.)).xyz;\n#endif');
  sh.fragmentShader=FS+sh.fragmentShader.replace('#include <fog_fragment>','gl_FragColor.rgb*=1.-uNuv.x*nuvem(vNuvW.xz);\n#include <fog_fragment>');};
 m.customProgramCacheKey=function(){return (pk?pk.call(this):'')+'|nuvem-v1';};m.needsUpdate=true;}});return n;};
/* luz: 0 a 1 (dia); vento ~1,8 m/s */
NU.tick=(luz,dentro)=>{const ag=performance.now()/1000,dt=NU.ult?Math.min(.1,ag-NU.ult):0;NU.ult=ag;NU.ox+=dt*1.8;NU.oz+=dt*.8;
 const ch=E.WATERNET?E.WATERNET.rain||0:0;U.value.w=ch;const alvo=dentro?0:(.46+.18*ch)*Math.max(0,Math.min(1,(luz-.3)/.4));try{NU.chuva(dt,ch,dentro);}catch(e){}try{NU.respingos();}catch(e){}try{NU.pegadas(dt,dentro);}catch(e){}U.value.x+=(alvo-U.value.x)*Math.min(1,dt*1.5);U.value.y=NU.ox;U.value.z=NU.oz;try{NU.folhas(dt,luz,dentro);}catch(e){}try{NU.vagalumes(dt,luz,dentro);}catch(e){}};

/* folhas ao vento (21/12): ~16 folhas em volta do herói, caem girando e o vento leva; recicladas quando saem de perto */
const FO=[];let foTex=null;const COR=[[0xb5e25a,0xe8f07a,0x8fd44e],[0xc2ea62,0xf2e67a,0x9ad857],[0xd9902e,0xc4572a,0xe8b23c],[0xe6eef2,0xcfdde6,0xf4f8fa]];
const folhaTex=()=>{const c=document.createElement('canvas');c.width=c.height=32;const g=c.getContext('2d');g.fillStyle='#fff';g.beginPath();g.moveTo(16,2);g.quadraticCurveTo(30,14,16,30);g.quadraticCurveTo(2,14,16,2);g.fill();g.strokeStyle='rgba(0,0,0,.25)';g.lineWidth=1.5;g.beginPath();g.moveTo(16,4);g.lineTo(16,28);g.stroke();return new THREE.CanvasTexture(c);};
NU.folhas=(dt,luz,dentro)=>{const G=E.ONLINE_GAME;if(!G||!G.scene||!G.S)return;const S=G.S,sc=G.scene;
 if(!foTex){foTex=folhaTex();const est=(E.TEMPO&&E.TEMPO.estacao)|0;for(let i=0;i<22;i++){const c=COR[Math.min(3,Math.max(0,est))][i%3];const m=new THREE.MeshBasicMaterial({map:foTex,color:c,transparent:true,side:THREE.DoubleSide,depthWrite:false,alphaTest:.3});const me=new THREE.Mesh(new THREE.PlaneGeometry(.46,.46),m);me.frustumCulled=false;me.renderOrder=6;sc.add(me);FO.push({me,v:0,base:new THREE.Color(c)});}}
 const vis=!dentro&&!(S.flight&&S.flight.active&&S.flight.y>14)&&!(E.clima&&E.clima.precip==='snow');
 const esc=.18+.82*Math.max(0,Math.min(1,luz));for(const f of FO){const me=f.me;me.visible=vis;if(!vis)continue;me.material.color.copy(f.base).multiplyScalar(esc);const dx=me.position.x-S.pos.x,dz=me.position.z-S.pos.z,ch=(E.Hw?E.Hw(me.position.x,me.position.z):0)||0;
  if(!f.v||dx*dx+dz*dz>196||me.position.y<ch-.05){const a=Math.random()*6.28,r=3+Math.random()*10;me.position.set(S.pos.x+Math.cos(a)*r-6,(E.Hw?E.Hw(S.pos.x,S.pos.z):S.pos.y)+2.5+Math.random()*4.5,S.pos.z+Math.sin(a)*r-2.5);f.v=1;f.f=Math.random()*6.28;f.q=.6+Math.random()*.8;f.cai=.35+Math.random()*.35;continue;}
  f.f+=dt*f.q*3;me.position.x+=dt*(1.6+Math.sin(f.f*.7)*.8);me.position.z+=dt*(.7+Math.cos(f.f*.5)*.5);me.position.y-=dt*f.cai*(1+.6*Math.sin(f.f));
  if(me.position.y<ch+.04){me.position.y=ch+.04;f.cai=0;f.chao=(f.chao||0)+dt;if(f.chao>2.5){f.v=0;f.chao=0;}}
  me.rotation.set(f.f*1.3,f.f*.9,f.f*.6);}};

/* vagalumes (21/12): à noite, ~20 pontinhos verde-amarelos perto do chão, vagando e piscando */
const VG=[];let vgTex=null;
NU.vagalumes=(dt,luz,dentro)=>{const G=E.ONLINE_GAME;if(!G||!G.scene||!G.S)return;const S=G.S;const k=dentro?0:Math.max(0,Math.min(1,(.42-luz)/.25));
 if(!VG.length&&k<=0)return;
 if(!vgTex){const c=document.createElement('canvas');c.width=c.height=32;const g=c.getContext('2d'),r=g.createRadialGradient(16,16,0,16,16,16);r.addColorStop(0,'rgba(255,255,220,1)');r.addColorStop(.25,'rgba(220,255,120,.8)');r.addColorStop(1,'rgba(160,255,60,0)');g.fillStyle=r;g.fillRect(0,0,32,32);vgTex=new THREE.CanvasTexture(c);
  for(let i=0;i<20;i++){const m=new THREE.SpriteMaterial({map:vgTex,color:0xd8ff7a,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,fog:false,opacity:0});const sp=new THREE.Sprite(m);sp.scale.set(.42,.42,1);sp.renderOrder=7;G.scene.add(sp);VG.push({sp,v:0});}}
 for(const f of VG){const sp=f.sp;sp.visible=k>0;if(!sp.visible)continue;const dx=sp.position.x-S.pos.x,dz=sp.position.z-S.pos.z;
  if(!f.v||dx*dx+dz*dz>256){const a=Math.random()*6.28,r=2+Math.random()*12,x=S.pos.x+Math.cos(a)*r,z=S.pos.z+Math.sin(a)*r;f.h=.4+Math.random()*1.6;sp.position.set(x,((E.Hw?E.Hw(x,z):0)||0)+f.h,z);f.v=1;f.f=Math.random()*20;f.p=1.2+Math.random()*2;f.dx=(Math.random()-.5)*.6;f.dz=(Math.random()-.5)*.6;}
  f.f+=dt;f.dx+=(Math.random()-.5)*dt*.8;f.dz+=(Math.random()-.5)*dt*.8;f.dx=Math.max(-.6,Math.min(.6,f.dx));f.dz=Math.max(-.6,Math.min(.6,f.dz));
  sp.position.x+=f.dx*dt;sp.position.z+=f.dz*dt;sp.position.y=((E.Hw?E.Hw(sp.position.x,sp.position.z):0)||0)+f.h+Math.sin(f.f*1.3)*.25;
  const pis=Math.pow(Math.max(0,Math.sin(f.f*f.p)),3);sp.material.opacity=k*(.15+.85*pis);}};


const RP=[];let rpGeo=null;
function respingo(x,y,z,sc){if(!rpGeo)rpGeo=new THREE.RingGeometry(.7,1,20);let a=RP.find(q=>!q.vivo);if(!a){if(RP.length>=30)return;const m=new THREE.MeshBasicMaterial({color:0xeef6ff,transparent:true,opacity:0,depthWrite:false,fog:false});a={me:new THREE.Mesh(rpGeo,m)};a.me.rotation.x=-Math.PI/2;a.me.renderOrder=9;RP.push(a);}
 if(a.me.parent!==sc)sc.add(a.me);a.vivo=1;a.t0=performance.now();a.me.position.set(x,y,z);a.me.visible=true;}
NU.respingos=()=>{const ag=performance.now();for(const a of RP){if(!a.vivo)continue;const u=(ag-a.t0)/420;if(u>=1){a.vivo=0;a.me.visible=false;continue;}const s=.12+u*.42;a.me.scale.set(s,s,s);a.me.material.opacity=.85*(1-u);}};

/* neve (21/12): flocos redondos e macios, caem devagar balançando; só onde o clima diz neve */
let NV=null;
NU.neve=(dt,on)=>{const G=E.ONLINE_GAME;if(!G||!G.scene||!G.S)return;if(!NV){if(!on)return;const N=650,g=new THREE.BufferGeometry(),p=new Float32Array(N*3),f=new Float32Array(N);for(let i=0;i<N;i++){p[i*3]=(Math.random()-.5)*40;p[i*3+1]=Math.random()*16;p[i*3+2]=(Math.random()-.5)*40;f[i]=Math.random()*6.28;}g.setAttribute('position',new THREE.BufferAttribute(p,3));
  const c=document.createElement('canvas');c.width=c.height=32;const x=c.getContext('2d'),r=x.createRadialGradient(16,16,0,16,16,15);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.45,'rgba(255,255,255,.8)');r.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=r;x.fillRect(0,0,32,32);
  NV=new THREE.Points(g,new THREE.PointsMaterial({size:.34,map:new THREE.CanvasTexture(c),transparent:true,depthWrite:false,opacity:0,fog:false}));NV.userData.f=f;NV.frustumCulled=false;NV.renderOrder=8;G.scene.add(NV);}
 const m=NV.material;m.opacity+=((on?.95:0)-m.opacity)*Math.min(1,dt*1.5);NV.visible=m.opacity>.01;if(!NV.visible)return;const S=G.S;NV.position.set(S.pos.x,S.groundY||0,S.pos.z);const a=NV.geometry.attributes.position.array,f=NV.userData.f;
 for(let i=0,j=0;i<a.length;i+=3,j++){f[j]+=dt*1.7;a[i+1]-=dt*(1.3+.5*Math.sin(j));a[i]+=dt*(.5+Math.sin(f[j])*.7);a[i+2]+=Math.cos(f[j]*.8)*dt*.4;if(a[i+1]<0){a[i+1]=14+Math.random()*3;a[i]=(Math.random()-.5)*40;a[i+2]=(Math.random()-.5)*40;}}NV.geometry.attributes.position.needsUpdate=true;};

/* pegadas na neve (21/12): marcas azuladas alternando pé esquerdo/direito, somem em 9 s */
const PG=[];NU.pgN=()=>PG.filter(q=>q.vivo).map(q=>q.me.position.x.toFixed(1)+','+q.me.position.y.toFixed(1)+','+q.me.position.z.toFixed(1)).slice(0,3).join(' ')+' n'+PG.filter(q=>q.vivo).length;let pgTex=null,pgUlt=null,pgLado=1;
NU.pegadas=(dt,dentro)=>{const G=E.ONLINE_GAME;if(!G||!G.S||!G.scene)return;const S=G.S,ag=performance.now();
 for(const q of PG){if(!q.vivo)continue;const u=(ag-q.t0)/9000;if(u>=1){q.vivo=0;q.me.visible=false;}else q.me.material.opacity=.8*(1-u*u);}
 const fr=E.clima?E.clima.freeze||0:0,voa=S.flight&&S.flight.active;if(dentro||voa||S.swim||fr<.3){pgUlt=null;return;}
 const p=S.pos;if(!pgUlt){pgUlt={x:p.x,z:p.z};return;}const dx=p.x-pgUlt.x,dz=p.z-pgUlt.z,d=Math.hypot(dx,dz);if(d>4){pgUlt={x:p.x,z:p.z};return;}if(d<.55)return;
 pgUlt={x:p.x,z:p.z};{const ER=E.EDITOR&&E.EDITOR.road;if(ER&&ER.size&&ER.has(Math.round(p.x/4)+','+Math.round(p.z/4)))return;}pgLado=-pgLado;const an=Math.atan2(dx,dz),ox=Math.cos(an)*.16*pgLado,oz=-Math.sin(an)*.16*pgLado;
 if(!pgTex){const c=document.createElement('canvas');c.width=32;c.height=64;const x=c.getContext('2d');x.filter='blur(3px)';x.fillStyle='#fff';x.beginPath();x.ellipse(16,22,8,15,0,0,6.3);x.fill();x.beginPath();x.ellipse(16,50,6,8,0,0,6.3);x.fill();pgTex=new THREE.CanvasTexture(c);}
 let q=PG.find(o=>!o.vivo);if(!q){if(PG.length>=40)q=PG.reduce((a,b)=>a.t0<b.t0?a:b);else{const m=new THREE.MeshBasicMaterial({map:pgTex,color:0x34496e,transparent:true,depthWrite:false,opacity:0,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4});q={me:new THREE.Mesh(new THREE.PlaneGeometry(.4,.68),m)};q.me.renderOrder=7;PG.push(q);}}
 if(q.me.parent!==G.scene)G.scene.add(q.me);const y=(S.groundY||0)+.07;q.me.position.set(p.x+ox,y,p.z+oz);q.me.rotation.set(-Math.PI/2,0,an+Math.PI,'YXZ');q.me.rotation.set(-Math.PI/2,0,0);q.me.rotateZ(an+Math.PI);q.vivo=1;q.t0=ag;q.me.visible=true;};
/* chuva mais visível (21/12): riscos grossos (pontos com textura de risco), luz e céu acinzentados */
let CV=null,solL=null,hemL=null;const cinza=new THREE.Color(0x76818c);const BR=new THREE.Color(0xe8eeff);
NU.chuva=(dt,ch,dentro)=>{const G=E.ONLINE_GAME;if(!G||!G.scene||!G.S)return;const S=G.S,sc=G.scene;
 if(!solL){sc.traverse(o=>{if(o.isDirectionalLight&&!solL)solL=o;if(o.isHemisphereLight&&!hemL)hemL=o;});}
 const neve=!!(E.clima&&E.clima.precip==='snow');try{NU.neve(dt,neve&&!dentro);}catch(e){}const k=dentro?0:ch*(neve?.45:1);
 /* raios (21/12): na chuva forte, de 7 a 18 s, um clarão duplo que ilumina tudo por ~0,3 s; trovão depois */
 if(k>.6&&!neve){NU.rT=(NU.rT==null?4:NU.rT)-dt;if(NU.rT<=0){NU.rT=7+Math.random()*11;NU.r0=performance.now();NU.trov=.6+Math.random()*1.4;}}
 let fl=0;if(NU.r0){const u=(performance.now()-NU.r0)/1000;fl=u<.08?1:u<.14?.15:u<.24?.8:u<.5?.8*(1-(u-.24)/.26):0;if(NU.trov&&u>NU.trov){NU.trov=0;try{E.sfx&&E.sfx('raio',{pitch:.4});}catch(e){}}if(u>3)NU.r0=0;}
 if(k>.01){if(solL)solL.intensity*=1-.5*k;if(hemL)hemL.intensity*=1-.22*k;if(sc.background&&sc.background.isColor){sc.background.lerp(cinza,.55*k);if(sc.fog)sc.fog.color.copy(sc.background);}if(fl>0){if(hemL)hemL.intensity+=1.6*fl;if(solL)solL.intensity+=.9*fl;if(sc.background&&sc.background.isColor)sc.background.lerp(BR,.5*fl);}}
 if(!CV){if(k<=.01||neve)return;const N=700,g=new THREE.BufferGeometry(),p=new Float32Array(N*3);for(let i=0;i<N;i++){p[i*3]=(Math.random()-.5)*44;p[i*3+1]=Math.random()*20;p[i*3+2]=(Math.random()-.5)*44;}g.setAttribute('position',new THREE.BufferAttribute(p,3));
  const c=document.createElement('canvas');c.width=16;c.height=64;const x=c.getContext('2d'),gr=x.createLinearGradient(0,0,0,64);gr.addColorStop(0,'rgba(255,255,255,0)');gr.addColorStop(.7,'rgba(235,244,255,.95)');gr.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=gr;x.fillRect(6,0,4,64);
  const m=new THREE.PointsMaterial({size:.9,map:new THREE.CanvasTexture(c),transparent:true,depthWrite:false,opacity:0,color:0xdde9f5,fog:false});CV=new THREE.Points(g,m);CV.frustumCulled=false;CV.renderOrder=8;sc.add(CV);}
 CV.visible=k>.01&&!neve;if(!CV.visible)return;/* respingos no chão (21/12): ~12 por segundo em volta do herói */NU.rpT=(NU.rpT||0)-dt*12*k;while(NU.rpT<0){NU.rpT+=1;const an=Math.random()*6.28,r=1+Math.random()*9,x=S.pos.x+Math.cos(an)*r,z=S.pos.z+Math.sin(an)*r;respingo(x,(S.groundY||0)+.05,z,sc);}CV.material.opacity=.75*k;const gy=S.groundY||0;CV.position.set(S.pos.x,gy,S.pos.z);const a=CV.geometry.attributes.position.array;
 for(let i=0;i<a.length;i+=3){a[i+1]-=dt*18;a[i]+=dt*1.2;if(a[i+1]<0){a[i+1]=16+Math.random()*4;a[i]=(Math.random()-.5)*44;a[i+2]=(Math.random()-.5)*44;}}CV.geometry.attributes.position.needsUpdate=true;};
/* anéis de água */
const AN=[];let geo=null,tAn=0;
E.ONDAS=(x,y,z,dt,sc)=>{tAn-=dt;if(tAn>0)return;tAn=.42;if(!geo)geo=new THREE.RingGeometry(.72,1,48);
 let a=AN.find(q=>!q.vivo);if(!a){if(AN.length>=8)return;const m=new THREE.MeshBasicMaterial({color:0xeaf6ff,transparent:true,opacity:0,depthTest:false,depthWrite:false,fog:false});a={me:new THREE.Mesh(geo,m)};a.me.rotation.x=-Math.PI/2;a.me.renderOrder=12;a.me.frustumCulled=false;AN.push(a);}
 if(a.me.parent!==sc)sc.add(a.me);a.vivo=1;a.t0=performance.now();a.me.position.set(x,y,z);a.me.visible=true;
 const vai=()=>{const u=(performance.now()-a.t0)/1100;if(u>=1){a.vivo=0;a.me.visible=false;return;}const s=.5+u*2.1;a.me.scale.set(s,s,s);a.me.material.opacity=.95*(1-u)*(1-u*.6);requestAnimationFrame(vai);};vai();};
})();
