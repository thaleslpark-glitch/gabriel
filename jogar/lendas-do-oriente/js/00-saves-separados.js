// Versão nova e jogo original moram no mesmo endereço: tudo que esta versão grava em 'lendas_*' vai para 'novo:lendas_*'.
// Leitura: usa a chave própria; se ainda não existe, começa pela cópia do original, que nunca é alterada daqui.
(function(){
 const P=Storage.prototype,g=P.getItem,s=P.setItem,r=P.removeItem,FORA='\u0000apagado',meu=(o,k)=>o===window.localStorage&&/^lendas_/.test(k);
 P.getItem=function(k){k=String(k);if(!meu(this,k))return g.call(this,k);const v=g.call(this,'novo:'+k);return v===FORA?null:v===null?g.call(this,k):v;};
 P.setItem=function(k,v){k=String(k);return s.call(this,meu(this,k)?'novo:'+k:k,v);};
 P.removeItem=function(k){k=String(k);return meu(this,k)?s.call(this,'novo:'+k,FORA):r.call(this,k);};
})();
