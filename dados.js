// Para acrescentar um projeto: copie um bloco, troque os textos e ponha a imagem em capas/<id>.webp.
// "pedido" é o que vai para o Antigravity. {SITE} vira o endereço deste site.
window.CATEGORIAS = [
  { id: 'apostas', nome: 'Apostas', texto: 'Para ler odds e montar palpites. Só para maiores de 18. Nenhum app garante resultado: aposte só o que pode perder.' },
  { id: 'jogos', nome: 'Jogos', texto: 'Todos rodam no navegador. Os 3D pedem um PC com placa de vídeo razoável.' },
  { id: 'pc', nome: 'Programas para PC', texto: 'Para Windows. Nenhum deles tem assinatura digital, então o Windows pode mostrar um aviso na primeira vez.' },
  { id: 'extensoes', nome: 'Extensões', texto: 'Entram dentro do Chrome.' },
  { id: 'kits', nome: 'Kits completos', texto: 'O mesmo projeto em mais de um lugar: extensão, programa de PC e celular.' },
  { id: 'celular', nome: 'Apps de celular', texto: 'Para Android.' },
  { id: 'visuais', nome: 'Visuais para música', texto: 'Imagens que reagem ao som. Abrem no navegador e vão bem em tela cheia. Atenção: têm luz piscando.' },
  { id: 'skills', nome: 'Skills para IA', texto: 'Textos que ensinam uma IA a fazer um trabalho do jeito certo.' }
];

window.PROJETOS = [
  {
    id: 'apostas-focadas', cat: 'apostas', nome: 'Apostas Focadas', estado: 'Em teste', capa: 1,
    resumo: 'Olha os jogos do dia, tira a margem da casa para achar a chance real de cada resultado e monta combos de 1 a 10 jogos com a maior chance de bater.',
    abrir: 'jogar/apostas-focadas/', busca: 'odds futebol combo multipla',
    precisa: 'Navegador e uma chave gratuita da The Odds API (the-odds-api.com).',
    manual: ['Abra o app.', 'Sem chave, veja o exemplo com jogos inventados.', 'Para os jogos de verdade, crie a chave gratuita e cole na tela inicial.', 'Toque em buscar. Cada busca gasta parte da cota grátis do mês.'],
    atencao: 'Quanto mais jogos no combo, mais a margem da casa pesa. O app mostra essa perda.',
    conferido: 'Contas conferidas contra força bruta em 1.335 combos. Com odds reais ao vivo ainda não foi testado.'
  },
  {
    id: 'apostas-inteligentes', cat: 'apostas', nome: 'Apostas Inteligentes', estado: 'Pronto', capa: 1,
    resumo: 'Dá uma lista curta de palpites para os jogos do dia em 15 campeonatos grandes, com a chance calculada e a casa que paga mais. É o melhor para começar.',
    abrir: 'https://thaleslpark-glitch.github.io/apostas-inteligentes/', repo: 'apostas-inteligentes', roda: 'servidor', busca: 'odds futebol',
    precisa: 'Navegador e uma chave gratuita da The Odds API.',
    manual: ['Abra o app e escreva um nome qualquer.', 'Cole a chave.', 'No celular, use o menu do navegador e escolha "Adicionar à tela inicial".'],
    atencao: 'Se a busca direta falhar, o app tenta por um serviço de terceiros (corsproxy.io), e a chave passa por ele. Use uma chave só para isso.',
    conferido: 'O endereço abre. A busca de odds não foi testada com chave real nesta conferência.'
  },
  {
    id: 'apostas-gerais', cat: 'apostas', nome: 'Apostas Gerais', estado: 'Pronto', capa: 1,
    resumo: 'Para pesquisar um jogo específico: 55 campeonatos, busca por time e 16 tipos de aposta, como poucos gols, gol no 1º tempo ou vencer sem sofrer gol. É o melhor para quem já sabe o que procura.',
    abrir: 'https://thaleslpark-glitch.github.io/apostas-inteligentes/gerais/', busca: 'odds futebol ligas mercados',
    precisa: 'Navegador e a chave gratuita da The Odds API.',
    manual: ['Abra o app, escreva um nome e cole a chave.'],
    atencao: 'Mora no mesmo repositório do Apostas Inteligentes: as versões antigas estão lá.',
    conferido: 'O endereço abre.'
  },
  {
    id: 'prancheta-fc', cat: 'jogos', nome: 'Prancheta FC', estado: 'Pronto', capa: 1,
    resumo: 'Jogo de futebol: monte o time, arme a tática e jogue a partida em 3D.',
    abrir: 'https://thaleslpark-glitch.github.io/prancheta-fc/', repo: 'prancheta-fc', roda: 'abrir', busca: 'futebol tecnico 3d',
    precisa: 'Navegador atualizado. Teclado ajuda na partida.',
    manual: ['Clique em Abrir.', 'As instruções completas estão na primeira tela.'],
    conferido: 'Versão 24: a partida em 3D abre, e os comandos passaram nos testes automáticos.'
  },
  {
    id: 'contato-hostil', cat: 'jogos', nome: 'Contato Hostil', estado: 'Pronto', capa: 0,
    resumo: 'Jogo de ação em 3D contra alienígenas.',
    abrir: 'https://thaleslpark-glitch.github.io/contato-hostil-jogo/', repo: 'contato-hostil-jogo', roda: 'servidor', busca: 'tiro alien 3d',
    precisa: 'PC com placa de vídeo, teclado e mouse.',
    manual: ['Clique em Abrir e espere carregar.', 'Se travar, feche outras abas.'],
    conferido: 'O endereço abre. O 3D não foi testado nesta conferência.'
  },
  {
    id: 'lendas-do-oriente', cat: 'jogos', nome: 'Lendas do Oriente', estado: 'Em obra', capa: 1,
    resumo: 'RPG em um mundo oriental em 3D, com vilas, missões e classes. O visual está sendo refeito.',
    abrir: 'https://thaleslpark-glitch.github.io/lendas-oriente-rework/', repo: 'lendas-oriente-rework', roda: 'servidor', busca: 'mmorpg rpg 3d',
    precisa: 'PC com placa de vídeo. É o mais pesado da lista.',
    manual: ['Clique em Abrir e espere: são uns 24 MB na primeira vez.'],
    atencao: 'Está mudando quase todo dia. Progresso salvo pode se perder entre versões.',
    conferido: 'O endereço abre. O 3D não foi testado nesta conferência.'
  },
  {
    id: 'tita-2045', cat: 'jogos', nome: 'Titã 2045', estado: 'Protótipo', capa: 1,
    resumo: 'Estratégia em tempo real numa lua de Saturno: faça operários, colete recursos, erga a base e enfrente o computador.',
    abrir: 'jogar/tita-2045/', zip: 'tita-2045.zip', busca: 'estrategia rts',
    precisa: 'Navegador, teclado e mouse.',
    manual: ['Para jogar sem internet, baixe o zip e extraia.', 'Dê dois cliques em index.html.'],
    pedido: 'Depois de extrair, abra o arquivo index.html no meu navegador.',
    conferido: 'Abre e a partida começa.'
  },
  {
    id: 'frente-de-batalha', cat: 'jogos', nome: 'Frente de Batalha', estado: 'Parado', capa: 1,
    resumo: 'Construa quartéis que geram tropas e derrube o castelo inimigo. Um experimento curto, parado por enquanto.',
    abrir: 'jogar/frente-de-batalha/', zip: 'frente-de-batalha.zip', busca: 'defesa torre',
    precisa: 'Navegador.',
    manual: ['Para jogar sem internet, baixe o zip e extraia.', 'Dê dois cliques em index.html.'],
    pedido: 'Depois de extrair, abra o arquivo index.html no meu navegador.',
    conferido: 'Abre e a partida começa.'
  },
  {
    id: 'pc-saude', cat: 'pc', nome: 'PC Saúde', estado: 'Pronto', capa: 0,
    resumo: 'Botão que flutua na tela mostrando memória e processador. Um clique abre limpeza, relatório de saúde e atalhos de manutenção.',
    zip: 'pc-saude.zip', busca: 'limpeza ram memoria windows',
    precisa: 'Windows 10 ou 11.',
    pedido: 'Confira se a pasta final é C:\\Projetos\\PCSaude. Leia PCSaude.ps1 e install.ps1 e me diga o que eles apagam. ANTES de abrir o programa, me avise que ele faz uma limpeza sozinho ao abrir (inclusive a Lixeira) e espere eu confirmar que não há nada para salvar lá. Só então rode install.ps1 e confira se o botão apareceu.',
    manual: ['Salve o que quiser da Lixeira: o programa pode esvaziá-la ao abrir.', 'Extraia o zip para C:\\Projetos, ficando C:\\Projetos\\PCSaude.', 'Clique com o botão direito em install.ps1 e escolha "Executar com o PowerShell".', 'Para só experimentar, sem abrir junto com o Windows, dê dois cliques em PCSaude.vbs.'],
    atencao: 'Se a última limpeza tem mais de 7 dias (ou nunca houve), ele limpa sozinho ao abrir: temporários, cache e Lixeira.',
    conferido: 'Usado todo dia no PC do Thales. A instalação em um PC novo ainda não foi testada.'
  },
  {
    id: 'barra-thales', cat: 'pc', nome: 'Barra Thales', estado: 'Em teste', capa: 0,
    resumo: 'Barra de atalhos que fica na borda da tela e chama as ferramentas do PC Saúde.',
    zip: 'barra-thales.zip', busca: 'atalhos windows',
    precisa: 'Windows 10 ou 11, com o PC Saúde já em C:\\Projetos\\PCSaude.',
    pedido: 'Confira se C:\\Projetos\\PCSaude existe; se não existir, pare e me avise que preciso instalar o PC Saúde antes. Se existir, abra BarraThales.exe.',
    manual: ['Instale o PC Saúde primeiro.', 'Extraia o zip e dê dois cliques em BarraThales.exe.'],
    atencao: 'Foi feita para o PC do Thales: alguns botões chamam programas que não estão aqui e não vão responder.',
    conferido: 'O pacote foi revisado. Não foi testado em outro PC.'
  },
  {
    id: 'limpeza', cat: 'pc', nome: 'Limpeza 1.0', estado: 'Em obra', capa: 0,
    resumo: 'Limpador completo, com desinstalador, mapa do disco e arquivos repetidos. Ainda sem download: está sendo testado no PC do Thales.',
    busca: 'ccleaner desinstalador disco'
  },
  {
    id: 'comparar-playlist', cat: 'pc', nome: 'Comparar playlist', estado: 'Pronto', capa: 0,
    resumo: 'Compara uma playlist do Spotify com as músicas do seu PC e mostra o que você já tem e o que falta, com links para comprar.',
    zip: 'comparar-playlist.zip', busca: 'spotify musica dj',
    precisa: 'Python 3 e a playlist em CSV, exportada pelo Exportify.',
    pedido: 'Confira se tenho Python 3; se não tiver, instale com winget (Python.Python.3.12). Me pergunte onde está o CSV da playlist e em que pasta ficam minhas músicas. Depois rode comparar_playlist.py com o CSV e a opção --pastas, e abra o relatório em HTML.',
    manual: ['Instale o Python 3 e marque "Add python.exe to PATH".', 'Exporte a playlist no Exportify (exportify.net).', 'Extraia o zip e arraste o CSV para cima de comparar.bat.', 'Digite a pasta das suas músicas. O relatório sai ao lado do CSV.'],
    conferido: 'Testado com uma playlist inventada: gerou o relatório e a lista do que falta.'
  },
  {
    id: 'foco-arranjo', cat: 'pc', nome: 'Foco no Arranjo', estado: 'Em teste', capa: 0,
    resumo: 'Para quem usa Ableton Live 12: um atalho esconde os painéis e deixa o arranjo ocupando a tela. O mesmo atalho traz tudo de volta.',
    zip: 'foco-arranjo-live12.zip', busca: 'ableton musica atalho',
    precisa: 'Ableton Live 12, AutoHotkey v2 e Python 3.',
    pedido: 'Leia o LEIA-ME.md. Confira se tenho Python 3 e AutoHotkey v2; o que faltar, instale com winget. Rode instalar.ps1 e depois me guie, um passo por vez, para escolher FocoArranjo em Control Surface dentro do Ableton.',
    manual: ['Instale o AutoHotkey v2 e o Python 3.', 'Extraia o zip numa pasta que você não vá apagar.', 'Clique com o botão direito em instalar.ps1 e escolha "Executar com o PowerShell".', 'Salve seu projeto e reabra o Live. Em Settings, Link, Tempo & MIDI, escolha FocoArranjo em Control Surface.', 'Dê dois cliques em FocoArranjo.ahk e use Ctrl+Alt+F no Live.'],
    conferido: 'O pacote foi revisado. A instalação em outro PC não foi testada.'
  },
  {
    id: 'alien-extensao', cat: 'extensoes', nome: 'alien·studio para Chrome', estado: 'Pronto', capa: 0,
    resumo: 'Leva o visualizador do alien·studio para dentro do Chrome.',
    baixar: 'https://github.com/thaleslpark-glitch/alien-studio/raw/master/alien-studio-extensao.zip', busca: 'visualizer chrome musica',
    precisa: 'Chrome 116 ou mais novo, no computador.',
    pedido: 'Confira se existe um manifest.json na pasta. O Chrome não deixa você ligar a extensão por mim, então abra a pasta no Explorador de Arquivos e me guie: chrome://extensions, ligar "Modo do desenvolvedor", clicar em "Carregar sem compactação" e escolher a pasta.',
    manual: ['Baixe o zip e extraia numa pasta que você não vá apagar.', 'No Chrome, abra chrome://extensions.', 'Ligue "Modo do desenvolvedor", no canto superior direito.', 'Clique em "Carregar sem compactação" e escolha a pasta extraída.'],
    conferido: 'O download funciona.'
  },
  {
    id: 'alien-studio', cat: 'kits', nome: 'alien·studio', estado: 'Pronto', capa: 1,
    resumo: 'Cria o vídeo da sua música: escolha uma cena, solte o áudio e grave. Vem como site, programa de PC e extensão do Chrome. Celular ainda não.',
    abrir: 'https://thaleslpark-glitch.github.io/alien-studio/', repo: 'alien-studio', roda: 'servidor', busca: 'visualizer video musica youtube',
    precisa: 'Chrome ou Edge no computador.',
    manual: ['Clique em Abrir para usar no navegador.', 'Para virar programa no PC, clique no ícone de instalar que aparece na barra de endereço.', 'A extensão está em Extensões, aqui no site.'],
    conferido: 'O site abre e mostra a tela inicial. A gravação de vídeo não foi testada nesta conferência.'
  },
  {
    id: 'tudo-em-um', cat: 'kits', nome: 'Tudo em Um', estado: 'Em obra', capa: 0,
    resumo: 'Extensão do Chrome que conversa com um programa no PC para organizar áudio. Ainda sem download.',
    busca: 'audio chrome'
  },
  {
    id: 'calccorrida', cat: 'celular', nome: 'CalcCorrida Lite', estado: 'Em teste', capa: 0,
    resumo: 'Para motorista de aplicativo: lê a oferta de corrida na tela e calcula se vale a pena.',
    zip: 'CalcCorrida-Lite.apk', rotulo: 'Baixar APK', busca: 'uber 99 motorista android',
    precisa: 'Celular com Android 8 ou mais novo. Não funciona no iPhone.',
    manual: ['Abra este site no celular e toque em Baixar APK.', 'Abra o arquivo. O Android vai pedir para permitir instalação por esta fonte: aceite só para este arquivo.', 'No app, libere sobrepor a outros apps, acesso ao uso e captura de tela.'],
    semPedido: 'Este é mais simples direto no celular, sem o Antigravity.',
    atencao: 'O app enxerga a tela para ler a corrida. Feche o banco e as conversas enquanto ele estiver ligado.',
    conferido: 'O arquivo foi revisado, mas não foi instalado em outro celular.'
  },
  {
    id: 'visual-ao-vivo', cat: 'visuais', nome: 'Visualizer ao vivo', estado: 'Em teste', capa: 1,
    resumo: 'Reage ao som do PC, do microfone ou de um arquivo. Feito para tocar junto com a música.',
    abrir: 'jogar/visual-04-ao-vivo/', zip: 'visualizers-01-a-05.zip', rotulo: 'Baixar os cinco visuais', busca: 'visualizer vj',
    precisa: 'Chrome no computador, com placa de vídeo.',
    manual: ['Clique em Abrir e escolha de onde vem o som.', 'Em "Som do PC", escolha a tela inteira e marque "Compartilhar áudio do sistema".'],
    pedido: 'São cinco visuais, um por pasta. Suba um servidor local com "python -m http.server 8000" na pasta extraída e abra http://localhost:8000/visual-04-ao-vivo/ no Chrome.',
    conferido: 'A tela inicial abre. A imagem em 3D não foi testada nesta conferência.'
  },
  {
    id: 'modo-historia', cat: 'visuais', nome: 'Modo História', estado: 'Em teste', capa: 1,
    resumo: 'A imagem nasce junto com a música, em quatro partes: ambiência, ritmo, formas e detalhes.',
    abrir: 'jogar/visual-05-historia/', busca: 'visualizer loop',
    precisa: 'Chrome no computador, com placa de vídeo.',
    manual: ['Clique em Abrir e depois em Começar.'],
    conferido: 'A tela inicial abre. A imagem em 3D não foi testada nesta conferência.'
  },
  {
    id: 'visual-glitch', cat: 'visuais', nome: 'Visual glitch', estado: 'Em teste', capa: 1,
    resumo: 'Cada faixa do som dispara um erro de imagem diferente.',
    abrir: 'jogar/visual-03-glitch/', busca: 'visualizer erro',
    precisa: 'Chrome no computador, com placa de vídeo.',
    manual: ['Clique em Abrir e use a demo de 145 BPM ou escolha um arquivo.'],
    conferido: 'A tela inicial abre. A imagem em 3D não foi testada nesta conferência.'
  },
  {
    id: 'primeiros-visuais', cat: 'visuais', nome: 'Primeiros visuais', estado: 'Parado', capa: 0,
    resumo: 'Os dois experimentos que deram origem aos outros.',
    abrir: 'jogar/visual-02/', abrir2: ['jogar/visual-01/', 'Abrir o primeiro'], rotuloAbrir: 'Abrir o segundo', busca: 'visualizer',
    precisa: 'Chrome no computador, com placa de vídeo.',
    manual: ['Clique em um dos dois.'],
    conferido: 'O segundo abre a tela inicial. O primeiro avisou que faltava placa de vídeo no navegador de teste.'
  },
  {
    id: 'skill-conferir', cat: 'skills', nome: 'Conferir pedido', estado: 'Pronto', capa: 0, skill: 'conferir-pedido',
    resumo: 'Faz a IA quebrar um pedido grande em itens e prestar contas de cada um no fim.',
    zip: 'skill-conferir-pedido.zip', busca: 'claude antigravity checklist', conferido: 'O pacote foi revisado. Escrita para o Claude; no Antigravity ainda não foi testada.'
  },
  {
    id: 'skill-dsp', cat: 'skills', nome: 'Som e sintetizadores', estado: 'Pronto', capa: 0, skill: 'dsp-synth',
    resumo: 'Ensina a IA a programar osciladores, filtros e efeitos de áudio.',
    zip: 'skill-dsp-synth.zip', busca: 'dsp synth vst juce', conferido: 'O pacote foi revisado. Escrita para o Claude; no Antigravity ainda não foi testada.'
  },
  {
    id: 'skill-espectro', cat: 'skills', nome: 'Análise de espectro', estado: 'Pronto', capa: 0, skill: 'espectro-audio',
    resumo: 'Ensina a IA a medir e comparar o espectro de músicas.',
    zip: 'skill-espectro-audio.zip', busca: 'fft audio analise', conferido: 'O pacote foi revisado. Escrita para o Claude; no Antigravity ainda não foi testada.'
  }
];
