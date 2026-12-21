// Expansão RPG · E4: pontos de coleta no mapa. Chegar perto já colhe; peixe pede ficar parado na margem.
(function(g){
const R=g.RPG,O=R.OFICIOS,C=R.COLETA={CELA:26,CHANCE:.4,RAIO:46,VOLTA:300,PERTO:2.3,MARGEM:7,PESCA:2.5};
const hash=(a,b,s)=>{let h=(a*374761393+b*668265263+s*69069)|0;h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967296;};
let ativos=new Map(),pego={},relogio=0,pesca=null,pecas=null;
// ponto fixo de cada quadrado do mapa (sempre o mesmo, sem gravar nada)
C.ponto=(i,j,M)=>{if(hash(i,j,1)>C.CHANCE)return null;const x=(i+.15+hash(i,j,2)*.7)*C.CELA,z=(j+.15+hash(i,j,3)*.7)*C.CELA;
 if(M.inCity(x,z,8)||M.lakeD(x,z)<3||M.riverD(x,z)<6)return null;const y=M.Hw(x,z);if(!Number.isFinite(y)||Math.abs(M.Hw(x+1,z)-y)>.7||Math.abs(M.Hw(x,z+1)-y)>.7)return null;
 return{k:i+'_'+j,t:hash(i,j,4)<.5?'erva':'minerio',x,z,y};};
C.perto=(pos,M)=>{const L=[],n=Math.ceil(C.RAIO/C.CELA),ci=Math.floor(pos.x/C.CELA),cj=Math.floor(pos.z/C.CELA);
 for(let i=ci-n;i<=ci+n;i++)for(let j=cj-n;j<=cj+n;j++){const p=C.ponto(i,j,M);if(p&&Math.hypot(p.x-pos.x,p.z-pos.z)<C.RAIO)L.push(p);}
 (M.agua()||[]).forEach((w,i)=>{if(hash(i,7,5)<.5&&Math.hypot(w.x-pos.x,w.z-pos.z)<C.RAIO)L.push({k:'a'+i,t:'peixe',x:w.x,z:w.z,y:M.Hw(w.x,w.z)});});return L;};
// nível da região: o do grupo de monstros mais próximo
C.nivel=(x,z)=>{const J=R.jogo;let m=1e9,l=J.S.lvl;for(const s of J.spawns()||[]){if(s.dungeonId||!J.MT[s.t])continue;const d=Math.hypot(s.x-x,s.z-z);if(d<m){m=d;l=J.MT[s.t].lv;}}return l;};
function monta(p,M){const T=M.T;if(!T)return null;if(!pecas){const mt=c=>new T.MeshLambertMaterial({color:c,flatShading:true});pecas={folha:new T.ConeGeometry(.13,.75,5),flor:new T.IcosahedronGeometry(.15,0),pedra:new T.DodecahedronGeometry(.46,0),veio:new T.OctahedronGeometry(.2,0),anel:new T.RingGeometry(.75,.95,20),verde:mt(0x4f9a3c),flores:[0xffe08a,0xd9c8ff,0xff8a5a].map(mt),rocha:mt(0x7d7a78),veios:[0xd98a4a,0xa9c4e8,0x4fe0a0].map(mt),
  brilho:new T.SpriteMaterial({map:M.brilho,color:0xfff0b0,transparent:true,opacity:.35,depthWrite:false,blending:T.AdditiveBlending}),onda:new T.MeshBasicMaterial({color:0xdff6ff,transparent:true,opacity:.55,depthWrite:false})};}
 const q=pecas,G=new T.Group(),f=O.FAIXA(C.nivel(p.x,p.z)),ad=(geo,mat,x,y,z,r,s)=>{const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.rotation.set(r||0,x*9,-(r||0));m.scale.setScalar(s||1);G.add(m);};
 if(p.t==='erva')for(let i=0;i<4;i++){const a=i*1.6;ad(q.folha,q.verde,Math.cos(a)*.16,.34,Math.sin(a)*.16,.25*Math.cos(a),1);ad(q.flor,q.flores[f],Math.cos(a)*.2,.72,Math.sin(a)*.2,0,.8);}
 else if(p.t==='minerio'){ad(q.pedra,q.rocha,0,.28,0,.3,1.1);ad(q.pedra,q.rocha,.5,.16,.2,.8,.6);ad(q.veio,q.veios[f],.1,.72,.12,.3,1.1);ad(q.veio,q.veios[f],-.28,.5,.2,.6,.9);ad(q.veio,q.veios[f],.5,.42,.25,.1,.7);}
 else for(const s of[1,1.7]){const m=new T.Mesh(q.anel,q.onda);m.rotation.x=-Math.PI/2;m.scale.setScalar(s);G.add(m);}
 if(p.t!=='peixe'){const b=new T.Sprite(q.brilho);b.position.y=.5;b.scale.setScalar(1.7);G.add(b);}
 G.position.set(p.x,p.t==='peixe'?Math.max(p.y,M.agY(p.x,p.z))+.12:p.y,p.z);M.scene.add(G);return G;}
const tira=k=>{const a=ativos.get(k);if(a&&a.m&&a.m.parent)a.m.parent.remove(a.m);ativos.delete(k);};
const agora=()=>performance.now()/1000;
C.ativos=()=>ativos;
R.on('inicio',()=>{for(const k of[...ativos.keys()])tira(k);pego={};pesca=null;relogio=0;});
R.on('quadro',dt=>{relogio-=dt;if(relogio>0)return;const passo=.25-relogio;relogio=.25;const J=R.jogo,M=J.mundo,S=J.S;if(!M)return;
 if(R.nivel()<O.NIVEL||S.dungeon||S.cem||S.dead||S.flight&&S.flight.active){for(const k of[...ativos.keys()])tira(k);pesca=null;return;}
 const t=agora(),L=C.perto(S.pos,M),vivos=new Set();
 for(const p of L){if(pego[p.k]>t)continue;vivos.add(p.k);let a=ativos.get(p.k);if(!a)ativos.set(p.k,a={p,m:monta(p,M)});
  const d=Math.hypot(p.x-S.pos.x,p.z-S.pos.z);let colhe=p.t!=='peixe'&&d<C.PERTO;
  if(p.t==='peixe'){const junto=d<C.MARGEM&&(!pesca||pesca.k===p.k);if(junto){if(!pesca||Math.hypot(pesca.x-S.pos.x,pesca.z-S.pos.z)>.4){pesca={k:p.k,t:0,x:S.pos.x,z:S.pos.z};}else{if(!pesca.t)J.ftext(S.pos,'Pescando...','#bfe8ff');pesca.t+=passo;if(pesca.t>=C.PESCA){colhe=true;pesca=null;}}}else if(pesca&&pesca.k===p.k)pesca=null;}
  if(colhe){const r=R.coletar(p.t,C.nivel(p.x,p.z));pego[p.k]=t+C.VOLTA;vivos.delete(p.k);if(r)J.ftext(S.pos,'+'+r[1]+' '+r[0],'#d8f0b0');}}
 for(const k of[...ativos.keys()])if(!vivos.has(k))tira(k);});
})(typeof window!=='undefined'?window:globalThis);
