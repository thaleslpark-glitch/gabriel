// Guia "Aprender do zero". t = passo, p = pedido para copiar, d = explicação.
const L = (u, t) => `<a href="${u}" target="_blank" rel="noopener">${t}</a>`;
const FIM = ' Explique em português simples antes de cada comando e espere eu permitir.';
window.APRENDER = [
  {
    id: 'palavras', titulo: 'As palavras que vão aparecer',
    palavras: [
      ['Antigravity', 'Programa do Google em que você escreve o que quer e uma IA faz: cria arquivos, instala coisas e conserta erros.'],
      ['Pedido', 'O texto que você manda para a IA. Também chamam de prompt.'],
      ['GitHub', 'Site que guarda projetos e todas as versões deles.'],
      ['Repositório', 'A pasta de um projeto dentro do GitHub.'],
      ['Commit', 'Uma foto do projeto com uma frase dizendo o que mudou. Dá para voltar a qualquer uma.'],
      ['Push', 'Enviar seus commits do PC para o GitHub.'],
      ['GitHub Pages', 'Serviço grátis do GitHub que transforma um repositório em site.'],
      ['MCP', 'Uma tomada que liga a IA a outra ferramenta, como uma agenda ou um programa do PC.'],
      ['Terminal', 'A janela em que se digitam comandos. Aqui é o Antigravity que digita; você lê e permite.']
    ]
  },
  {
    id: 'contas', titulo: 'Criar a conta no GitHub',
    passos: [
      { t: `Abra ${L('https://github.com/signup', 'github.com/signup')} e crie sua conta grátis.`, d: 'O nome de usuário vai aparecer no endereço dos seus sites. Escolha um que você não tenha vergonha de mostrar.' },
      { t: 'Confirme o e-mail e anote a senha num lugar seguro.', d: 'Nunca mande senha, código ou chave para a IA. Ela não precisa.' }
    ]
  },
  {
    id: 'antigravity', titulo: 'Instalar o Antigravity',
    passos: [
      { t: `Baixe em ${L('https://antigravity.google/download', 'antigravity.google/download')}, na opção App para Windows, e instale.`, d: 'Precisa de Windows 10 de 64 bits ou Windows 11. A conta grátis tem um limite de uso por semana.' },
      { t: 'Abra e entre com sua conta pessoal do Google.', d: 'Nas telas de boas-vindas você pode usar Skip. Leia a parte Terms &amp; Data Use antes de aceitar.' },
      { t: 'Confira em Settings, General, Global Permissions se Permission Preset está em Request Review.', d: 'Assim ele pergunta antes de rodar comandos. Não use Turbo: nesse modo ele faz tudo sem perguntar.' },
      { t: 'Crie a pasta C:\\Projetos e abra como projeto: New Project, Add Folder, escolha a pasta, Create.', d: 'Deixe em Local mode. Tudo o que você fizer fica nessa pasta.' },
      { t: 'Mande o primeiro pedido, só para ver funcionar.', p: 'Olá! Sou iniciante e nunca programei. Responda sempre em português do Brasil, com palavras simples. Crie nesta pasta um arquivo ola.txt com a frase "funcionou" e me mostre onde ele ficou.', d: 'Quando aparecer um cartão com o botão Allow, leia o que ele quer fazer. Se fizer sentido, permita. Se não entender, pergunte "o que isso faz?".' }
    ]
  },
  {
    id: 'vincular', titulo: 'Instalar o GitHub no PC e ligar ao Antigravity',
    intro: 'São dois programas: o Git, que guarda as versões, e o GitHub CLI, que faz o login. Depois disso o Antigravity consegue baixar e publicar por você.',
    passos: [
      { t: 'Peça para instalar os dois.', p: 'Instale no meu Windows o Git e o GitHub CLI usando winget: "winget install --id Git.Git -e --source winget" e "winget install --id GitHub.cli --source winget". Antes, confira se eu já tenho algum deles. No fim, mostre a versão de cada um.' + FIM, d: 'O Windows pode abrir uma janela pedindo permissão. Confira se o nome é Git ou GitHub CLI.' },
      { t: 'Feche o Antigravity e abra de novo.', d: 'Sem isso ele pode não achar os programas novos.' },
      { t: 'Peça para fazer o login.', p: 'Ligue este computador à minha conta do GitHub com "gh auth login --web --git-protocol https". Me guie em cada tela. Quem digita senha e código sou eu, no navegador: não me peça isso aqui. Depois rode "gh auth setup-git" e "gh auth status" e me diga se deu certo, sem mostrar o token.', d: 'O navegador abre no site do GitHub. Entre, digite o código que apareceu no terminal e autorize. Confira se o endereço é github.com.' },
      { t: 'Diga ao Git quem você é.', p: 'Configure o nome e o e-mail do Git neste PC. Use meu usuário do GitHub como nome e, como e-mail, o endereço noreply da minha conta, para meu e-mail verdadeiro não aparecer nos commits. Descubra os dois com "gh api user" e me mostre antes de gravar.' }
    ],
    nota: 'Pronto: os dois estão ligados. Você só faz esta parte uma vez por computador.'
  },
  {
    id: 'instalar', titulo: 'Baixar e instalar um projeto do GitHub',
    intro: 'Cada projeto deste site tem seu pedido pronto, em "Como instalar". Este aqui serve para qualquer repositório.',
    passos: [
      { t: 'Treine com um jogo do Thales.', p: 'Baixe o repositório https://github.com/thaleslpark-glitch/prancheta-fc para C:\\Projetos\\prancheta-fc com git clone. Leia o README, me explique o que é em três frases e abra o jogo no meu navegador.' + FIM },
      { t: 'Para outro repositório, troque o endereço neste pedido.', p: 'Quero usar este projeto do GitHub: COLE-O-ENDERECO-AQUI\n\nPrimeiro não instale nada. Leia o README e os arquivos de instalação e me diga: o que ele faz, o que vai instalar no meu PC, se pede senha, chave ou administrador, e se algo parece perigoso. Espere meu OK. Depois baixe para C:\\Projetos, instale o que faltar e me mostre funcionando.' },
      { t: 'Atualize quando sair versão nova.', p: 'Atualize o projeto em C:\\Projetos\\prancheta-fc para a versão mais nova com git pull. Se eu tiver mudado algum arquivo, me avise antes e não apague minhas mudanças.' }
    ],
    nota: 'Só instale o que veio de alguém que você conhece ou de um projeto bem conhecido. Baixar do GitHub não quer dizer que é seguro.'
  },
  {
    id: 'criar', titulo: 'Criar seu primeiro site e seu primeiro jogo',
    passos: [
      { t: 'Peça um site.', p: 'Crie em C:\\Projetos\\meu-site um site de uma página sobre [ESCREVA O ASSUNTO]. Use só HTML, CSS e JavaScript, sem instalar nada. Precisa ficar bom no celular. Quando terminar, abra no meu navegador e me diga qual arquivo mudar para trocar os textos.' },
      { t: 'Peça um jogo.', p: 'Crie em C:\\Projetos\\meu-jogo um jogo simples para o navegador: eu controlo uma nave com as setas, desvio de pedras e ganho pontos por tempo. Tem que funcionar no celular com o dedo. Use só HTML, CSS e JavaScript, num arquivo index.html. Teste, conserte os erros e abra para eu jogar.' },
      { t: 'Melhore uma coisa por vez.', p: 'No meu jogo, mude só isto: [DIGA UMA MUDANÇA]. Não mexa no resto. Teste e me mostre.', d: 'Pedidos pequenos dão menos erro. Diga o que você viu e o que queria ver: "a nave sai da tela; quero que pare na borda".' }
    ]
  },
  {
    id: 'publicar', titulo: 'Publicar seu site',
    intro: 'O GitHub Pages é grátis. Tudo o que você publicar fica aberto para qualquer pessoa.',
    passos: [
      { t: 'Confira se não há nada particular na pasta.', p: 'Vou publicar a pasta C:\\Projetos\\meu-site para todo mundo ver. Procure senhas, chaves, e-mails, telefones, endereços e nomes de pastas do meu PC nos arquivos e me mostre o que achar. Não mude nada ainda.' },
      { t: 'Peça para publicar.', p: 'Publique C:\\Projetos\\meu-site no GitHub Pages usando o gh, que já está ligado à minha conta:\n1. Crie o primeiro commit com uma frase em português.\n2. Me mostre a lista de arquivos que vão ficar públicos e espere eu responder "pode".\n3. Crie o repositório público meu-site e envie com "gh repo create meu-site --public --source=. --push".\n4. Ligue o GitHub Pages no ramo principal, pasta raiz.\n5. Espere ficar no ar, confira se abre e me mande o endereço.', d: 'Pode levar até 10 minutos. O endereço fica parecido com https://SEU-USUARIO.github.io/meu-site/' },
      { t: 'Se preferir ligar o Pages na mão: no repositório, Settings, Pages, Deploy from a branch, main, / (root), Save.' }
    ]
  },
  {
    id: 'commit', titulo: 'Mudar o site e dar commit',
    intro: 'Este é o ritmo de sempre: mudar, olhar, dar commit, enviar.',
    passos: [
      { t: 'Faça a mudança e veja no PC.', p: 'No site em C:\\Projetos\\meu-site, mude isto: [O QUE MUDAR]. Abra no navegador para eu conferir. Ainda não envie para o GitHub.' },
      { t: 'Gostou? Envie.', p: 'Gostei. Mostre quais arquivos mudaram, faça um commit com uma frase curta em português dizendo o que mudou e dê push. Depois confira se o site no ar já tem a mudança.' },
      { t: 'Não gostou? Volte.', p: 'Algo quebrou no site em C:\\Projetos\\meu-site. Mostre os últimos 5 commits com a data e a frase de cada um e me pergunte para qual voltar. Volte com git revert, sem apagar o histórico, e dê push.' }
    ],
    nota: `Quer botões em vez de pedidos? O ${L('https://desktop.github.com/', 'GitHub Desktop')} faz commit e push com o mouse.`
  },
  {
    id: 'mcp', titulo: 'Ligar e criar MCPs',
    intro: 'Pule esta parte até sentir falta. Tudo acima funciona sem MCP nenhum.',
    passos: [
      { t: 'Ligue um que já existe: Plugins, aba Installed, MCP Servers, Add MCP Server (+), procure na lista e clique em Add.', d: 'Se a parte MCP Servers não aparecer, vá em Settings, General, Interface Layout e escolha Software Engineering.' },
      { t: 'Se aparecer Authenticate, clique e entre pela página oficial do serviço.' },
      { t: 'Crie o seu. Este exemplo lê suas anotações.', p: 'Crie para mim um servidor MCP bem simples em Python, em C:\\Projetos\\meu-mcp.\n\nO que ele faz: duas ferramentas, listar_anotacoes e ler_anotacao, que leem arquivos .txt de C:\\Projetos\\anotacoes. Ele não pode ler fora dessa pasta, nem escrever, nem apagar.\n\nComo fazer:\n1. Confira se tenho Python 3.10 ou mais novo; se não, instale com winget.\n2. Crie um ambiente virtual dentro da pasta e instale ali o SDK oficial de MCP para Python (pacote mcp). Consulte modelcontextprotocol.io para usar a forma atual.\n3. Use o modo local (stdio). Não use print, porque isso quebra a conexão.\n4. Teste o servidor sozinho e tente ler um arquivo de fora da pasta para provar que ele recusa.\n5. Faça uma cópia de %USERPROFILE%\\.gemini\\config\\mcp_config.json, se existir, e acrescente meu servidor em mcpServers sem tirar os outros. Use o caminho completo do python do ambiente virtual.\n6. Me diga como reiniciar e conferir.' + FIM },
      { t: 'Reinicie o Antigravity e teste.', p: 'Use a ferramenta listar_anotacoes e me diga quais anotações eu tenho.' }
    ],
    nota: 'Existe um MCP oficial do GitHub, mas ele pede uma chave de acesso guardada em arquivo. Para baixar, dar commit e publicar, a ligação da parte 4 já basta. Ligue só MCPs de quem você confia: eles recebem o que a IA mandar.'
  },
  {
    id: 'erros', titulo: 'Quando der errado',
    passos: [
      { t: 'Mande o erro inteiro.', p: 'Deu este erro: [COLE O ERRO AQUI]\n\nEu estava tentando: [DIGA O QUE ERA]\n\nDescubra a causa antes de mudar qualquer coisa. Me explique em duas frases, conserte e prove que funcionou.' },
      { t: 'Se ele ficar dando voltas, abra uma conversa nova.', p: 'Olhe o projeto em C:\\Projetos\\[NOME]. Leia o que existe e o git log. Me diga em que pé está e o que está quebrado. Não mude nada ainda.' },
      { t: 'O site não aparece? Espere 10 minutos e abra numa janela anônima.', d: 'Confira também se o arquivo principal se chama index.html, tudo em minúsculas, e está na raiz do repositório.' },
      { t: '"gh" ou "git" não foi reconhecido? Feche o Antigravity e abra de novo.' }
    ],
    nota: `Conferido em 19/12/2026 nas páginas oficiais do ${L('https://antigravity.google/docs/get-started', 'Antigravity')}, do ${L('https://docs.github.com/pt/pages/quickstart', 'GitHub Pages')}, do ${L('https://cli.github.com/manual/gh_auth_login', 'GitHub CLI')} e do ${L('https://modelcontextprotocol.io/docs/develop/build-server', 'MCP')}. Os nomes dos botões podem mudar. Os pedidos ainda não foram testados de ponta a ponta num PC novo.`
  }
];
