// Expansão RPG · E0: barramento de ganchos + save versionado. Sem dependência do jogo: roda também no node (tools/teste-rpg.mjs).
(function(g){
const R=g.RPG=g.RPG||{};
R.VERSAO=1;
const ouvintes={},avisou={};
R.on=(ev,fn)=>{(ouvintes[ev]=ouvintes[ev]||[]).push(fn);return R;};
// um sistema com erro não derruba o jogo: avisa uma vez no console e os outros seguem
R.emit=(ev,...a)=>{for(const fn of ouvintes[ev]||[])try{fn(...a);}catch(e){if(!avisou[ev]){avisou[ev]=1;console.warn('RPG: erro no gancho "'+ev+'"',e);}}};
// multiplicador: cada ouvinte devolve um número; valor inválido vale 1
R.mult=(ev,...a)=>{let m=1;for(const fn of ouvintes[ev]||[])try{const v=Number(fn(...a));if(Number.isFinite(v)&&v>=0)m*=v;}catch(e){if(!avisou[ev]){avisou[ev]=1;console.warn('RPG: erro no gancho "'+ev+'"',e);}}return m;};
// ---- teto único de poder: os sistemas SOMAM entre si e o total nunca passa daqui (sobre o herói sem a expansão)
// atributos: parte fixa (vestida) · total: fixa + situação de cada golpe · vida e resiste: o quanto o herói aguenta
R.TETO={atributos:1.30,total:1.40,vida:1.30,resiste:1.35};
R.base={dano:1,vive:1};
// soma os ganhos acima de 1 e multiplica as perdas (resistência do alvo continua valendo inteira)
R.soma=(ev,...a)=>{let g=0,p=1;for(const fn of ouvintes[ev]||[])try{const v=Number(fn(...a));if(Number.isFinite(v)&&v>=0){if(v>1)g+=v-1;else p*=v;}}catch(e){if(!avisou[ev]){avisou[ev]=1;console.warn('RPG: erro no gancho "'+ev+'"',e);}}return(1+g)*p;};
const poder=D=>D.attack*D.aspd*(1+(D.crit||0)*.65),aguenta=D=>D.maxhp/(1-D.armor)/(1-D.evade);
R.derivar=(D,t)=>{const a=Object.assign({},D);R.emit('derivar',D,t);const k=poder(D)/poder(a);if(k>R.TETO.atributos)D.attack=Math.max(a.attack,Math.round(D.attack*R.TETO.atributos/k));
 const v=aguenta(D)/aguenta(a);if(v>R.TETO.vida)D.maxhp=Math.max(a.maxhp,Math.round(D.maxhp*R.TETO.vida/v));R.base={dano:poder(D)/poder(a),vive:aguenta(D)/aguenta(a)};};
// golpe do herói: o que sobra do teto depois dos atributos. Invocações e dano contínuo já usam o ataque com teto
R.dano=(m,o)=>Math.min(R.soma('dano',m,o),R.TETO.total/R.base.dano);
R.recebe=src=>Math.max(1/R.TETO.resiste,R.mult('recebe',src));
const obj=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:{};
const inteiro=v=>Math.max(0,Math.floor(Number(v)||0));
// save antigo (sem o campo) abre vazio; campos desconhecidos e cartas de versões futuras são preservados
R.migrar=bruto=>{
 const s=Object.assign({},obj(bruto));s.v=Math.max(R.VERSAO,inteiro(s.v));
 const c={},b={};
 for(const[k,n]of Object.entries(obj(s.cartas)))if(inteiro(n))c[k]=inteiro(n);
 for(const[k,x]of Object.entries(obj(s.best))){const o=Object.assign({},obj(x));o.k=inteiro(o.k);o.s=inteiro(o.s);o.m=Math.min(3,inteiro(o.m));b[k]=o;}
 s.cartas=c;s.best=b;return s;};
R.salvar=s=>JSON.parse(JSON.stringify(R.migrar(s)));
R.estado=R.migrar(null);R.jogo=null;
// chamado uma vez por entrada no mundo: ctx traz só o que os sistemas usam do motor
R.iniciar=(ctx,salvo)=>{R.jogo=ctx;R.estado=R.migrar(salvo);R.emit('inicio',ctx);return R.estado;};
R.nivel=()=>R.jogo?R.jogo.S.lvl:1;
})(typeof window!=='undefined'?window:globalThis);
