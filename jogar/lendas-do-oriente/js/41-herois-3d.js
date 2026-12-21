// 19/12/2026 · HERÓIS 3D FIÉIS À ARTE APROVADA
// Os modelos (personagens-3d/<id>.js) nascem da arte do dono: forma gerada a partir da frente e das costas, pintura projetada da própria arte.
// Aqui cada um veste o esqueleto que o jogo já usa (mesmos nomes de osso), então todas as animações, o anel e os efeitos continuam funcionando.
// Enquanto o arquivo carrega (ou se a classe ainda não tem modelo), o herói antigo aparece normalmente. Desliga com #heroiantigo no endereço.
(function(){
const T=THREE,E=window.E;if(!E||!E.buildHero||!/modelo3d/.test(location.hash))return;/* 19/12: a decisão foi usar os desenhos (js/42); o 3D fica guardado atrás de #modelo3d */
const DISP={guardiao:['guardiao_base','guardiao_t1','guardiao_t2','guardiao_t3','guardiao_t4','guardiao_t5']};
const PRONTO={},FILA={};
const bytes=b=>Uint8Array.from(atob(b),c=>c.charCodeAt(0));
function carrega(id){if(FILA[id])return FILA[id];return FILA[id]=new Promise((ok,no)=>{const s=document.createElement('script');s.src='personagens-3d/'+id+'.js';s.onerror=no;s.onload=()=>{try{
 const d=window.HEROI3D[id],g=new T.BufferGeometry(),v=new Float32Array(new Int16Array(bytes(d.v).buffer)).map(x=>x/30000),n=new Int8Array(bytes(d.n).buffer),u=new Uint16Array(bytes(d.uv).buffer);
 g.setAttribute('position',new T.BufferAttribute(v,3));g.setAttribute('normal',new T.BufferAttribute(n,3,true));g.setAttribute('uv',new T.BufferAttribute(u,2,true));
 g.setAttribute('skinIndex',new T.BufferAttribute(bytes(d.si),4));g.setAttribute('skinWeight',new T.BufferAttribute(bytes(d.sw),4,true));g.setIndex(new T.BufferAttribute(new Uint16Array(bytes(d.i).buffer),1));
 const im=new Image();im.onload=()=>{const t=new T.Texture(im);t.encoding=T.sRGBEncoding;t.anisotropy=8;t.needsUpdate=true;delete window.HEROI3D[id];ok(PRONTO[id]={id,g,t,J:d.J,osso:d.osso});};im.onerror=no;im.src=d.tex;
 }catch(e){no(e);}};document.head.appendChild(s);});}
const V=p=>new T.Vector3(p[0],p[1],p[2]),BAIXO=new T.Vector3(0,-1,0),ID=new T.Quaternion();
// leva o esqueleto do jogo para as juntas do modelo e prende a malha nova nele
function vestir(P,M){const osso={};P.root.traverse(o=>{if(o.isBone)osso[o.name]=o;});if(!osso.hips||!osso['hand.R']||P.root.userData.h3d)return;
 const velhas=[];P.root.traverse(o=>{if(o.isMesh&&(o.isSkinnedMesh||o.userData.ink)&&!o.userData.h3d)velhas.push(o);});const pele=velhas.find(o=>o.isSkinnedMesh);if(!pele)return;
 const guarda=Object.values(osso).map(b=>[b,b.quaternion.clone()]);for(const b of Object.values(osso))b.quaternion.copy(ID);
 const hipY0=P.acts.Parado?osso.hips.userData.y0||(osso.hips.userData.y0=osso.hips.position.y):osso.hips.position.y;
 P.root.updateMatrixWorld(true);const inv=new T.Matrix4().copy(P.root.matrixWorld).invert(),loc=b=>new T.Vector3().setFromMatrixPosition(b.matrixWorld).applyMatrix4(inv);
 // escala: queixo do modelo na altura da base da cabeça do corpo antigo
 const k=loc(osso.head).y/M.J.queixo[1],cx=M.J.quad[0],cz=M.J.quad[2],j={};for(const n in M.J)j[n]=V(M.J[n]).sub(new T.Vector3(cx,0,cz)).multiplyScalar(k);
 const W={hips:j.quad,spine:j.cint,chest:j.peito,neck:j.pesc,head:j.queixo},Q={};for(const s of ['L','R']){W['clav.'+s]=new T.Vector3(j['o'+s].x*.35,j['o'+s].y-.0*k,j['o'+s].z);W['uarm.'+s]=j['o'+s];W['farm.'+s]=j['c'+s];W['hand.'+s]=j['p'+s];W['thigh.'+s]=j['x'+s];W['shin.'+s]=j['j'+s];W['foot.'+s]=j['t'+s];
  const q=(a,b)=>new T.Quaternion().setFromUnitVectors(BAIXO,b.clone().sub(a).normalize());Q['uarm.'+s]=q(j['o'+s],j['c'+s]);Q['farm.'+s]=q(j['c'+s],j['p'+s]);Q['hand.'+s]=Q['farm.'+s].clone();Q['thigh.'+s]=q(j['x'+s],j['j'+s]);Q['shin.'+s]=q(j['j'+s],j['t'+s]);}
 // repouso: cada osso com a rotação que tem na arte; as posições locais ficam em linha reta como no esqueleto antigo
 const ordem=['hips','spine','chest','neck','head','clav.L','uarm.L','farm.L','hand.L','clav.R','uarm.R','farm.R','hand.R','thigh.L','shin.L','foot.L','thigh.R','shin.R','foot.R'];const dy=j.quad.y-osso.hips.position.y;
 for(const n of ordem){const b=osso[n],pai=osso[b.parent.name]?b.parent.name:null,pq=pai?(Q[pai]||ID):ID,pp=pai?W[pai]:new T.Vector3();b.position.copy(W[n]).sub(pp).applyQuaternion(pq.clone().invert());b.quaternion.copy(pq.clone().invert().multiply(Q[n]||ID));}
 P.root.updateMatrixWorld(true);
 const m=new T.MeshStandardMaterial({side:T.DoubleSide,map:M.t,emissiveMap:M.t,emissive:new T.Color(1,1,1),emissiveIntensity:.13,color:new T.Color(.66,.74,.78),envMapIntensity:.45,roughness:.85,metalness:0,skinning:true});m.fog=false;m.name='heroi3d';m.userData.e0=m.emissive.clone();
 const lista=M.osso.map(n=>osso[n]),g=M.g,me=new T.SkinnedMesh(g,m);me.userData.h3d=1;me.castShadow=true;me.frustumCulled=false;me.name='heroi3d';
 me.position.set(-cx*k,0,-cz*k);me.scale.setScalar(k);P.root.add(me);me.updateMatrixWorld(true);
 me.bind(new T.Skeleton(lista),me.matrixWorld.clone());
 for(const [b,q] of guarda)b.quaternion.copy(q);
 for(const o of velhas){o.visible=false;o.userData.h3dOculta=1;}
 // enfeites de cabeça do corpo antigo (olhos, boca, anel do elmo) somem com a malha antiga; o quadril dos clipes sobe ou desce junto
 for(const a in P.acts){const c=P.acts[a].getClip();c.tracks.forEach(t=>{if(/hips\]?\.position$/.test(t.name)&&!t.h3d){t.h3d=1;for(let i=0;i<t.values.length;i+=3)t.values[i+1]+=dy;}});}
 P.mats.push(m);P.root.userData.h3d=M.id;P.h3d=me;}
const tierDe=eq=>eq&&eq.armadura?Math.max(1,Math.min(5,eq.armadura.tier||1)):0;
const antes=E.buildHero;
E.buildHero=function(CH){const P=antes.apply(this,arguments);try{const cls=(P.look&&P.look.cls)||CH.cls||'guardiao',L=DISP[cls];if(!L||!P.nb)return P;const id=L[Math.min(L.length-1,tierDe(CH.equip))];if(PRONTO[id])vestir(P,PRONTO[id]);else carrega(id).then(M=>vestir(P,M)).catch(e=>console.warn('herói 3D',id,e));}catch(e){console.warn('herói 3D',e);}return P;};
E.HEROI3D={carrega,vestir,PRONTO,DISP};
})();
