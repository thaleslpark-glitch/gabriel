// v9.9a — Escorpião de Âmbar 2.0: anatomia de escorpião real (referências: Hadrurus/Androctonus, escorpiões de MMORPG de deserto).
// Cefalotórax + mesossoma em 7 placas sobrepostas + metassoma de 5 segmentos que sobe em ARCO por cima do dorso,
// com o télson (vesícula + ferrão) CURVADO PARA A FRENTE. Pedipalpos com pinça grossa e dedos serrilhados,
// 8 patas com o joelho acima do corpo, quelíceras e olhos medianos. Prancha em docs/pranchas/escorpiao-2.png.
(function(){
 'use strict';
 const T=window.THREE,E=window.E=window.E||{};
 const lin=c=>new T.Color(c).convertSRGBToLinear();
 const mat=(c,o)=>new T.MeshStandardMaterial(Object.assign({color:lin(c),roughness:.45,metalness:.18},o||{}));
 const ell=(par,r,m,x,y,z,sx,sy,sz,seg)=>{const g=new T.SphereGeometry(r,seg||18,Math.max(8,(seg||18)*.66|0)),me=new T.Mesh(g,m);me.position.set(x,y,z);me.scale.set(sx,sy,sz);me.castShadow=true;par.add(me);return me;};
 // segmento afunilado (tronco de cone com bordas) orientado ao longo de +Z do grupo
 const seg=(par,r0,r1,len,m)=>{const g=new T.CylinderGeometry(r1,r0,len,12,1);g.rotateX(Math.PI/2);g.translate(0,0,len/2);const me=new T.Mesh(g,m);me.castShadow=true;par.add(me);return me;};
 const cone=(par,r,h,m,x,y,z,rx,ry,rz)=>{const g=new T.ConeGeometry(r,h,8);const me=new T.Mesh(g,m);me.position.set(x,y,z);me.rotation.set(rx||0,ry||0,rz||0);me.castShadow=true;par.add(me);return me;};

 E.buildScorpion=function(opt){opt=opt||{};
  const root=new T.Group(),body=new T.Group();root.add(body);
  const shell=mat(opt.c1||0xb0712a,{roughness:.32,metalness:.3}),rim=mat(opt.c2||0xe2b45a,{roughness:.3,metalness:.38}),dark=mat(0x3a2414,{roughness:.42,metalness:.2}),
        belly=mat(0x6a4426,{roughness:.7}),tipM=mat(0x1c120b,{roughness:.25,metalness:.35}),eyeM=new T.MeshStandardMaterial({color:0xff6a3a,emissive:0xd02a10,emissiveIntensity:1.8,roughness:.2}),
        venom=new T.MeshStandardMaterial({color:0x9cff6a,emissive:0x52c22a,emissiveIntensity:1.3,roughness:.2});
  const Y=.62; // altura do corpo
  // ---- cefalotórax (prosoma): escudo achatado com sulco central e olhos medianos ----
  const pros=new T.Group();pros.position.set(0,Y,.42);body.add(pros);
  ell(pros,.42,shell,0,0,0,1,.36,1.05,22);ell(pros,.3,rim,0,.08,-.02,.9,.22,.95,18);
  ell(pros,.06,dark,0,.15,.05,.5,.35,2.6,8);
  for(const s of [-1,1]){ell(pros,.045,eyeM,s*.06,.16,.2,1,1,1,8);ell(pros,.03,eyeM,s*.3,.06,.36,1,1,1,6);ell(pros,.026,eyeM,s*.34,.05,.3,1,1,1,6);}
  // quelíceras (pequenas pinças da boca)
  for(const s of [-1,1]){const q=new T.Group();q.position.set(s*.08,-.04,.4);pros.add(q);seg(q,.05,.04,.14,rim);cone(q,.035,.1,tipM,0,0,.18,Math.PI/2,0,0);}
  // ---- mesossoma: 7 placas sobrepostas (tergitos), alargando e depois afinando ----
  const plates=[];const PW=[.44,.5,.54,.56,.54,.48,.4];
  for(let i=0;i<7;i++){const z=.14-i*.13,w=PW[i];const p=ell(body,.5,i%2?rim:shell,0,Y+.02,z,w*2,.32,.34,20);plates.push(p);
   ell(body,.5,dark,0,Y-.02,z-.06,w*2.02,.2,.08,14); // sombra da junta
  }
  ell(body,.5,belly,0,Y-.16,-.25,1.0,.32,1.05,18); // ventre
  // ---- metassoma (cauda): 5 segmentos encadeados que sobem e curvam PARA A FRENTE ----
  const tail=new T.Group();tail.position.set(0,Y+.08,-.78);tail.rotation.y=Math.PI;body.add(tail);
  const TL=[.34,.36,.38,.4,.44],TR=[.17,.155,.145,.14,.135],BEND=[-.78,-.78,-.74,-.68,-.62];const tailSeg=[];let parent=tail;
  for(let i=0;i<5;i++){const g=new T.Group();if(i>0)g.position.set(0,0,TL[i-1]);g.rotation.x=BEND[i];parent.add(g);
   // gomo com quilhas (carenas) laterais
   seg(g,TR[i],TR[i]*.92,TL[i],i%2?rim:shell);for(const s of [-1,1])ell(g,.05,dark,s*TR[i]*.85,TR[i]*.3,TL[i]*.5,.5,.5,TL[i]*8,8);
   ell(g,TR[i]*1.05,dark,0,0,TL[i],1,1,.35,12); // anel da junta
   tailSeg.push(g);parent=g;}
  // télson: vesícula bulbosa + aculeus (ferrão) curvado apontando para a frente/baixo
  const tel=new T.Group();tel.position.set(0,0,TL[4]);tel.rotation.x=-.3;parent.add(tel);
  ell(tel,.17,rim,0,0,.14,1,1.05,1.35,16);ell(tel,.06,venom,0,-.06,.2,1.4,1,1,10);
  const ac=new T.Group();ac.position.set(0,-.02,.3);ac.rotation.x=-.55;tel.add(ac);seg(ac,.07,.035,.16,dark);const acTip=new T.Group();acTip.position.set(0,0,.16);acTip.rotation.x=-.6;ac.add(acTip);seg(acTip,.035,.004,.16,tipM);
  // ---- pedipalpos: fêmur, tíbia e a pinça (mão grossa + dedo fixo + dedo móvel serrilhados) ----
  const claws=[];for(const s of [-1,1]){const sh=new T.Group();sh.position.set(s*.3,Y+.02,.68);sh.rotation.y=s*.55;body.add(sh);
   seg(sh,.1,.09,.32,shell);const el=new T.Group();el.position.set(0,0,.32);el.rotation.y=-s*1.15;sh.add(el);ell(el,.09,rim,0,0,0,1,1,1,10);
   seg(el,.1,.12,.3,shell);const hand=new T.Group();hand.position.set(0,0,.3);hand.rotation.y=s*.35;el.add(hand);
   ell(hand,.27,shell,0,0,.16,.9,.72,1.3,20);ell(hand,.16,rim,s*.07,.1,.14,.8,.5,1.2,14);
   const fx=new T.Group();fx.position.set(-s*.07,0,.46);fx.rotation.y=s*.12;hand.add(fx);seg(fx,.09,.02,.4,dark);
   const mv=new T.Group();mv.position.set(s*.1,0,.4);mv.rotation.y=-s*.28;hand.add(mv);seg(mv,.085,.018,.42,dark);
   for(let k=0;k<4;k++){cone(fx,.016,.05,rim,s*.05,0,.07+k*.07,0,0,-s*Math.PI/2);cone(mv,.016,.05,rim,-s*.05,0,.07+k*.07,0,0,s*Math.PI/2);}
   claws.push({sh,el,hand,mv,s});}
  // ---- 8 patas: coxa sobe, joelho alto, canela desce até o chão, tarso fino ----
  const legs=[];for(const s of [-1,1])for(let i=0;i<4;i++){const z=.4-i*.26,hip=new T.Group();hip.position.set(s*.42,Y-.04,z);hip.rotation.y=s*(Math.PI/2)+(i-1.5)*-.5*s;body.add(hip);
   const fem=new T.Group();fem.rotation.x=-.62;hip.add(fem);seg(fem,.07,.055,.46,shell);
   const kn=new T.Group();kn.position.set(0,0,.46);kn.rotation.x=1.62;fem.add(kn);ell(kn,.06,rim,0,0,0,1,1,1,8);seg(kn,.055,.035,.56,shell);
   const ft=new T.Group();ft.position.set(0,0,.56);ft.rotation.x=.35;kn.add(ft);seg(ft,.032,.012,.2,dark);
   legs.push({hip,fem,kn,s,i});}
  root.traverse(o=>{if(o.isMesh)o.receiveShadow=true;});
  const P={root,body,tail,tailSeg,tel,claws,legs,plates};
  P.custom=function(st,t,p){p=p||0;const walk=st==='walk'||st==='run',run=st==='run',f=run?12:8,amp=walk?(run?.42:.3):0;
   // marcha alternada (tetrápode): patas 1 e 3 de um lado com 2 e 4 do outro
   legs.forEach(l=>{const ph=t*f+(l.i%2?Math.PI:0)+(l.s<0?Math.PI:0);l.hip.rotation.x=0;l.fem.rotation.x=-.62-Math.max(0,Math.sin(ph))*amp*.9;l.hip.rotation.y=l.s*(Math.PI/2)+(l.i-1.5)*-.5*l.s+Math.cos(ph)*amp*.6*l.s;});
   // cauda: respira e balança; ferrão sempre por cima, apontando para a frente
   tailSeg.forEach((g,i)=>{g.rotation.x=BEND[i]+Math.sin(t*2.1-i*.5)*.04;g.rotation.y=Math.sin(t*1.4-i*.4)*.05;});
   claws.forEach(c=>{c.sh.rotation.y=c.s*(.55+Math.sin(t*1.8+c.s)*.06);c.mv.rotation.y=-c.s*(.18+Math.max(0,Math.sin(t*2.5+c.s*2))*.22);});
   body.position.y=walk?Math.abs(Math.sin(t*f))*.025:Math.sin(t*1.6)*.01;body.rotation.z=walk?Math.sin(t*f)*.02:0;body.rotation.x=0;
   if(st==='attack'){const k=Math.sin(Math.min(1,p)*Math.PI);
    // bote: a cauda dobra ainda mais para a frente e o ferrão desce por cima da cabeça; pinças abrem e fecham
    tailSeg.forEach((g,i)=>{g.rotation.x=BEND[i]-k*(.18+i*.05);});body.rotation.x=k*.12;claws.forEach(c=>{c.mv.rotation.y=-c.s*(.5-k*.5);c.sh.rotation.y=c.s*(.55-k*.25);});}
   if(st==='hit'||st==='hurt')body.rotation.z=Math.sin(t*48)*.05;
   if(st==='die'||st==='death'){const k=Math.min(1,p*1.6);body.rotation.z=k*2.6;body.position.y=k*.25;tailSeg.forEach((g,i)=>{g.rotation.x=BEND[i]*(1-k*.7);});}
  };
  P.custom('idle',0,0);return P;};
})();
