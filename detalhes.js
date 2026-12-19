// Como usar, como funciona e como foi feito. Uma entrada por projeto, com o mesmo id de dados.js.
// teclas: [título, [[teclas separadas por espaço, o que faz], ...]]. git: pasta neste repositório ou endereço completo. soPacote: git é um arquivo pronto, sem o código.
const COM_CLAUDE = 'Foi programado em conversa com o Claude, uma IA: o Thales pede, testa e corrige.';
const VISUAL_FEITO = 'HTML, JavaScript e GLSL, a linguagem que desenha direto na placa de vídeo. É um arquivo só, sem bibliotecas, de 17/12/2026.';
const VISUAL_DENTRO = 'Números como a força dos graves, médios e agudos vão para a placa de vídeo, que desenha cada quadro em cima do anterior. É isso que cria o rastro.';
const VISUAL_REDE = 'O som não sai do computador. Se ficar lento, a resolução cai sozinha.';
const SKILL_PASSOS = n => ['Baixe e copie a pasta para o lugar das skills da sua IA. O caminho está em "Como instalar".', 'Abra uma conversa nova.', n];
window.DETALHES = {
  'prancheta-fc': {
    objetivo: 'Escolha um dos 40 clubes, monte o time e dispute o campeonato e a copa. Você pode só dirigir ou controlar os jogadores em campo.',
    passos: ['Clique em "Começar campanha" e escolha o clube.', 'Em Elenco, clique em dois jogadores para trocá-los. Em Tática, escolha a formação.', 'Clique em JOGAR.', 'Na partida, clique em "🎮 Jogar", embaixo do campo, para controlar os jogadores. Sem isso o time joga sozinho.', 'Seu jogador é o que tem a estrela dourada embaixo.'],
    teclas: [
      ['Com a bola', [['← ↑ ↓ →', 'Corre'], ['X', 'Segurado: disparada. 3 toques rápidos: pedalada, e mais uma a cada toque'], ['S', 'Passe. Segurando, faz a tabela'], ['A', 'Lançamento ou cruzamento'], ['D', 'Chute. Quanto mais segura, mais forte'], ['W', 'Enfiada'], ['C', 'Rabo de vaca'], ['Z', 'Drible conforme a seta'], ['A S', 'Juntos: coca-cola. Com a bola no ar: bicicleta']]],
      ['Sem a bola', [['S', 'Troca para o jogador mais perto da bola'], ['D', 'Desarme em pé'], ['A', 'Carrinho, na direção da seta'], ['X', 'Segurado: disparada']]],
      ['Goleiro com a bola', [['← ↑ ↓ →', 'Giram a mira'], ['A', 'Lançamento longo para um companheiro'], ['C', 'Com a mão, na direção exata'], ['S', 'Saída curta'], ['D', 'Chutão']]],
      ['Falta, pênalti, escanteio e lateral', [['← ↑ ↓ →', 'Miram'], ['D', 'Segure a força e solte: chuta na falta e no pênalti, cruza rasante no escanteio'], ['Z ou C', 'Efeito na falta'], ['A', 'Cruza na falta e no escanteio, joga longe no lateral'], ['S', 'Toca curto']]],
      ['Geral', [['Espaço', 'Pausa a partida e pula o replay'], ['Q', 'Troca de jogador']]]
    ],
    dicas: ['Funciona com controle de videogame: A passa, Y lança, B chuta, X corre.', 'No celular dá para dirigir o time, mas não controlar os jogadores.', 'Se a partida ficar lenta, troque o gráfico para Play 2, Play 1 ou 2D.', 'A campanha fica salva no navegador. Limpar os dados dele apaga a campanha.'],
    funciona: ['A partida é simulada 25 vezes por segundo. Cada jogador decide sozinho com base na posição, na habilidade e no cansaço, e a bola tem peso, quique e atrito.', 'O 3D só desenha o que a simulação calculou. Por isso também dá para ver a mesma partida em 2D.'],
    feito: ['JavaScript puro, com a biblioteca Three.js (r170) para o 3D. Os corpos dos jogadores vieram do MakeHuman, um programa livre.', 'A passada usa capturas de movimento reais da universidade CMU, e o posicionamento foi ajustado com dados de rastreamento de partidas da Metrica Sports.', COM_CLAUDE + ' A primeira versão é de 16/12/2026.']
  },
  'contato-hostil': {
    objetivo: 'Defenda a base Pico-7 dos alienígenas com torretas, tanques e helicópteros.',
    passos: ['Escolha Campanha e a missão 1, "Calibração".', 'Clique em Iniciar missão e feche o guia com Enter.', 'Cumpra os objetivos antes que a base caia abaixo do mínimo da missão. Cada vitória libera a próxima.'],
    teclas: [
      ['Combate', [['Mouse', 'Mira e câmera'], ['Clique_esquerdo', 'Atira'], ['Clique_direito ou E', 'Segure para travar no alvo e solte para lançar o míssil'], ['Q', 'Mira automática do tanque'], ['R', 'Terceira arma'], ['Z', 'Zoom']]],
      ['Movimento', [['W A S D', 'Move'], ['Roda', 'Altitude no helicóptero, zoom nos outros'], ['Espaço', 'Sobe. No tanque, freia'], ['C', 'Desce'], ['Shift', 'Turbo do helicóptero']]],
      ['Comando', [['F', 'Troca de veículo. Os números 1 a 9 vão direto'], ['Tab', 'Painel de veículos'], ['T', 'Tecnologias'], ['B', 'Contrata técnico'], ['V', 'Cabine'], ['L', 'Holofote'], ['H', 'Guia'], ['Esc ou P', 'Pausa']]]
    ],
    dicas: ['São 22 missões, mais 5 de treino contra drones, o modo Arcade de ondas sem fim, o MOBA e o multijogador.', 'Aceita controle de Xbox. Não tem controles para celular.', 'As missões vencidas e os recordes ficam salvos no navegador.'],
    funciona: ['O mundo é 3D. Os caças inimigos atacam, se afastam e voltam; os de terra escolhem alvos e contornam prédios.', 'A física é própria: os tiros caem com a gravidade, a ladeira freia o tanque e uma hélice danificada tira sustentação.', 'No multijogador, os computadores se ligam direto um ao outro. Um servidor público só mostra a lista de salas.'],
    feito: ['JavaScript puro com Three.js (r170). Um arquivo concentra o jogo e outro cuida do multijogador.', 'Céus da Poly Haven, texturas da ambientCG e sons da coleção Sonniss GDC.', COM_CLAUDE + ' As versões publicadas começam em 11/12/2026.']
  },
  'lendas-do-oriente': {
    objetivo: 'Suba de nível, cumpra missões, explore regiões e masmorras e vença os chefes.',
    passos: ['Clique em "Criar novo" e escolha a classe: Guerreiro, Mago, Invocador ou Arqueiro.', 'Escolha aparência, nome e dificuldade, e clique em "Começar a aventura".', 'Na praça, fale com quem tem um "!" amarelo para pegar missões.'],
    teclas: [
      ['Andar e lutar', [['Clique', 'Anda, ataca o monstro ou conversa'], ['← ↑ ↓ →', 'Anda'], ['V', 'Escolhe o alvo mais próximo'], ['A', 'Ataca'], ['1 2 3', 'Habilidades. São 12 atalhos: 1 a 9, 0, - e ='], ['Q', 'Poção de vida'], ['W', 'Poção de mana'], ['Espaço', 'Pula'], ['Z', 'Corre, a partir do nível 30'], ['X', 'Voa, a partir do nível 50']]],
      ['Janelas e câmera', [['Botão_direito', 'Arraste para girar a câmera'], ['Roda', 'Zoom'], ['E', 'Interage'], ['R', 'Volta à cidade com um pergaminho'], ['I', 'Inventário'], ['C', 'Personagem'], ['S', 'Habilidades'], ['M', 'Mapa'], ['O', 'Construir casa'], ['H', 'Ajuda'], ['Esc', 'Menu e salvar']]]
    ],
    dicas: ['Ao morrer você perde 10% do ouro. No modo Hardcore a morte é definitiva.', 'Salva sozinho a cada 20 segundos, no navegador.', 'Feito para teclado e mouse.', 'O modo online está desligado nesta versão: por enquanto se joga sozinho.'],
    funciona: ['Os monstros passeiam, perseguem quem chega perto e voltam para casa se você foge. Os chefes avisam o golpe com círculos no chão.', 'A música e os efeitos são criados na hora pelo navegador, com um estilo por região. Não há arquivos de áudio.'],
    feito: ['JavaScript puro com Three.js (r128), dividido em arquivos numerados por assunto.', 'Personagens e animações da KayKit, de uso livre. A origem dos outros modelos 3D ainda está sendo conferida.', COM_CLAUDE + ' Esta versão começou em 13/12/2026 e junta dois projetos mais antigos.']
  },
  'tita-2045': {
    objetivo: 'Destrua a base inimiga. Perde quem fica sem prédios e sem operários.',
    passos: ['Escolha Humanos ou Robôs, depois a dificuldade, e clique em Jogar.', 'Siga o tutorial: mande os operários coletar e faça mais deles.', 'Construa casas para ter mais gente, depois um quartel, e prepare a defesa.', 'O primeiro ataque pode vir depois de 12 minutos no Fácil, 9 no Normal e 7 no Difícil.'],
    teclas: [
      ['Mouse', [['Esquerdo', 'Seleciona. Arraste para pegar vários'], ['Direito', 'Move, ataca, coleta, constrói ou conserta'], ['Roda', 'Zoom']]],
      ['Geral', [['← ↑ ↓ →', 'Movem a câmera'], ['H', 'Vai ao Centro'], ['.', 'Acha operário parado'], ['Ctrl 1', 'Cria um grupo. Depois, 1 chama o grupo'], ['Espaço', 'Vai ao último aviso'], ['+ ou -', 'Muda a velocidade'], ['F2', 'Pausa'], ['M', 'Som']]],
      ['Construir, com um operário selecionado', [['Q', 'Casa'], ['W', 'Depósito'], ['E', 'Estufa'], ['R', 'Fazenda'], ['T', 'Quartel'], ['Y', 'Muralha'], ['A', 'Campo de tiro'], ['S', 'Garagem'], ['D', 'Laboratório'], ['F', 'Torre'], ['G', 'Centro'], ['Z', 'Fábrica']]],
      ['Com tropas selecionadas', [['A', 'Anda atacando'], ['S', 'Para'], ['P', 'Patrulha']]]
    ],
    dicas: ['Bazuqueiro vence veículos, atirador vence infantaria, batedor vence atirador e canhão derruba prédios.', 'A partida não é salva, e o botão Menu encerra sem perguntar.', 'Precisa de mouse e teclado.'],
    funciona: ['O mapa é sorteado a cada partida. O que você não explorou fica escondido.', 'As unidades calculam o melhor caminho sozinhas. O computador faz operários, pesquisa, avança de era e ataca em ondas.', 'Os sons são criados na hora, sem arquivos.'],
    feito: ['JavaScript puro, em seis arquivos: dados, mapa, regras, inteligência, desenho e interface. Nenhuma biblioteca.', 'Inspirado em Outlive e Age of Empires.', COM_CLAUDE + ' Feito em 17/12/2026, com um teste automático em que o computador joga contra si mesmo.'],
    git: 'jogar/tita-2045'
  },
  'frente-de-batalha': {
    objetivo: 'Construa quartéis que geram tropas e derrube o castelo inimigo antes que derrubem o seu.',
    passos: ['Escolha Fácil, Normal ou Difícil. Você começa com 150 de ouro e ganha 3 por segundo.', 'Arraste uma carta até a grade azul, ou toque na carta e depois na casa.', 'As tropas saem, andam e lutam sozinhas.', 'Toque numa construção para melhorar ou vender.'],
    dicas: ['Compre o Tesouro cedo: ele dá mais 1 de ouro por segundo.', 'Arqueiro vence Grifo, Mago vence Golem, Grifo vence Mago e Clérigo, Golem derruba construções.', 'Funciona com mouse ou toque. Não tem som e não salva.'],
    funciona: ['O computador olha suas tropas e prefere construir o que combate o que você tem.', 'No Difícil ele ganha 30% mais ouro e decide mais rápido. No Fácil, ganha 25% menos.'],
    feito: ['HTML e JavaScript em um arquivo só, sem bibliotecas.', 'Inspirado em Castle Fight.', COM_CLAUDE + ' Feito em 15/12/2026.'],
    git: 'jogar/frente-de-batalha'
  },
  'apostas-focadas': {
    passos: ['Toque em "Ver com jogos de exemplo" para conhecer sem chave.', 'Para jogos reais, abra "Buscar odds e escolher campeonatos" e cole a chave gratuita da The Odds API.', 'Escolha a casa, o período e os campeonatos, e toque em "Buscar odds".', 'Em "Combos do dia", veja as sugestões. "Levar para Meu combo" deixa você montar e corrigir a odd.'],
    dicas: ['Cada campeonato gasta até 2 créditos da cota grátis.', 'O app não faz apostas.'],
    funciona: ['A odd de cada casa já vem com o lucro dela embutido. O app tira esse lucro e usa o valor do meio entre as casas como a chance real.', 'Depois testa combinações de 1 a 10 jogos e mostra a mais provável para cada prêmio. Só usa jogos com odds de 3 casas ou mais.', 'A chave, as odds e o combo ficam no seu navegador. A chave só vai para a The Odds API.'],
    feito: ['HTML, CSS e JavaScript puro: um arquivo faz as contas e outro monta a tela.', COM_CLAUDE + ' Feito em 19/12/2026.'],
    git: 'jogar/apostas-focadas'
  },
  'apostas-inteligentes': {
    passos: ['Entre com um nome e a chave, ou toque em "Só ver a demonstração".', 'Toque em "Dados reais" para buscar as odds. Isso gasta créditos da cota.', '"Atualizar (grátis)" refaz a tela com o que já foi baixado.', 'Passeie pelas abas, como Top geral, Favoritos, Ao vivo, Com valor e Histórico. O "+" põe o palpite no Bilhete.'],
    dicas: ['Na escolha de conexão, prefira "Só direta": assim a chave não passa por terceiros.', 'O app não faz apostas.'],
    funciona: ['Ele tira a margem das casas, faz a média e chega à chance de cada resultado. Um modelo estatístico estima os gols e calcula os outros mercados.', '"Com valor" aparece quando a melhor odd paga mais do que a chance calculada sugere.', 'A chave, as odds e os palpites ficam guardados no navegador.'],
    feito: ['Uma página em JavaScript puro que pode ser instalada como aplicativo. Cobre 15 campeonatos.', 'As nove versões publicadas são de 29/11/2026.']
  },
  'apostas-gerais': {
    passos: ['Use como o Apostas Inteligentes: nome, chave e "Dados reais".', 'Procure um time, jogo ou liga na busca.', 'Use "Acompanhar" para marcar um jogo e "Ligar tempo real" para atualizar sozinho.'],
    dicas: ['O "Modo econômico" impede que o app gaste créditos sozinho.', 'O tempo real para depois de 3 horas ou quando restam menos de 15 créditos.'],
    funciona: ['Faz a mesma conta do Apostas Inteligentes, com 55 ligas e 16 tipos de aposta.', 'Os dados dele ficam no navegador, separados dos do outro app.'],
    feito: ['Uma página em JavaScript puro, dentro do repositório do Apostas Inteligentes. Feita em 29/11/2026.'],
    git: 'https://github.com/thaleslpark-glitch/apostas-inteligentes/tree/main/gerais'
  },
  'pc-saude': {
    passos: ['Clique no botão redondo para abrir o painel. Arraste para mudar de lugar.', 'O botão direito abre o menu.', 'Use "Limpeza rápida" no dia a dia e "Relatório de saúde" para ver a nota do PC.', '"Limpeza profunda" pede permissão de administrador.'],
    dicas: ['A primeira abertura limpa sozinha e esvazia a Lixeira. Salve antes o que quiser de lá.'],
    funciona: ['O botão mostra o uso de memória e processador. A limpeza apaga temporários e caches com mais de 1 hora e pula os navegadores abertos.', 'A nota começa em 100 e perde pontos por problema encontrado. Os relatórios ficam guardados no próprio PC.'],
    feito: ['PowerShell, a linguagem de comandos do Windows, em um arquivo de cerca de 1.400 linhas. Versão de 17/12/2026.'],
    git: 'codigo/pc-saude'
  },
  'barra-thales': {
    passos: ['Abra BarraThales.exe.', 'Encoste o mouse na faixa verde no topo da tela.', 'Clique no que quiser. Anúncios, VPN e Turbo não dependem de outros programas do Thales.', 'O botão direito esconde por 1 hora, fixa a barra ou fecha.'],
    dicas: ['Saúde precisa do PC Saúde. Destravar e Memória precisam do Limpeza 1.0, que ainda não tem download. Música e Lote precisam do Tudo em Um.'],
    funciona: ['É um lançador: abre o programa pedido. Se faltar algo, alguns botões oferecem instalar, sempre perguntando antes.', 'Sai da frente quando há algo em tela cheia.'],
    feito: ['C# com as janelas do próprio Windows, em um arquivo de 462 linhas. Versão de 17/12/2026.'],
    git: 'baixar/barra-thales.zip', soPacote: 1
  },
  'limpeza': {
    passos: ['Ainda não dá para baixar. Na aba Início, "Fazer tudo seguro" cuida do básico, e "Voltar ao normal" fica no topo.'],
    funciona: ['Congela programas pesados que estão parados, libera memória e limpa arquivos, mostrando o tamanho e perguntando antes.', 'As sobras de programas desinstalados ficam 7 dias numa lixeira própria e podem ser restauradas.'],
    feito: ['C# para Windows, com 21 arquivos e cerca de 4.500 linhas. Começou em 16/12/2026 e chegou à versão 1.0 em 19/12/2026, com 99 testes automáticos.'],
    semGit: 'O código ainda não está no GitHub.'
  },
  'comparar-playlist': {
    passos: ['Exporte a playlist em CSV pelo Exportify.', 'Arraste o CSV para cima de comparar.bat.', 'Digite a pasta das suas músicas.', 'Abra o relatório, que aparece ao lado do CSV.'],
    dicas: ['Arquivos com mais de 15 minutos e nomes com "mashup" ou "DJ set" são ignorados.'],
    funciona: ['Compara artista, título e versão, e separa em quatro grupos: já tem, outra versão, talvez e falta.', 'Para o que falta, cria links de busca no Beatport, Bandcamp e Traxsource. Não baixa, não apaga e não envia nada.'],
    feito: ['Python, só com o que já vem nele, em cerca de 660 linhas. Versão de 14/12/2026.'],
    git: 'codigo/comparar-playlist'
  },
  'foco-arranjo': {
    passos: ['Depois de instalar, abra o Ableton Live e o FocoArranjo.ahk.', 'Use os atalhos abaixo dentro do Live.'],
    teclas: [['Atalhos', [['Ctrl Alt F', 'Esconde os painéis. De novo, traz de volta'], ['Ctrl Alt Shift F', 'O mesmo, e também alterna a tela cheia']]]],
    funciona: ['Guarda quais painéis estavam abertos, esconde todos e depois restaura como estavam. Não mexe nas músicas.', 'As duas partes conversam só dentro do PC.'],
    feito: ['Um script em Python dentro do Ableton e outro em AutoHotkey para o atalho. Versão de 29/11/2026.'],
    git: 'codigo/foco-arranjo'
  },
  'alien-extensao': {
    passos: ['Abra uma música no YouTube, YouTube Music, SoundCloud, Spotify, Bandcamp ou Deezer e dê play.', 'Nessa mesma aba, clique no alien na barra do Chrome.'],
    teclas: [['Na janela do visual', [['Espaço', 'Toca ou pausa'], ['← ou →', 'Muda de música'], ['N', 'Troca o visual'], ['F', 'Tela cheia']]], ['No Chrome', [['Alt Shift V', 'Abre o visual']]]],
    dicas: ['Não grava vídeo. Para isso use o site do alien·studio.'],
    funciona: ['A extensão ouve só a aba em que você clicou, desenha a imagem no ritmo e devolve o som para as caixas.', 'As permissões servem para ouvir essa aba, ler o título da música e apertar os botões do player. O som é analisado no computador.'],
    feito: ['JavaScript e GLSL, com 42 cenas do alien·studio. Versão 1.1.0, de 19/12/2026.', 'As cenas foram escritas com o ChatGPT e o Claude.'],
    git: 'https://github.com/thaleslpark-glitch/alien-studio'
  },
  'alien-studio': {
    passos: ['Solte um arquivo de música na página. Ela acha o ritmo e as partes e monta as cenas.', 'Ajuste o que quiser e exporte em MP4, WebM ou imagem. O vídeo vai de 720p a 4K.', 'Para usar um link, cole, clique em Tocar e depois em "Ouvir esta janela", compartilhando o áudio da aba.'],
    teclas: [
      ['Com arquivo', [['Espaço', 'Toca ou pausa'], ['N', 'Troca o visual'], ['V', 'Varia a cena'], ['C', 'Corta'], ['Del', 'Junta à parte anterior'], ['← ou →', 'Um compasso'], ['E', 'Exporta'], ['Ctrl Z', 'Desfaz'], ['F', 'Tela cheia']]],
      ['Ao vivo', [['N', 'Outro visual'], ['T', 'Marque o ritmo com 4 toques ou mais'], ['R', 'Grava ou para'], ['P', 'Editor de visuais'], ['F', 'Tela cheia']]]
    ],
    dicas: ['Para o vídeo ao vivo sair com som, use "Ouvir esta janela" antes de gravar.', 'Spotify sem login toca só 30 segundos.'],
    funciona: ['O som é dividido em cinco faixas, do grave ao agudo, que comandam a imagem. A placa de vídeo desenha as cenas.', 'Na exportação, o vídeo é montado quadro a quadro dentro do navegador.', 'Instalado, é o mesmo site em janela própria, e abre até sem internet.'],
    feito: ['HTML, JavaScript e GLSL, sem bibliotecas. Até a montagem do arquivo de vídeo foi escrita no projeto.', 'São 44 arquivos de cena, quase todos escritos com o ChatGPT. O Claude participou de todas as versões publicadas, a partir de 18/12/2026.']
  },
  'tudo-em-um': {
    passos: ['Ainda não dá para baixar.'],
    teclas: [['Atalhos', [['Alt Shift D', 'Abre a central'], ['Alt Shift S', 'Congela as outras abas'], ['Alt Shift A', 'Modo Ableton']]]],
    funciona: ['A extensão passa a tarefa a um ajudante no PC, que organiza e converte o áudio e mede o ritmo e o tom das músicas.', 'Também congela abas paradas para aliviar a memória, sem recarregá-las.'],
    feito: ['JavaScript na extensão, com PowerShell, C# e Python no ajudante.'],
    semGit: 'O código ainda não está no GitHub.'
  },
  'calccorrida': {
    passos: ['Defina o mínimo por quilômetro e por hora, e os custos do carro.', 'Toque em "INICIAR LEITURA" e aceite a captura de tela.', 'Abra o Uber ou o 99. Quando chegar uma oferta, o cartão colorido aparece por cima.', 'Toque em "PARAR" quando terminar.'],
    dicas: ['Verde: bate os dois mínimos. Amarelo: só um. Vermelho: nenhum, ou não paga o custo.', 'Ele não aceita corridas sozinho.'],
    funciona: ['Lê o valor, os quilômetros e os minutos na tela, desconta combustível e outros custos e compara com os seus mínimos.', 'A leitura é feita no próprio celular. A imagem é descartada; ficam guardadas as últimas 60 ofertas.'],
    feito: ['Java para Android, com o leitor de texto ML Kit, do Google. Versão 1.0, de 30/11/2026.'],
    git: 'baixar/CalcCorrida-Lite.apk', soPacote: 1
  },
  'visual-ao-vivo': {
    passos: ['Escolha o som: do PC, do microfone, de um arquivo ou a demo.', 'Para o som do PC, compartilhe a tela inteira e marque o áudio do sistema.', 'Arraste imagens ou vídeos para a página e eles entram no visual.'],
    teclas: [['Atalhos', [['M', 'Menu'], ['← ou →', 'Visual anterior ou próximo'], ['1 2 3', 'Vai direto a um visual, até o 9'], ['A', 'Troca automática'], ['G', 'Muda a família'], ['W', 'Câmera'], ['S', 'Próxima imagem'], ['F', 'Tela cheia'], ['H', 'Ajuda']]]],
    funciona: ['Escuta o som cerca de 100 vezes por segundo, estima o ritmo e troca o visual na virada da música. São 17 visuais em 5 famílias.', VISUAL_DENTRO, VISUAL_REDE],
    feito: [VISUAL_FEITO], git: 'jogar/visual-04-ao-vivo'
  },
  'modo-historia': {
    passos: ['Clique em Começar.', 'Ligue as camadas uma a uma. Cada uma entra no próximo compasso.', 'Ou clique em "Contar a história" e assista: ela monta tudo sozinha.', 'Escolha o estilo, o tom, a forma e as cores.'],
    teclas: [['Camadas', [['1', 'Pad'], ['2', 'Drone'], ['3', 'Efeitos'], ['4', 'Bumbo'], ['5', 'Chimbal'], ['6', 'Caixa'], ['7', 'Percussão'], ['8', 'Baixo'], ['9', 'Acordes'], ['0', 'Arpejo'], ['-', 'Solo']]], ['Geral', [['S', 'Conta a história'], ['Espaço', 'Para tudo'], ['F', 'Tela cheia'], ['H', 'Ajuda']]]],
    dicas: ['Ele cria a própria música. Não aceita arquivo de fora.', 'Aceita controlador MIDI.'],
    funciona: ['Cada nota dispara o som e a imagem juntos. A história completa dura cerca de 90 compassos.', VISUAL_REDE],
    feito: [VISUAL_FEITO], git: 'jogar/visual-05-historia'
  },
  'visual-glitch': {
    passos: ['Use a demo ou escolha uma música. Se tiver as partes separadas (bumbo, baixo, agudos, solo), escolha também.', 'Confira o papel de cada arquivo e clique em "Analisar e tocar".'],
    teclas: [['Atalhos', [['Q', 'Introdução'], ['W', 'Subida'], ['E', 'Drop'], ['R', 'Parte calma'], ['T', 'Volta ao automático'], ['K', 'Modo kitsch'], ['← ou →', 'Volta ou avança 10 segundos'], ['Espaço', 'Toca ou pausa'], ['F', 'Tela cheia']]]],
    funciona: ['O bumbo separa as cores, o baixo quebra a imagem em blocos, os médios embaralham e os agudos fazem linhas e estática.', VISUAL_REDE],
    feito: [VISUAL_FEITO], git: 'jogar/visual-03-glitch'
  },
  'primeiros-visuais': {
    passos: ['No primeiro, abra ou arraste uma música, use o microfone ou a demo sem som.', 'No segundo, escolha a música e, se tiver, as partes separadas, e clique em "Analisar e tocar".'],
    teclas: [['Nos dois', [['1 2 3 4', 'Cena'], ['P', 'Cores'], ['A', 'Automático'], ['↑ ou ↓', 'Rastro'], ['Espaço', 'Toca ou pausa'], ['F', 'Tela cheia'], ['H', 'Ajuda']]], ['Só no primeiro', [['K', 'Fatias do caleidoscópio'], ['← ou →', 'Velocidade']]], ['Só no segundo', [['D', 'Marca o começo do compasso'], ['← ou →', 'Volta ou avança 10 segundos']]]],
    funciona: ['O primeiro reage ao som na hora. O segundo analisa a música inteira antes de tocar.', VISUAL_DENTRO, VISUAL_REDE],
    feito: [VISUAL_FEITO], git: 'jogar/visual-02'
  },
  'skill-conferir': {
    passos: SKILL_PASSOS('Faça um pedido com várias partes, ou escreva "conferir" ou "faltou algo?".'),
    funciona: ['A IA separa o pedido em itens, acompanha cada um e termina com uma tabela do que foi feito, do que ficou pela metade e do que travou.'],
    feito: ['Um arquivo de texto com instruções, de 04/12/2026.'], git: 'codigo/skill-conferir-pedido'
  },
  'skill-dsp': {
    passos: SKILL_PASSOS('Peça, por exemplo: "crie um filtro passa-baixa com ressonância em JavaScript".'),
    funciona: ['É um guia que a IA consulta antes de programar osciladores, filtros e atrasos, para plugins em JUCE ou para o navegador.'],
    feito: ['Um arquivo principal e 8 textos de referência, de 06/12/2026.'], git: 'codigo/skill-dsp-synth'
  },
  'skill-espectro': {
    passos: SKILL_PASSOS('Peça, por exemplo: "compare o espectro destas duas músicas".'),
    dicas: ['A comparação usa Python com numpy, scipy, matplotlib e soundfile.'],
    funciona: ['Ensina a IA a medir a força de cada faixa do som. Traz um programa que compara dois áudios e salva o resultado em imagem.'],
    feito: ['Um arquivo principal e 7 de apoio, de 06/12/2026.'], git: 'codigo/skill-espectro-audio'
  }
};
