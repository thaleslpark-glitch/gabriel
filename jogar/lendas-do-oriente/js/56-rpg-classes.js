// Expansão RPG · E3: regras das especializações (sem tela)
(function(g){
const R=g.RPG,T=R.CLASSES,agora=()=>performance.now()/1000;
const limpo=()=>({id:null,prova:null,feitas:{},mestra:{},nos:{}});
// estado dentro do save: rpg.esp. Save sem o campo (ou estragado) começa do zero
R.esp=()=>{const s=R.estado;let e=s.esp;if(!e||typeof e!=='object'||Array.isArray(e))e=s.esp=limpo();for(const k of['feitas','mestra','nos'])if(!e[k]||typeof e[k]!=='object'||Array.isArray(e[k]))e[k]={};return e;};
R.especDe=(rpg,cls)=>{const id=rpg&&rpg.esp&&rpg.esp.id,x=id&&T.ESP[id];return x&&x.cls===cls?x:null;};
R.espec=()=>{const x=T.ESP[R.esp().id];return x&&(!R.jogo.cls||x.cls===R.jogo.cls)?x:null;};
R.opcoes=cls=>Object.keys(T.ESP).filter(k=>T.ESP[k].cls===cls);
// lista de habilidades do motor: tira as de especialização e põe as da escolhida, sempre depois das da classe
R.habilidades=(sk,cls,rpg)=>{for(let i=sk.length-1;i>=0;i--)if(sk[i].esp)sk.splice(i,1);const x=R.especDe(rpg,cls);if(x)x.hab.forEach((h,i)=>sk.push(Object.assign({esp:1,lvFix:[30,50,70][i],lv:[30,50,70][i]},h)));return sk;};
const gBase=R.golpeDe;R.golpeDe=s=>s&&s.esp?(s.el||s.st?{el:s.el,st:s.st}:null):gBase(s);
// ---- prova e escolha
R.iniciarProva=id=>{const x=T.ESP[id],J=R.jogo,e=R.esp();if(!x||x.cls!==J.cls||J.S.lvl<T.NIVEL||e.feitas[id])return false;e.prova={id,n:0};J.doSave();return true;};
const conta=(t,n=1)=>{const e=R.esp(),p=e.prova;if(!p)return;const x=T.ESP[p.id],m=p.mestra;if(!x){e.prova=null;return;}if((m?'chefes':x.prova.t)!==t)return;p.n+=n;if(p.n<(m?3:x.prova.n))return;
 e.prova=null;if(m){e.mestra[p.id]=1;R.jogo.log('✦ Forma mestra alcançada: '+x.n+'!','#ffd84a');R.refaz();}else{e.feitas[p.id]=1;R.jogo.log('✦ Prova vencida! Você agora pode ser '+x.n+' (U, aba Classe).','#ffd84a');if(!e.id)R.escolher(p.id);}R.jogo.doSave();};
R.contaProva=conta;
R.escolher=id=>{const x=T.ESP[id],J=R.jogo,e=R.esp();if(!x||x.cls!==J.cls||!e.feitas[id]||e.id===id)return false;if(e.id){const p=T.trocar(J.S.lvl);if(J.S.ouro<p)return false;J.S.ouro-=p;}e.id=id;J.trocaHab&&J.trocaHab();R.refaz();J.log('Você agora é '+x.n+'.','#ffd84a');return true;};
R.iniciarMestra=()=>{const e=R.esp(),J=R.jogo;if(!e.id||e.mestra[e.id]||J.S.lvl<T.MESTRA||e.prova)return false;e.prova={id:e.id,n:0,mestra:1};J.doSave();return true;};
// ---- árvore: 12 nós, 3 deles de escolha (1 ou 2)
const nos=()=>{const e=R.esp();let a=e.nos[e.id];if(!Array.isArray(a))a=e.nos[e.id]=[];while(a.length<12)a.push(0);return a;};
R.nos=nos;R.pontos=()=>Math.min(12,Math.max(0,1+Math.floor((R.nivel()-T.NIVEL)/T.A_CADA)));R.gastos=()=>nos().filter(Boolean).length;
R.podeNo=i=>!!R.espec()&&!nos()[i]&&R.gastos()<R.pontos()&&R.gastos()>=T.PORTAO[Math.floor(i/4)];
R.pegaNo=(i,lado=1)=>{if(!R.podeNo(i))return false;const esc=Array.isArray(R.espec().nos[i][0]);nos()[i]=esc&&lado===2?2:1;R.refaz();return true;};
R.limpaNos=()=>{const J=R.jogo,p=Math.round(T.trocar(J.S.lvl)/2);if(!R.espec()||!R.gastos()||J.S.ouro<p)return false;J.S.ouro-=p;R.esp().nos[R.esp().id]=[];R.refaz();return true;};
R.efeitoNo=(x,i,v)=>Array.isArray(x.nos[i][0])?x.nos[i][v-1]:x.nos[i];
let B=null;
R.bonusEsp=()=>{if(B)return B;B={};const x=R.espec();if(x)nos().forEach((v,i)=>{if(v)for(const[k,n]of Object.entries(R.efeitoNo(x,i,v)[1]))B[k]=(B[k]||0)+n;});return B;};
let carga=0,onda=0,alvo=null,seq=0,parado=0,px=0,pz=0,zero=0;
R.on('inicio',()=>{B=null;carga=onda=seq=zero=0;alvo=null;parado=agora();});
R.on('derivar',D=>{B=null;const b=R.bonusEsp();D.attack=Math.round(D.attack*(1+(b.dano||0)));D.maxhp=Math.round(D.maxhp*(1+(b.vida||0)));D.maxmp=Math.round(D.maxmp*(1+(b.mana||0)));D.armor=Math.min(.65,D.armor+(b.defesa||0));D.evade=Math.min(.4,D.evade+(b.esquiva||0));D.aspd=Math.min(2,D.aspd*(1+(b.ritmo||0)));
 // a Maga não tem crítico no jogo base: continua sem
 if(D.crit>0)D.crit+=b.critico||0;const x=R.espec();R.jogo.aura&&R.jogo.aura(x?x.cor:null,!!(x&&R.esp().mestra[R.esp().id]),x?x.n:'');});
R.ajusta=s=>{if(!R.jogo)return s;const b=R.bonusEsp();if(!b.area&&!b.recarga&&!b.duracao)return s;const o=Object.assign({},s);if(b.area)for(const k of['r','len'])if(o[k])o[k]=+(o[k]*(1+b.area)).toFixed(2);if(b.recarga&&o.cd)o.cd=+(o.cd*(1-b.recarga)).toFixed(2);if(b.duracao)for(const k of['dur','freeze','slow'])if(o[k])o[k]=+(o[k]*(1+b.duracao)).toFixed(2);return o;};
const preso=m=>(m.frozen||0)>0||(m.slow||0)>0||(m.stun||0)>0,M=(a,b)=>R.esp().mestra[R.esp().id]?b:a,meu=o=>(!o.by||o.by==='p')&&!o.raw&&!o.dot;
R.on('dano',(m,o)=>{const x=R.espec();if(!x)return 1;const b=R.bonusEsp(),id=R.esp().id;
 if(o.by&&typeof o.by==='object')return 1+(b.aliado||0)+(id==='matilha'?M(.08,.14):0);
 if(o.dot)return 1+(b.estado||0)+(id==='xama'?M(.4,.7):0);
 if(!meu(o))return 1;let k=1;const p=preso(m);if(p)k+=b.controlado||0;if(b.ferido&&m.hp/Math.max(1,m.max)<.35)k+=b.ferido;
 if(b.longe&&m.pos&&R.jogo.S.pos&&Math.hypot(m.pos.x-R.jogo.S.pos.x,m.pos.z-R.jogo.S.pos.z)>7)k+=b.longe;
 if(id==='trovao')k+=alvo===m?Math.min(M(.08,.12),seq*.015):0;
 else if(id==='tempestade'){if(o.rg&&o.rg.el==='raio')k+=M(.14,.2);}
 else if(id==='gelo'){if((m.frozen||0)>0)k+=M(.06,.1);}
 else if(id==='xama')k+=Math.min(3,Object.keys(m.rpgE||{}).length+((m.burn||0)>0?1:0))*M(.04,.06);
 else if(id==='aguia'){if(agora()-parado>1.2)k+=M(.04,.06);}
 else if(id==='armadilhas'){if(p)k+=M(.04,.05);}
 return k;});
R.on('golpe',(m,dano,o,cr)=>{const e=R.esp(),x=R.espec(),J=R.jogo;
 if(o.by&&typeof o.by==='object'){if(x&&e.id==='matilha')J.S.hp=Math.min(J.D().maxhp,J.S.hp+dano*M(.03,.05));return;}
 if(!meu(o)||o.rpg)return;conta('golpes');if(cr)conta('criticos');if(preso(m))conta('congelados');if(!x)return;
 if(e.id==='trovao'){if(alvo===m)seq++;else{alvo=m;seq=1;}}
 else if(e.id==='tempestade'&&o.rg&&o.rg.el==='raio'&&!(onda>agora())){onda=agora()+.4;J.ring(m.pos,3.5,0x9fb8ff,.3);const v=M(.2,.32);for(const q of J.mons||[])if(q!==m&&!q.dead&&Math.hypot(q.pos.x-m.pos.x,q.pos.z-m.pos.z)<3.5)J.hitMon(q,0,{raw:Math.max(1,dano*v),by:'p',mature:false,rpg:1});}
 else if(e.id==='sentinela'&&carga>=5){carga=0;J.ring(J.S.pos,5,0x3fd6a0,.45);J.hitArea(J.S.pos,5,M(.8,1.2),{rpg:1,mature:false});}});
R.on('estado',()=>conta('estados'));
R.on('recebe',src=>{const b=R.bonusEsp();return(1-(b.protege||0))*(R.esp().id==='sentinela'&&R.espec()?1-M(.08,.14):1);});
R.on('ferido',(src)=>{if(!src||!src.d||src.dot)return;conta('ferido');carga++;const J=R.jogo;if(R.espec()&&R.esp().id==='gelo'&&J.S.hp<J.D().maxhp*.3&&agora()>zero){zero=agora()+25;J.ring(J.S.pos,6,0xa8ecff,.6);J.ftext(J.S.pos,'ZERO ABSOLUTO!','#a8ecff','crit');for(const q of J.mons||[])if(!q.dead&&Math.hypot(q.pos.x-J.S.pos.x,q.pos.z-J.S.pos.z)<6){q.frozen=Math.max(q.frozen||0,q.d.chefe?1.5:3);q.slow=Math.max(q.slow||0,q.d.chefe?1.5:3);}}});
R.on('abate',m=>{conta('abates');const J=R.jogo;if(m.d&&m.d.chefe)conta('chefes');if(!R.espec())return;const b=R.bonusEsp();if(b.cura)J.S.hp=Math.min(J.D().maxhp,J.S.hp+J.D().maxhp*b.cura);if(R.esp().id==='armadilhas'&&preso(m)&&J.S.cd)for(let i=0;i<J.S.cd.length;i++)J.S.cd[i]=Math.max(0,(J.S.cd[i]||0)-M(1,2));});
// um por quadro: só vê se o herói está parado (Olho de Águia)
R.on('quadro',()=>{const p=R.jogo.S.pos;if(Math.abs(p.x-px)+Math.abs(p.z-pz)>.02){px=p.x;pz=p.z;parado=agora();}});
})(typeof window!=='undefined'?window:globalThis);
