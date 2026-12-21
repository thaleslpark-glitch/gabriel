// Expansão RPG · E5: regras da expedição. Tudo sai da semente, então a mesma semente dá a mesma masmorra. Roda no node.
(function(g){
const R=g.RPG,A=R.ANDARES,ob=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:{},int=v=>Math.max(0,Math.floor(Number(v)||0)),lim=(v,a,b)=>Math.min(b,Math.max(a,v));
// ---- sorteio com semente
R.semente=s=>{let h=2166136261;for(const c of String(s)){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return h>>>0;};
R.dadoExp=s=>{let a=typeof s==='number'?s>>>0:R.semente(s);return()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296;};};
const dado=(run,...k)=>R.dadoExp(run.seed+'/'+run.andar+'/'+run.sala+'/'+k.join('/')),um=(rnd,l)=>l[Math.floor(rnd()*l.length)%l.length];
// ---- registro no save (só escreve quando há o que guardar)
R.marcasExp=()=>{const s=ob(R.estado.andares),d=ob(s.dia);return{dom:ob(s.dom),dia:int(d.d)===R.hoje()?{d:int(d.d),pts:ob(d.pts),pago:ob(d.pago)}:{d:R.hoje(),pts:{},pago:{}}};};
const grava=m=>{R.estado.andares=Object.assign({},ob(R.estado.andares),m);};
R.podeExp=(id,dif)=>dif==='normal'||dif==='fenda'?'':int(ob(R.marcasExp().dom[id]).normal)?'':'vença a Normal antes';
// ---- começo
R.novaExp=(id,dif,seed)=>{const fenda=dif==='fenda',run={id,dif:fenda?'normal':dif,fenda:fenda?R.hoje():0,mut:'',seed:String(seed==null?Math.random().toString(36).slice(2,10):seed),andar:1,sala:1,tipo:'luta',t:0,par:0,tomou:0,dificeis:0,salas:0,ben:{},limpa:false,fim:'',retorno:0,ouro:0};
 if(fenda){run.seed='fenda/'+run.fenda+'/'+id;run.mut=um(R.dadoExp(run.seed+'/mut'),Object.keys(A.MUT));}run.par=A.TIPOS.luta.par;return run;};
R.escalaExp=run=>{const d=A.DIF[run.dif],m=A.MUT[run.mut]||{},n=run.andar-1;return{hp:d.hp*(m.hp||1)*Math.pow(d.sobeHp||1,n),dano:d.dano*(m.dano||1)*Math.pow(d.sobeDano||1,n),spd:m.spd||1};};
// ---- portas: só as que existem na semente; nunca dois santuários ou dois tesouros no mesmo andar, e sempre uma luta entre as opções
R.portas=run=>{if(run.fim||!run.limpa)return[];const ult=run.sala>=A.SALAS;if(ult&&run.dif!=='infinita'&&run.andar>=A.ANDARES)return[];if(run.sala===A.SALAS-1)return['chefe'];
 const rnd=dado(run,'portas'),feitos=ult?[]:[run.tipo],lv=run.andar+(ult?1:0),L=Object.keys(A.TIPOS).filter(k=>A.TIPOS[k].peso&&!(['santuario','tesouro','fonte'].includes(k)&&feitos.includes(k))&&!(k==='elite'&&lv<2)),out=[];
 out.push(L.includes('elite')&&rnd()<.4?'elite':'luta');
 while(out.length<3){const op=L.filter(k=>!out.includes(k)),s=op.reduce((a,k)=>a+A.TIPOS[k].peso,0);let r=rnd()*s;for(const k of op)if((r-=A.TIPOS[k].peso)<=0||k===op[op.length-1]){out.push(k);break;}}
 for(let i=out.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[out[i],out[j]]=[out[j],out[i]];}return out;};
R.entraExp=(run,tipo)=>{if(!R.portas(run).includes(tipo))return false;if(run.sala>=A.SALAS){run.andar++;run.sala=1;}else run.sala++;run.tipo=tipo;run.limpa=false;run.par+=A.TIPOS[tipo].par;return true;};
// ---- montagem da sala
const livre=(x,z,P,r)=>P.every(p=>Math.hypot(p[0]-x,p[1]-z)>p[2]+r);
R.montaSala=(run,def)=>{const rnd=dado(run,'sala'),T=run.tipo,e=R.escalaExp(run),calma=['santuario','fonte','tesouro'].includes(T),planta=T==='chefe'?um(rnd,['aberta','quatro','diagonal']):calma?'aberta':um(rnd,Object.keys(A.PLANTAS)),pil=A.PLANTAS[planta].map(p=>p.slice()),s={tipo:T,planta,pil,mobs:[],arm:[],cristais:[],ben:[],mimico:false};
 const fim=run.andar%A.ANDARES===0,lv=def.lv[Math.min(def.lv.length-1,Math.floor((run.andar-1)/2))],ponto=(r,zMax)=>{for(let i=0;i<40;i++){const x=(rnd()*2-1)*17,z=-11+rnd()*(zMax+11);if(livre(x,z,pil,r))return[x,z];}return[0,-9];};
 const poe=(t,o)=>{const[x,z]=ponto(1.5,4);s.mobs.push(Object.assign({t,x,z,lv,hp:e.hp,dano:e.dano,spd:e.spd},o));};
 const andarReal=Math.min(5,run.andar);
 if(T==='luta'){const n=4+andarReal+Math.floor(rnd()*2);for(let i=0;i<n;i++)poe(def.mobs[(i+run.andar)%def.mobs.length]);}
 if(T==='elite'){const n=run.andar>=4?3:2;for(let i=0;i<n;i++)poe(um(rnd,def.mobs),{hp:e.hp*A.ELITE_HP,dano:e.dano*A.ELITE_DANO,elite:1});}
 if(T==='chefe'){if(fim)s.mobs.push({t:def.boss,x:0,z:-7,lv:def.bossLv||lv,hp:e.hp,dano:e.dano,spd:e.spd,chefe:2});else s.mobs.push({t:def.mobs[(run.andar-1)%def.mobs.length],x:0,z:-6,lv,hp:e.hp*A.CHEFE_HP,dano:e.dano*1.5,spd:e.spd,chefe:1});}
 const esp=(n,per)=>{for(let i=0;i<n;i++){const[x,z]=ponto(1.8,6);s.arm.push({k:'espinho',x,z,r:1.9+rnd()*.8,per:per+rnd()*1.2,fase:rnd()*4});}};
 if(T==='armadilha'){const n=Math.min(13,7+run.andar);esp(n,2.6);const lam=1+(run.andar>2?1:0);for(let i=0;i<lam;i++)s.arm.push({k:'lamina',eixo:i%2?'z':'x',pos:i%2?(rnd()<.5?-7:7):-3+rnd()*4,per:5.2-Math.min(1.6,run.andar*.25),fase:rnd()*5,w:.9});for(const x of[-13,0,13])s.cristais.push([x+(rnd()-.5)*4,-9+rnd()*9]);}
 else if(run.mut&&A.MUT[run.mut].espinhos&&!calma)esp(A.MUT[run.mut].espinhos,3.4);
 if(T==='santuario'){const L=Object.keys(A.BEN).filter(k=>int(run.ben[k])<A.BEN[k].max);while(s.ben.length<3&&L.length)s.ben.push(L.splice(Math.floor(rnd()*L.length),1)[0]);}
 if(T==='tesouro')s.mimico=rnd()<A.MIMICO;
 s.mimicoMob={t:def.mobs[0],x:0,z:-4,lv,hp:e.hp*A.ELITE_HP*1.3,dano:e.dano*A.ELITE_DANO,spd:e.spd,elite:1};return s;};
// ---- armadilhas: 0 parada · 1 avisando · 2 fere
R.armEstado=(a,t)=>{if(a.k==='lamina')return 2;const u=(t+a.fase)%a.per;return u>a.per-.4?2:u>a.per-1.35?1:0;};
R.armPos=(a,t)=>{const u=((t+a.fase)%a.per)/a.per,v=u<.5?u*4-1:3-u*4;return a.eixo==='x'?[v*18,a.pos]:[a.pos,v*9-2];};
R.armPega=(a,t,x,z)=>{if(R.armEstado(a,t)!==2)return false;if(a.k==='lamina'){const p=R.armPos(a,t);return Math.hypot(x-p[0],z-p[1])<a.w+.45;}return Math.hypot(x-a.x,z-a.z)<a.r;};
// ---- golpes do chefe
R.faseChefe=v=>{let i=0;A.FASES.forEach((f,j)=>{if(v<=f.ate)i=j;});return i;};
R.golpeNovo=(k,de,alvo)=>{const G=A.GOLPES[k],a=Math.atan2(alvo.x-de.x,alvo.z-de.z),c=k==='circulo'||k==='persegue'?alvo:de;return Object.assign({k,x:c.x,z:c.z,a,t:0},G);};
R.golpePega=(q,x,z)=>{const dx=x-q.x,dz=z-q.z,d=Math.hypot(dx,dz),f=dx*Math.sin(q.a)+dz*Math.cos(q.a),l=dx*Math.cos(q.a)-dz*Math.sin(q.a);
 if(q.k==='linha')return f>-1&&f<q.len&&Math.abs(l)<q.w;if(q.k==='cruz')return Math.abs(f)<q.len&&Math.abs(l)<q.w||Math.abs(l)<q.len&&Math.abs(f)<q.w;
 if(q.k==='cone'){let g=Math.atan2(dx,dz)-q.a;g=Math.atan2(Math.sin(g),Math.cos(g));return d<q.r&&Math.abs(g)<q.ang;}if(q.k==='anel')return d>q.r0&&d<q.r;return d<q.r;};
R.danoChao=(run,f)=>f*(run&&run.ben.pe?.65:1)*(run&&run.dif==='heroica'?1.15:1);
// ---- nota: tempo (40), golpes levados (40) e salas difíceis (20)
R.pontosExp=run=>Math.round(40*lim((run.par*1.15)/Math.max(1,run.t),0,1)+40*(1-lim(run.tomou/4,0,1))+20*lim(run.dificeis/4,0,1));
R.notaExp=run=>{const p=R.pontosExp(run);return A.NOTAS.find(n=>p>=n[1])[0];};
// ---- sala vencida. Devolve o que aconteceu para a tela mostrar e o motor pagar
R.venceSala=(run,def)=>{if(run.limpa||run.fim)return null;run.limpa=true;run.salas++;if(A.TIPOS[run.tipo].dificil)run.dificeis++;const r={andar:0,fim:false,ouro:0,po:0,itens:[],carvao:0};
 if(run.tipo!=='chefe')return r;r.andar=run.andar;const P=A.DIF[run.dif].premio,cob=1+.25*int(run.ben.cobica);r.ouro=Math.round(def.reward*A.PISO.ouro*P*cob);r.po=A.PISO.po;const m=R.marcasExp(),d=m.dom[run.id]=Object.assign({},ob(m.dom[run.id]));
 if(run.dif==='infinita'){d.infinita=Math.max(int(d.infinita),run.andar);if(run.andar%A.ANDARES===0){r.itens.push(3);r.po+=20;}grava({dom:m.dom});run.ouro+=r.ouro;return r;}
 if(run.andar<A.ANDARES){run.ouro+=r.ouro;return r;}
 const pts=R.pontosExp(run),nt=R.notaExp(run),q=A.PREMIO[nt];r.fim=true;run.fim='venceu';run.pts=pts;run.nota=nt;r.nota=nt;r.pts=pts;r.ouro+=Math.round(def.reward*q.ouro*P*cob);r.po+=Math.round(q.po*P);r.itens=q.it.slice();
 r.recorde=pts>int(d[run.dif]);d[run.dif]=Math.max(int(d[run.dif]),pts,1);
 if(run.fenda){const x=m.dia;r.recordeDia=pts>int(x.pts[run.id]);x.pts=Object.assign({},x.pts,{[run.id]:Math.max(int(x.pts[run.id]),pts)});if(run.fenda===x.d&&!x.pago[run.id]){x.pago=Object.assign({},x.pago,{[run.id]:1});r.carvao=A.FENDA.carvao;r.po+=A.FENDA.po;if(R.forja)R.forja().c+=r.carvao;}grava({dia:x});}
 grava({dom:m.dom});run.ouro+=r.ouro;return r;};
R.relogioExp=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
R.textoFenda=(run,nome)=>{const d=new Date((run.fenda+.5)*864e5);return'Lendas do Oriente · Fenda de '+String(d.getUTCDate()).padStart(2,'0')+'/'+String(d.getUTCMonth()+1).padStart(2,'0')+' · '+nome+' · nota '+run.nota+' ('+run.pts+') em '+R.relogioExp(run.t);};
R.abencoa=(run,k)=>{const b=Object.prototype.hasOwnProperty.call(A.BEN,k)&&A.BEN[k];if(!b||int(run.ben[k])>=b.max)return false;run.ben[k]=int(run.ben[k])+1;return true;};
// ---- efeitos das bênçãos: só com expedição aberta, e dentro do teto geral
R.exp=null;const ben=k=>R.exp?int(R.exp.ben[k]):0;
R.on('inicio',()=>{R.exp=null;});
R.on('derivar',D=>{const v=ben('vigor');if(v)D.maxhp=Math.round(D.maxhp*(1+.06*v));});
R.on('dano',(m,o)=>o.by&&o.by!=='p'||o.raw||o.dot?1:1+.06*ben('furia'));
R.on('ouro',()=>1+.25*ben('cobica'));
R.on('abate',()=>{const v=ben('sangue');if(v){const J=R.jogo,m=J.D().maxhp;J.S.hp=Math.min(m,J.S.hp+m*.02*v);}});
R.on('ferido',(src,d)=>{const run=R.exp;if(!run||run.fim)return;const J=R.jogo,m=J.D().maxhp;run.tomou+=d/m;if(J.S.hp<=0&&ben('retorno')&&!run.retorno){run.retorno=1;J.S.hp=m*.3;J.ftext(J.S.pos,'FIO DO DESTINO','#ffe58a',true);}});
R.aoEntrar=run=>{const J=R.jogo,S=J.S,D=J.D(),c=int(run.ben.folego)*.10;if(c)S.hp=Math.min(D.maxhp,S.hp+D.maxhp*c);if(run.ben.ritmo&&S.cd)for(let i=0;i<S.cd.length;i++)S.cd[i]=0;};
})(typeof window!=='undefined'?window:globalThis);
