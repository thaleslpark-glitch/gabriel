// Para acrescentar um projeto: copie um bloco, troque os textos e ponha a imagem em capas/<id>.webp.
// "pedido" é o que vai para o Antigravity. {SITE} vira o endereço deste site.
window.CATEGORIAS = [
  { id: 'apostas', nome: 'Apostas', texto: 'Só para maiores de 18. Nenhum app garante resultado.' },
  { id: 'jogos', nome: 'Jogos', texto: 'Rodam no navegador. Os 3D pedem placa de vídeo.' },
  { id: 'pc', nome: 'Programas para PC', curto: 'PC', texto: 'Para Windows. Ele pode mostrar um aviso na primeira vez.' },
  { id: 'kits', nome: 'Extensões do Chrome', curto: 'Extensões', texto: 'Duas delas também têm programa para PC.' },
  { id: 'celular', nome: 'Celular', texto: 'Para Android.' },
  { id: 'web', nome: 'Apps no navegador', curto: 'Apps', texto: 'Abrem direto no navegador, sem instalar.' },
  { id: 'skills', nome: 'Agentes e skills de IA', curto: 'IA', texto: 'Agentes trabalham sozinhos pelo WhatsApp; skills ensinam uma IA a fazer um trabalho.' }
];

// Os 4 humores do topo: cada projeto entra em um deles.
window.HUMORES = [
  { id: 'apostar', nome: 'Quero apostar', texto: 'Chances, odds e palpites no papel. Só para maiores de 18.', ids: ['apostas-focadas', 'apostas-inteligentes', 'apostas-gerais'] },
  { id: 'jogar', nome: 'Quero jogar', texto: 'Futebol, RPG, estratégia e cartas. Abrem no navegador.', ids: ['prancheta-fc', 'contato-hostil', 'lendas-do-oriente', 'castelos-do-oriente', 'tita-2045', 'frente-de-batalha'] },
  { id: 'estudar', nome: 'Quero estudar', texto: 'IA, skills, o PC em dia e ferramentas de trabalho. Veja também o Aprender do zero.', ids: ['crazy-agent', 'skill-conferir', 'pc-saude', 'barra-thales', 'limpeza', 'turbo-chrome', 'calccorrida'] },
  { id: 'musica', nome: 'Quero criar música', texto: 'Ableton, BPM e tom, playlists, visualizer e IA para som.', ids: ['estudio-gabriel', 'foco-arranjo', 'tudo-em-um', 'alien-studio', 'comparar-playlist', 'montar-playlists', 'skill-dsp', 'skill-espectro'] }
];

window.PROJETOS = [
  {
    id: 'estudio-gabriel', cat: 'web', nome: 'Estúdio do Gabriel', estado: 'Em teste',
    resumo: 'Estúdio de música no navegador: Session e Arrangement, sons de rock, pop, hip-hop, funk e rap, e arraste seus áudios e MIDIs.',
    abrir: 'jogar/estudio-gabriel/', busca: 'daw musica beat ableton session arrangement sample midi',
    precisa: 'Navegador no computador (Chrome ou Edge). Fones ou caixas de som.',
    manual: ['Abra o estúdio e escolha um estilo na lista da esquerda.', 'Arraste um loop para um quadrinho do Session e clique nele para tocar.', 'Na aba Arrangement, arraste os clipes para a linha do tempo e puxe a borda para repetir.', 'Dois cliques num clipe MIDI abrem o editor de notas.', 'Arraste da pasta do PC um WAV, MP3 ou MIDI para dentro da janela.', 'Exportar WAV salva a música do Arrangement.'],
    atencao: 'O projeto fica salvo neste navegador. Áudios importados precisam ser arrastados de novo depois de fechar.'
  },
  {
    id: 'apostas-focadas', cat: 'apostas', nome: 'Apostas Focadas', estado: 'Em teste', capa: 1,
    resumo: 'Mostra 5 apostas prontas do dia, começando pelas de 80% de chance ou mais, e monta combos de até 10 jogos.',
    abrir: 'jogar/apostas-focadas/', busca: 'odds futebol combo multipla',
    precisa: 'Navegador e uma chave gratuita da The Odds API (the-odds-api.com).',
    manual: ['Abra o app.', 'Sem chave, veja o exemplo com jogos inventados.', 'Para os jogos de verdade, crie a chave gratuita e cole na tela inicial.', 'Toque em buscar. Cada busca gasta parte da cota grátis do mês.'],
    atencao: 'Quanto mais jogos no combo, mais a margem da casa pesa. O app mostra essa perda.'
  },
  {
    id: 'apostas-inteligentes', cat: 'apostas', nome: 'Apostas Inteligentes', estado: 'Pronto', capa: 1,
    resumo: 'Modo estudo: mostra a chance de cada resultado em 15 campeonatos e deixa testar palpites no papel, sem dinheiro.',
    abrir: 'https://thaleslpark-glitch.github.io/apostas-inteligentes/', repo: 'apostas-inteligentes', roda: 'servidor', busca: 'odds futebol',
    precisa: 'Navegador e uma chave gratuita da The Odds API.',
    manual: ['Abra o app e escreva um nome qualquer.', 'Cole a chave.', 'No celular, use o menu do navegador e escolha "Adicionar à tela inicial".'],
    atencao: 'No teste do próprio app com jogos antigos, nenhuma regra de palpite provou dar lucro.'
  },
  {
    id: 'apostas-gerais', cat: 'apostas', nome: 'Apostas Gerais', estado: 'Pronto', capa: 1,
    resumo: 'Pesquisa um jogo ou time específico: 55 campeonatos e 16 tipos de aposta.',
    abrir: 'https://thaleslpark-glitch.github.io/apostas-inteligentes/gerais/', busca: 'odds futebol ligas mercados',
    precisa: 'Navegador e a chave gratuita da The Odds API.',
    manual: ['Abra o app, escreva um nome e cole a chave.'],
    atencao: 'Mora no mesmo repositório do Apostas Inteligentes: as versões antigas estão lá.'
  },
  {
    id: 'prancheta-fc', cat: 'jogos', nome: 'Prancheta FC', estado: 'Pronto', capa: 1,
    resumo: 'Futebol: monte o time, arme a tática e jogue a partida em 3D.',
    abrir: 'https://thaleslpark-glitch.github.io/prancheta-fc/', repo: 'prancheta-fc', roda: 'abrir', busca: 'futebol tecnico 3d',
    precisa: 'Navegador atualizado. Teclado ajuda na partida.',
    manual: ['Clique em Abrir.', 'As instruções completas estão na primeira tela.']
  },
  {
    id: 'contato-hostil', cat: 'jogos', nome: 'Contato Hostil', estado: 'Pronto', capa: 0,
    resumo: 'Ação em 3D: defenda a base dos alienígenas com tanques e helicópteros.',
    abrir: 'https://thaleslpark-glitch.github.io/contato-hostil-jogo/', repo: 'contato-hostil-jogo', roda: 'servidor', busca: 'tiro alien 3d',
    precisa: 'PC com placa de vídeo, teclado e mouse.',
    manual: ['Clique em Abrir e espere carregar.', 'Se travar, feche outras abas.']
  },
  {
    id: 'lendas-do-oriente', cat: 'jogos', nome: 'Lendas do Oriente', estado: 'Em obra', capa: 1,
    resumo: 'RPG em 3D num mundo oriental, com classes, missões e chefes.',
    abrir: 'jogar/lendas-do-oriente/', repo: 'lendas-oriente-rework', roda: 'servidor', busca: 'mmorpg rpg 3d',
    precisa: 'PC com placa de vídeo. É o mais pesado da lista.',
    manual: ['Clique em Abrir e espere: a versão nova tem uns 90 MB na primeira vez.', 'Voo com mergulho: aperte uma habilidade voando para descer golpeando.'],
    atencao: 'Está mudando quase todo dia. Progresso salvo pode se perder entre versões.'
  },
  {
    id: 'castelos-do-oriente', cat: 'jogos', nome: 'Castelos do Oriente', estado: 'Em obra', capa: 0,
    resumo: 'Cartas e três pistas: ponha tropas com mana e derrube o castelo inimigo.',
    abrir: 'jogar/castelos-do-oriente/', busca: 'cartas pistas estrategia castelo',
    precisa: 'Navegador. Mouse ou toque.',
    manual: ['Clique em Abrir e espere: são uns 9 MB na primeira vez.'],
    atencao: 'Versão v53.1, mudando com frequência.'
  },
  {
    id: 'tita-2045', cat: 'jogos', nome: 'Titã 2045', estado: 'Protótipo', capa: 1,
    resumo: 'Estratégia: colete recursos, erga a base e vença o computador.',
    abrir: 'jogar/tita-2045/', zip: 'tita-2045.zip', busca: 'estrategia rts',
    precisa: 'Navegador, com mouse e teclado ou toque.',
    manual: ['Para jogar sem internet, baixe o zip e extraia.', 'Dê dois cliques em index.html.'],
    pedido: 'Depois de extrair, abra o arquivo index.html no meu navegador.'
  },
  {
    id: 'frente-de-batalha', cat: 'jogos', nome: 'Frente de Batalha', estado: 'Parado', capa: 1,
    resumo: 'Construa quartéis que geram tropas e derrube o castelo inimigo.',
    abrir: 'jogar/frente-de-batalha/', zip: 'frente-de-batalha.zip', busca: 'defesa torre',
    precisa: 'Navegador.',
    manual: ['Para jogar sem internet, baixe o zip e extraia.', 'Dê dois cliques em index.html.'],
    pedido: 'Depois de extrair, abra o arquivo index.html no meu navegador.'
  },
  {
    id: 'pc-saude', cat: 'pc', nome: 'PC Saúde', estado: 'Pronto', capa: 0,
    resumo: 'Botão na tela que mostra a memória e limpa o PC com um clique.',
    zip: 'pc-saude.zip', busca: 'limpeza ram memoria windows',
    precisa: 'Windows 10 ou 11.',
    pedido: 'Confira se a pasta final é C:\\Projetos\\PCSaude. Leia PCSaude.ps1 e install.ps1 e me diga o que eles apagam. ANTES de abrir o programa, me avise que ele faz uma limpeza sozinho ao abrir (inclusive a Lixeira) e espere eu confirmar que não há nada para salvar lá. Só então rode install.ps1 e confira se o botão apareceu.',
    manual: ['Salve o que quiser da Lixeira: o programa pode esvaziá-la ao abrir.', 'Extraia o zip para C:\\Projetos, ficando C:\\Projetos\\PCSaude.', 'Clique com o botão direito em install.ps1 e escolha "Executar com o PowerShell".', 'Para só experimentar, sem abrir junto com o Windows, dê dois cliques em PCSaude.vbs.'],
    atencao: 'Se a última limpeza tem mais de 7 dias (ou nunca houve), ele limpa sozinho ao abrir: temporários, cache e Lixeira.'
  },
  {
    id: 'barra-thales', cat: 'pc', nome: 'Barra Thales', estado: 'Em teste', capa: 0,
    resumo: 'Barra de atalhos no topo da tela, para usar com o PC Saúde.',
    zip: 'barra-thales.zip', busca: 'atalhos windows',
    precisa: 'Windows 10 ou 11, com o PC Saúde já em C:\\Projetos\\PCSaude.',
    pedido: 'Confira se C:\\Projetos\\PCSaude existe; se não existir, pare e me avise que preciso instalar o PC Saúde antes. Se existir, abra BarraThales.exe.',
    manual: ['Instale o PC Saúde primeiro.', 'Extraia o zip e dê dois cliques em BarraThales.exe.'],
    atencao: 'Foi feita para o PC do Thales: alguns botões chamam programas que não estão aqui e não vão responder.'
  },
  {
    id: 'limpeza', cat: 'pc', nome: 'Limpeza 1.0', estado: 'Pronto', capa: 0,
    resumo: 'Limpa disco e memória, destrava o PC e desinstala programas com as sobras, no estilo CCleaner.',
    zip: 'limpeza.zip', busca: 'ccleaner desinstalador disco memoria ram',
    precisa: 'Windows 10 ou 11.',
    manual: ['Extraia o zip para onde quiser.', 'Dê dois cliques em LimpezaMemoria.exe. Se o Windows avisar que protegeu o computador, clique em "Mais informações" e em "Executar assim mesmo".', 'Comece pela aba Painel: "Fazer tudo seguro" cuida do básico.'],
    pedido: 'Depois de extrair, leia o LEIA-ME.txt e abra o LimpezaMemoria.exe.',
    atencao: 'Ele sempre mostra a lista e pergunta antes de apagar ou fechar algo. "Voltar ao normal", no topo, desfaz as mudanças do dia.'
  },
  {
    id: 'comparar-playlist', cat: 'pc', nome: 'Comparar playlist', estado: 'Pronto', capa: 0,
    resumo: 'Mostra quais músicas de uma playlist do Spotify você já tem no PC e quais faltam.',
    zip: 'comparar-playlist.zip', busca: 'spotify musica dj',
    precisa: 'Python 3 e a playlist em CSV, exportada pelo Exportify.',
    pedido: 'Confira se tenho Python 3; se não tiver, instale com winget (Python.Python.3.12). Me pergunte onde está o CSV da playlist e em que pasta ficam minhas músicas. Depois rode comparar_playlist.py com o CSV e a opção --pastas, e abra o relatório em HTML.',
    manual: ['Instale o Python 3 e marque "Add python.exe to PATH".', 'Exporte a playlist no Exportify (exportify.net).', 'Extraia o zip e arraste o CSV para cima de comparar.bat.', 'Digite a pasta das suas músicas. O relatório sai ao lado do CSV.']
  },
  {
    id: 'foco-arranjo', cat: 'pc', nome: 'Foco no Arranjo', estado: 'Em teste', capa: 0,
    resumo: 'Um atalho que deixa só o arranjo na tela do Ableton Live 12.',
    zip: 'foco-arranjo-live12.zip', busca: 'ableton musica atalho',
    precisa: 'Ableton Live 12, AutoHotkey v2 e Python 3.',
    pedido: 'Leia o LEIA-ME.md. Confira se tenho Python 3 e AutoHotkey v2; o que faltar, instale com winget. Rode instalar.ps1 e depois me guie, um passo por vez, para escolher FocoArranjo em Control Surface dentro do Ableton.',
    manual: ['Instale o AutoHotkey v2 e o Python 3.', 'Extraia o zip numa pasta que você não vá apagar.', 'Clique com o botão direito em instalar.ps1 e escolha "Executar com o PowerShell".', 'Salve seu projeto e reabra o Live. Em Settings, Link, Tempo & MIDI, escolha FocoArranjo em Control Surface.', 'Dê dois cliques em FocoArranjo.ahk e use Ctrl+Alt+F no Live.']
  },
  {
    id: 'alien-studio', cat: 'kits', nome: 'alien·studio', estado: 'Pronto', capa: 1,
    resumo: 'Visualizer completo: mandalas, túneis, fractais e glitch que reagem à música, do simples ao infinito. Também grava o vídeo.',
    abrir: 'https://thaleslpark-glitch.github.io/alien-studio/', instalar: 'https://thaleslpark-glitch.github.io/alien-studio/instalar/', repo: 'alien-studio', roda: 'servidor', busca: 'visualizer visual mandala vj video musica youtube extensao chrome programa',
    precisa: 'Chrome ou Edge no computador. Atenção: tem luz piscando.',
    partes: [
      ['Programa no PC', ['Clique em Instalar.', 'Na página que abre, escolha o programa e confirme na janela do navegador.', 'Ele aparece no menu Iniciar, como qualquer programa.']],
      ['Extensão do Chrome', ['Baixe a extensão e extraia o zip numa pasta que você não vá apagar.', 'No Chrome, abra chrome://extensions e ligue "Modo do desenvolvedor".', 'Clique em "Carregar sem compactação" e escolha a pasta.', 'Abra uma música no YouTube, Spotify ou SoundCloud e clique no alien na barra do Chrome.']]
    ],
    extensao: {
      id: 'alien-extensao', nome: 'alien·studio para Chrome',
      baixar: 'https://github.com/thaleslpark-glitch/alien-studio/raw/master/alien-studio-extensao.zip',
      pedido: 'Confira se existe um manifest.json na pasta. O Chrome não deixa você ligar a extensão por mim, então abra a pasta no Explorador de Arquivos e me guie: chrome://extensions, ligar "Modo do desenvolvedor", clicar em "Carregar sem compactação" e escolher a pasta.'
    }
  },
  {
    id: 'tudo-em-um', cat: 'kits', nome: 'Tudo em Um', estado: 'Em teste', capa: 0,
    resumo: 'O programa converte músicas e vídeos e mede BPM e tom. A extensão deixa o Chrome leve, congelando as abas paradas.',
    zip: 'tudo-em-um-programa.zip', rotulo: 'Baixar programa', busca: 'audio video chrome converter mp3 wav bpm tom camelot abas memoria programa extensao turbo',
    precisa: 'Windows 10 ou 11 para o programa. Chrome no computador para a extensão. Um funciona sem o outro.',
    atencao: 'o programa não tem assinatura paga, então o Windows pode avisar antes de abrir. A extensão pede uma permissão forte (depurador), usada só para congelar as abas.',
    partes: [
      ['Programa no PC', ['Baixe o programa e extraia o zip numa pasta.', 'Abra TudoEmUm.exe. Se o Windows avisar, clique em "Mais informações" e em "Executar assim mesmo".', 'Na primeira conversão, aceite baixar o ffmpeg, o conversor gratuito (uns 210 MB).']],
      ['Extensão do Chrome', ['Baixe a extensão e extraia o zip numa pasta que você não vá apagar.', 'No Chrome, abra chrome://extensions e ligue "Modo do desenvolvedor".', 'Clique em "Carregar sem compactação" e escolha a pasta.']]
    ],
    extensao: {
      id: 'tudo-em-um-extensao', nome: 'Tudo em Um para Chrome',
      baixar: 'https://thaleslpark-glitch.github.io/gabriel/baixar/tudo-em-um-extensao.zip',
      pedido: 'Confira se existe um manifest.json na pasta. O Chrome não deixa você ligar a extensão por mim, então abra a pasta no Explorador de Arquivos e me guie: chrome://extensions, ligar "Modo do desenvolvedor", clicar em "Carregar sem compactação" e escolher a pasta.'
    }
  },
  {
    id: 'montar-playlists', cat: 'kits', nome: 'Montar Playlists', estado: 'Em teste', capa: 0,
    resumo: 'Extensão: cole uma lista de músicas e ela monta a playlist no Spotify, no YouTube ou no SoundCloud.',
    zip: 'montar-playlists.zip', rotulo: 'Baixar extensão', busca: 'extensao chrome spotify youtube soundcloud musica lista copiar',
    precisa: 'Chrome no computador, com a sua conta já aberta no site de música.',
    pedido: 'Confira se existe um manifest.json na pasta. O Chrome não deixa você ligar a extensão por mim, então abra a pasta no Explorador de Arquivos e me guie: chrome://extensions, ligar "Modo do desenvolvedor", clicar em "Carregar sem compactação" e escolher a pasta.',
    manual: ['Baixe o zip e extraia numa pasta que você não vá apagar.', 'No Chrome, abra chrome://extensions e ligue "Modo do desenvolvedor".', 'Clique em "Carregar sem compactação" e escolha a pasta montar-playlists.'],
    atencao: 'ela usa a conta aberta no seu Chrome para criar a playlist. O Spotify pode recusar; aí é preciso criar um Client ID, que pede conta Premium.'
  },
  {
    id: 'turbo-chrome', cat: 'kits', nome: 'Turbo Chrome', estado: 'Em teste', capa: 0,
    resumo: 'Extensão: suspende abas paradas para liberar memória, fecha abas repetidas e bloqueia rastreadores.',
    zip: 'turbo-chrome.zip', rotulo: 'Baixar extensão', busca: 'extensao chrome memoria ram abas leve anuncios rastreadores',
    precisa: 'Chrome no computador.',
    pedido: 'Confira se existe um manifest.json na pasta. O Chrome não deixa você ligar a extensão por mim, então abra a pasta no Explorador de Arquivos e me guie: chrome://extensions, ligar "Modo do desenvolvedor", clicar em "Carregar sem compactação" e escolher a pasta.',
    manual: ['Baixe o zip e extraia numa pasta que você não vá apagar.', 'No Chrome, abra chrome://extensions e ligue "Modo do desenvolvedor".', 'Clique em "Carregar sem compactação" e escolha a pasta turbo-chrome.'],
    atencao: 'a aba suspensa recarrega quando você volta, e um texto não enviado pode se perder. Use esta ou a extensão do Tudo em Um, não as duas juntas.'
  },
  {
    id: 'calccorrida', cat: 'celular', nome: 'CalcCorrida Lite', estado: 'Em teste', capa: 0,
    resumo: 'Para motorista de aplicativo: diz na hora se a corrida vale a pena.',
    zip: 'CalcCorrida-Lite.apk', rotulo: 'Baixar APK', busca: 'uber 99 motorista android',
    precisa: 'Celular com Android 8 ou mais novo. Não funciona no iPhone.',
    manual: ['Abra este site no celular e toque em Baixar APK.', 'Abra o arquivo. O Android vai pedir para permitir instalação por esta fonte: aceite só para este arquivo.', 'No app, libere sobrepor a outros apps, acesso ao uso e captura de tela.'],
    semPedido: 'Este é mais simples direto no celular, sem o Antigravity.',
    atencao: 'O app enxerga a tela para ler a corrida. Feche o banco e as conversas enquanto ele estiver ligado.'
  },
  {
    id: 'crazy-agent', cat: 'skills', nome: 'Crazy Agent', estado: 'Em teste', capa: 0,
    resumo: 'Agente de IA dos PCs do Thales e do Gabriel: peça pelo WhatsApp e ele cria posts, roteiros, thumbnails, carrosséis, cortes de vídeo, apps e sites, e devolve os arquivos ali mesmo.',
    abrir: 'agentes/crazy-agent/', rotuloAbrir: 'Tutorial completo', zip: 'crazy-agent.zip', rotulo: 'Baixar kit',
    busca: 'agente ia whatsapp antigravity conteudo post reels roteiro thumbnail carrossel instagram tiktok youtube video app site automacao',
    precisa: 'Windows 10 ou 11 nos dois PCs, Node.js 20+, Antigravity com o comando agy, Tailscale (grátis) e um chip de WhatsApp só para o agente.',
    pedido: 'Confira se a pasta final é C:\\Projetos\\crazy-agent. Leia LEIA-ME.md e scripts\\instalar.ps1 e me explique em português simples o que o instalador muda no meu PC. Depois pergunte se este PC é o do Thales (central) ou o do Gabriel (trabalhador) e rode o instalar.ps1 com os parâmetros certos, como está no LEIA-ME. No PC do Gabriel, peça o token e o IP do Tailscale do Thales antes de rodar.',
    manual: ['Siga o tutorial completo: tem o passo a passo do PC do Thales e do PC do Gabriel.', 'Extraia o zip em C:\\Projetos, ficando C:\\Projetos\\crazy-agent.', 'PC do Thales: rode scripts\\instalar.ps1 -Pc thales -Central e escaneie o QR do WhatsApp.', 'PC do Gabriel: rode scripts\\instalar.ps1 -Pc gabriel com o token e o IP que o Thales passar.', 'No grupo, mande "crazy, status": os dois PCs têm que aparecer 🟢.'],
    atencao: 'Ele trabalha sem pedir permissão: quem está na lista de números manda nos dois PCs. A ligação com o WhatsApp não é oficial, por isso use um chip separado para o agente.'
  },
  {
    id: 'skill-conferir', cat: 'skills', nome: 'Conferir pedido', estado: 'Pronto', capa: 0, skill: 'conferir-pedido',
    resumo: 'Faz a IA cumprir pedidos grandes item por item, sem esquecer nada.',
    zip: 'skill-conferir-pedido.zip', busca: 'claude antigravity checklist'
  },
  {
    id: 'skill-dsp', cat: 'skills', nome: 'Som e sintetizadores', estado: 'Pronto', capa: 0, skill: 'dsp-synth',
    resumo: 'Ensina a IA a programar sintetizadores, filtros e efeitos.',
    zip: 'skill-dsp-synth.zip', busca: 'dsp synth vst juce'
  },
  {
    id: 'skill-espectro', cat: 'skills', nome: 'Análise de espectro', estado: 'Pronto', capa: 0, skill: 'espectro-audio',
    resumo: 'Ensina a IA a medir e comparar o som de duas músicas.',
    zip: 'skill-espectro-audio.zip', busca: 'fft audio analise'
  }
];
