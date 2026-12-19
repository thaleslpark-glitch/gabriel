// "Qual escolher?": um comparativo por categoria. Carregar depois de app.js.
// colunas: ids de dados.js. Se um projeto não estiver no site, a coluna dele some sozinha.
window.COMPARACOES = {
  apostas: {
    titulo: 'Qual dos três usar?',
    texto: ['Os três são só de futebol e usam a mesma chave gratuita. O que muda é a pergunta que cada um responde.'],
    colunas: ['apostas-inteligentes', 'apostas-gerais', 'apostas-focadas'],
    linhas: [
      ['Responde a', 'Qual é o melhor palpite de hoje nos campeonatos grandes?', 'O que dá para apostar neste jogo ou nesta liga específica?', 'Quantos jogos juntar, e quais, para chegar a certo prêmio?'],
      ['Melhor para', 'Quem está começando e quer uma lista curta e pronta', 'Quem já sabe o jogo que quer, segue ligas menores ou busca um tipo de aposta diferente', 'Quem quer fazer uma múltipla sabendo a chance real de bater'],
      ['Campeonatos', '15: Brasileirão A e B, Libertadores, Champions e os principais da Europa', '55: os mesmos e mais copas, segundas divisões, seleções, Ásia e outros', 'Os mesmos 15 do Apostas Inteligentes'],
      ['Tipos de aposta', '6: favorito vence, mais de 1,5 gol, mais de 2,5 gols, dupla chance, ambas marcam, e favorito com mais de 2,5 gols', '16: os mesmos e mais empate anula, vencer por 2 ou mais, vencer sem levar gol, menos gols, gol no 1º tempo e outros', 'Combos de 1 a 10 jogos'],
      ['Gasto da cota grátis', 'Cerca de 30 créditos para atualizar as 15 ligas', 'Cerca de 2 por liga marcada. Com todas, passaria de 100: marque só as que interessam', 'Até 30 créditos. Aproveita as odds que o Apostas Inteligentes já baixou no mesmo navegador'],
      ['Não serve para', 'Ligas pequenas e apostas fora do comum', 'Escanteios, cartões e jogadores', 'Escolher um jogo só com muitos detalhes']
    ],
    exemplos: [
      ['"Quero um palpite para hoje e não conheço os times."', 'apostas-inteligentes', 'Veja a aba Top geral.'],
      ['"Vou ver um jogo da segunda divisão da Itália. Vale apostar em poucos gols?"', 'apostas-gerais', 'Procure o time e abra o jogo.'],
      ['"Quero que R$ 10 virem R$ 50. Faço dois jogos ou seis?"', 'apostas-focadas', 'Ele compara os tamanhos de combo e mostra a chance de cada um.']
    ],
    palavras: [
      ['Odd', 'Quanto a casa paga. Odd 2,00 devolve R$ 20 para cada R$ 10 apostados, se você acertar.'],
      ['Margem', 'O lucro da casa, escondido dentro da odd. Por causa dela, a odd paga menos do que a chance real pediria.'],
      ['Aposta com valor', 'Quando uma casa paga mais do que a chance calculada pede. Não quer dizer que vai bater: quer dizer que o preço está bom.'],
      ['Múltipla, ou combo', 'Vários palpites juntos. As odds se multiplicam, mas basta errar um para perder tudo.']
    ],
    nota: 'Nenhum dos três prevê o futuro. A conta parte das odds das próprias casas, e o lucro no longo prazo não está provado. Comece pelo modo de demonstração, sem dinheiro.'
  },
  jogos: {
    titulo: 'Qual jogo combina com você?',
    texto: ['Todos são grátis e abrem no navegador.'],
    colunas: ['prancheta-fc', 'contato-hostil', 'lendas-do-oriente', 'castelos-do-oriente', 'tita-2045', 'frente-de-batalha'],
    linhas: [
      ['Se você gosta de', 'Futebol: montar o time ou jogar a partida', 'Tiro, tanques e helicópteros', 'Aventura longa, com níveis, missões e chefes', 'Batalha de cartas', 'Estratégia: base, recursos e exército', 'Estratégia rápida e simples'],
      ['Salva o progresso', 'Sim, no navegador', 'Sim, no navegador', 'Sim, no navegador', 'Sim, no navegador', 'Não', 'Não'],
      ['Pede do PC', 'Médio. Dá para baixar o gráfico', 'Placa de vídeo', 'Placa de vídeo. É o mais pesado', 'Pouco', 'Pouco', 'Pouco'],
      ['No celular', 'Só para dirigir o time', 'Não', 'Não', 'Não conferido', 'Não', 'Sim, com toque']
    ],
    nota: 'O progresso fica guardado naquele navegador. Trocar de computador ou limpar os dados apaga o jogo salvo.'
  },
  pc: {
    titulo: 'Qual programa resolve o seu problema?',
    exemplos: [
      ['"Meu PC está lento."', 'pc-saude', 'Mostra o uso da memória e limpa arquivos temporários.'],
      ['"Quero atalhos na borda da tela."', 'barra-thales', 'Só faz sentido depois do PC Saúde, porque abre as ferramentas dele.'],
      ['"Quero desinstalar programas e achar o que ocupa o disco."', 'limpeza', 'Ainda sem download. Vai mais fundo que o PC Saúde.'],
      ['"Quais músicas da minha playlist eu ainda não tenho?"', 'comparar-playlist', 'Não baixa música: mostra o que falta e onde comprar.'],
      ['"Uso o Ableton Live 12 e quero a tela livre."', 'foco-arranjo', 'Sem o Ableton, ele não serve para nada.']
    ]
  },
  kits: {
    titulo: 'Qual a diferença entre os dois?',
    texto: ['O alien·studio faz imagem: transforma uma música em vídeo. O Tudo em Um cuida do arquivo: organiza, converte e mede o ritmo e o tom. Só o primeiro já pode ser usado.', 'A extensão alien·studio para Chrome, em Extensões, mostra as imagens enquanto a música toca numa aba, mas não grava. Para gravar o vídeo, use o site.']
  },
  visuais: {
    titulo: 'Qual visual abrir?',
    exemplos: [
      ['"Vou tocar e quero imagem reagindo na hora."', 'visual-ao-vivo', 'Tem 17 visuais e troca sozinho na virada da música.'],
      ['"Só quero assistir, sem preparar nada."', 'modo-historia', 'Ele cria a própria música. Não aceita a sua.'],
      ['"Quero cara de imagem quebrada na minha música."', 'visual-glitch', 'Aceita arquivo e tem uma demo pronta.'],
      ['"Quero ver como começou."', 'primeiros-visuais', 'São os testes mais antigos e mais simples.']
    ],
    nota: 'Todos têm luz piscando. Não abra perto de quem tem epilepsia sensível à luz. Quer gravar um vídeo? Use o alien·studio, em Kits completos.'
  },
  skills: {
    titulo: 'Para que serve uma skill?',
    texto: ['Skill não é um programa. É um texto que a sua IA lê antes de trabalhar, para errar menos. Sem uma IA como o Antigravity ou o Claude, ela não faz nada.'],
    exemplos: [
      ['"Peço cinco coisas e a IA esquece duas."', 'skill-conferir', 'Serve para qualquer pessoa. Comece por ela.'],
      ['"Quero programar um sintetizador ou efeito."', 'skill-dsp', 'Só para quem vai criar plugins de áudio.'],
      ['"Quero comparar o som de duas músicas."', 'skill-espectro', 'Para produção musical. Usa Python.']
    ]
  }
};

(() => {
  const proj = id => window.PROJETOS.find(p => p.id === id);
  const link = id => `<a href="#p-${id}">${esc(proj(id).nome)}</a>`;
  for (const [cat, c] of Object.entries(window.COMPARACOES)) {
    const sec = document.getElementById('c-' + cat);
    if (!sec) continue;
    const cols = (c.colunas || []).map((id, i) => [id, i + 1]).filter(([id]) => proj(id));
    const ex = (c.exemplos || []).filter(e => proj(e[1]));
    const tabela = cols.length ? `<div class="rolar" tabindex="0" role="region" aria-label="${esc(c.titulo)}"><table>
      <thead><tr><td></td>${cols.map(([id]) => `<th scope="col">${link(id)}</th>`).join('')}</tr></thead>
      <tbody>${c.linhas.map(l => `<tr><th scope="row">${esc(l[0])}</th>${cols.map(([id, i]) => `<td data-col="${esc(proj(id).nome)}">${esc(l[i])}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : '';
    sec.querySelector('.sobre').insertAdjacentHTML('afterend', `<details class="comparar"${cat === 'apostas' ? ' open' : ''}><summary>${esc(c.titulo)}</summary>
      ${(c.texto || []).map(t => `<p>${esc(t)}</p>`).join('')}${tabela}
      ${ex.length ? `${cols.length ? '<h4>Exemplos</h4>' : ''}<ul class="casos">${ex.map(([q, id, r]) => `<li>${esc(q)}<br>Use o ${link(id)}. ${esc(r)}</li>`).join('')}</ul>` : ''}
      ${c.palavras ? `<h4>Palavras que aparecem nos apps</h4><dl>${c.palavras.map(([t, d]) => `<dt>${esc(t)}</dt><dd>${esc(d)}</dd>`).join('')}</dl>` : ''}
      ${c.nota ? `<p class="atencao">${esc(c.nota)}</p>` : ''}</details>`);
  }
})();
