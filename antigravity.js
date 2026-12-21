// Dicas de Antigravity. Cada seção tem cartas: t = título, d = explicação (HTML), p = pedido para copiar,
// arq + cod = exemplo de arquivo. Conferido na documentação oficial (antigravity.google/docs) em 21/12/2026.
const LA = (u, t) => `<a href="${u}" target="_blank" rel="noopener">${t}</a>`;
window.ANTIGRAVITY = [
  {
    id: 'pedir', titulo: 'Como pedir', golpe: 'Golpe básico',
    intro: 'Um bom pedido tem quatro partes: o que você quer, onde fica, como saber que deu certo e o que ele não pode fazer.',
    cartas: [
      {
        t: 'A fórmula dos quatro tempos',
        d: 'Diga o objetivo, a pasta, a prova de que funcionou e os limites. Sem a prova, ele para no "acho que deu certo".',
        p: 'Objetivo: [O QUE EU QUERO, EM UMA FRASE].\nOnde: C:\\Projetos\\[PASTA].\nPronto quando: [O QUE EU VOU VER FUNCIONANDO, por exemplo "abre no celular e o placar soma os gols"].\nLimites: não apague nada que já existe, não instale nada sem me dizer o que é e responda em português simples.'
      },
      {
        t: 'Tarefa grande? Planeje antes',
        d: 'Digite <code>/plan</code> antes do pedido. O agente analisa, faz perguntas e entrega um <b>Implementation Plan</b>. Ele só começa quando você clica em <b>Proceed</b>.',
        p: '/plan Quero transformar meu jogo em C:\\Projetos\\meu-jogo num torneio com 8 times e chaveamento. Antes de mexer, me mostre o plano em passos curtos e o que pode quebrar.'
      },
      {
        t: 'Uma mudança por vez',
        d: 'Pedidos pequenos erram menos. Diga o que viu e o que queria ver, como "a bola atravessa a trave; quero que ela bata e volte".'
      },
      {
        t: 'Fez besteira? Mande o erro inteiro',
        d: 'Copie a mensagem de erro toda, não só a última linha. E peça a causa antes do conserto.',
        p: 'Deu este erro: [COLE O ERRO INTEIRO]\nEu estava fazendo: [O QUE ERA].\nDescubra a causa antes de mudar qualquer coisa, me explique em duas frases, conserte e prove que funcionou.'
      }
    ]
  },
  {
    id: 'revisar', titulo: 'Como revisar', golpe: 'Defesa',
    intro: 'O agente trabalha rápido. Seu papel é conferir o plano, o que ele vai rodar e o resultado.',
    cartas: [
      {
        t: 'Deixe ele pedir licença',
        d: 'Em <b>Settings</b>, as permissões do terminal ficam em <b>Request Review</b> (o padrão): ele pergunta antes de rodar comando. Evite <b>Turbo</b>, que roda tudo sem perguntar e sem caixa de areia. Na <b>Plan Review Policy</b>, use <b>Always Ask</b> para ele esperar você aprovar o plano.'
      },
      {
        t: 'Comente no plano, não brigue no chat',
        d: 'No Implementation Plan e no Walkthrough dá para comentar direto na linha, como num documento. Comente o que quer mudar e depois clique em <b>Proceed</b>.'
      },
      {
        t: 'Leia o Walkthrough',
        d: 'No fim ele escreve um resumo do que mudou, com prints e diferenças de arquivo. Se não tiver prova de que funciona, peça.',
        p: 'Antes de eu aceitar: abra o projeto no navegador, tire um print da tela principal e outro no tamanho de celular, e me diga quais arquivos você mudou e por quê.'
      },
      {
        t: 'Salve antes de mexer grande',
        d: 'Um commit é um ponto de save. Se der ruim, dá para voltar.',
        p: 'Antes de começar, faça um commit de tudo como está agora, com a frase "antes da mudança". Depois faça a mudança e me mostre a diferença.'
      }
    ]
  },
  {
    id: 'skills', titulo: 'Skills: ensine golpes novos ao agente', golpe: 'Técnica secreta',
    intro: 'Uma skill é uma pasta com um arquivo <code>SKILL.md</code>: instruções que o agente lê quando a tarefa combina. Você escreve uma vez e ele usa sempre que precisar.',
    cartas: [
      {
        t: 'Onde ficam',
        d: '<b>Só neste projeto:</b> <code>.agents/skills/nome-da-skill/SKILL.md</code>, dentro da pasta do projeto.<br><b>Em todos os projetos:</b> <code>%USERPROFILE%\\.gemini\\config\\skills\\nome-da-skill\\SKILL.md</code>.<br>A pasta pode ter também <code>scripts/</code>, <code>examples/</code>, <code>references/</code> e <code>resources/</code>.'
      },
      {
        t: 'Como ele escolhe',
        d: 'A cada mensagem o agente só vê o nome e a <b>descrição</b> de cada skill. Se a descrição combinar com o pedido, ele abre o SKILL.md inteiro e segue. Por isso a descrição precisa dizer <b>quando</b> usar. Para chamar na hora, digite <code>/nome-da-skill</code>.'
      },
      {
        t: 'Exemplo: conferir antes de publicar',
        d: 'Esta salva você de publicar senha ou e-mail sem querer. Cole numa pasta <code>.agents/skills/revisar-publicacao/</code>.',
        arq: 'SKILL.md',
        cod: '---\nname: revisar-publicacao\ndescription: Use antes de publicar, dar push ou subir um site para o GitHub Pages. Procura senhas, chaves, e-mails e caminhos do meu PC nos arquivos.\n---\n\n# Revisar antes de publicar\n\n1. Liste os arquivos que vão ficar públicos.\n2. Procure senhas, chaves de API, tokens, e-mails, telefones e caminhos de pastas pessoais do Windows.\n3. Mostre cada achado com arquivo e linha. Não apague nada sozinho.\n4. Só siga para o push quando eu responder "pode publicar".'
      },
      {
        t: 'Exemplo: palpite no papel',
        d: 'Uma skill que guarda seus palpites numa planilha simples e calcula quanto você acertaria, sem dinheiro de verdade.',
        arq: 'SKILL.md',
        cod: '---\nname: palpite-no-papel\ndescription: Use quando eu falar de palpite, odd, aposta ou resultado de jogo. Registra palpites em palpites.csv e calcula acerto e retorno simulado.\n---\n\n# Palpite no papel\n\n- Cada palpite vira uma linha em palpites.csv: data, jogo, palpite, odd, valor fictício, resultado.\n- Chance da odd = 1 / odd. Mostre sempre em porcentagem.\n- Quando eu pedir o balanço, mostre acertos, erros e o lucro ou prejuízo simulado.\n- Nunca diga que um palpite é certo. Lembre que a casa tem margem.'
      },
      {
        t: 'Peça para ele criar a skill',
        d: 'Você não precisa escrever na mão. Descreva o que repete toda hora e peça a skill.',
        p: 'Toda vez que eu crio um jogo, peço as mesmas coisas: funcionar no celular com o dedo, ter placar, ter botão de recomeçar e salvar o recorde. Crie uma skill de workspace em .agents/skills/jogo-de-navegador/SKILL.md com essas regras. A descrição tem que dizer quando usar. Me mostre o arquivo antes de salvar.'
      },
      {
        t: 'Use as skills prontas daqui',
        d: 'Na categoria <a href="#skills">Agentes e skills de IA</a> tem skills do Thales com pedido de instalação pronto, e o <a href="#p-crazy-agent">Crazy Agent</a>, que liga o Antigravity ao WhatsApp. A <b>Conferir pedido</b> faz o agente quebrar um pedido grande em itens e mostrar o que fez e o que faltou.'
      },
      {
        t: 'Dicas de mestre',
        d: 'Uma skill, um trabalho. Corpo curto, com menos de 500 linhas. Escreva os passos em ordem e o que ele <b>não</b> deve fazer. Mudou a skill? No CLI, rode <code>/skills reload</code>; no app, abra uma conversa nova.'
      }
    ]
  },
  {
    id: 'regras', titulo: 'Regras: o jeito da casa', golpe: 'Armadura',
    intro: 'Regras são instruções fixas que valem em toda conversa, como "responda em português". Skill é para uma tarefa; regra é para sempre.',
    cartas: [
      {
        t: 'Onde ficam',
        d: '<b>Neste projeto:</b> um arquivo <code>AGENTS.md</code> ou <code>GEMINI.md</code> na raiz, ou vários em <code>.agents/rules/</code>.<br><b>Em tudo:</b> <code>%USERPROFILE%\\.gemini\\GEMINI.md</code>.<br>Cada arquivo de regra aguenta até uns 24 KB; o resto é cortado.'
      },
      {
        t: 'Quando a regra liga',
        d: 'Em <code>.agents/rules/</code>, a linha <code>trigger</code> do cabeçalho decide: <code>always_on</code> (sempre), <code>model_decision</code> (quando combinar), <code>glob</code> (só em certos arquivos) ou <code>manual</code> (só quando você citar com @).',
        arq: '.agents/rules/portugues.md',
        cod: '---\ntrigger: always_on\n---\n\nResponda sempre em português do Brasil, com palavras simples.\nAntes de cada comando, diga em uma frase o que ele faz.\nNunca apague arquivos sem me perguntar.'
      },
      {
        t: 'E os workflows?',
        d: 'Os workflows (sequências chamadas com <code>/nome</code>) estão sendo aposentados. A documentação manda transformar em skills. Comece direto por skills.'
      }
    ]
  },
  {
    id: 'exemplos', titulo: 'Aprenda com os projetos do site', golpe: 'Treino com o mestre',
    intro: 'Todo projeto daqui tem o código aberto no GitHub. Ler código pronto com o agente ao lado é o jeito mais rápido de aprender.',
    cartas: [
      {
        t: 'Peça um tour pelo Prancheta FC',
        p: 'Baixe https://github.com/thaleslpark-glitch/prancheta-fc para C:\\Projetos\\prancheta-fc. Não mude nada. Me explique como o jogo é organizado: onde fica o loop do jogo, a física da bola e os controles. Use exemplos curtos do próprio código.'
      },
      {
        t: 'Faça uma versão sua',
        p: 'Usando o Prancheta FC em C:\\Projetos\\prancheta-fc só como referência, crie em C:\\Projetos\\penaltis um jogo novo e pequeno de disputa de pênaltis: eu escolho o canto com as setas e o goleiro tenta adivinhar. Funciona no celular com toques. Não copie arquivos inteiros; escreva o seu.'
      },
      {
        t: 'Veja como uma versão mudou',
        d: 'Cada ficha tem <b>Versões antigas</b>. Escolha duas e peça para o agente comparar.',
        p: 'No repositório C:\\Projetos\\prancheta-fc, compare os commits [CÓDIGO ANTIGO] e [CÓDIGO NOVO]. Me diga em linguagem simples o que mudou no jogo e qual parte do código fez isso.'
      },
      {
        t: 'Entenda a matemática das apostas',
        p: 'Abra https://github.com/thaleslpark-glitch/apostas-inteligentes e me explique como o app transforma odd em chance e como calcula a margem da casa. Depois faça um exercício: com as odds 2,10, 3,30 e 3,60, quanto a casa leva?'
      }
    ]
  },
  {
    id: 'cuidados', titulo: 'Cuidados', golpe: 'Escudo',
    cartas: [
      { t: 'Nunca cole senha, código ou chave no chat', d: 'Login é você quem faz, no navegador. O agente não precisa ver.' },
      { t: 'Leia o cartão antes de clicar em permitir', d: 'Se não entender o comando, pergunte "o que isso faz?" antes.' },
      { t: 'A conta grátis tem limite por semana', d: 'Se acabar, espere renovar. Pedidos claros gastam menos.' }
    ],
    nota: `Conferido em 21/12/2026 na documentação oficial: ${LA('https://antigravity.google/docs/skills', 'skills')}, ${LA('https://antigravity.google/docs/rules-workflows', 'regras e workflows')}, ${LA('https://antigravity.google/docs/plan/', 'planejamento')}, ${LA('https://antigravity.google/docs/artifact-review/', 'revisão')} e ${LA('https://antigravity.google/docs/permissions/', 'permissões')}. Os nomes dos botões podem mudar entre versões.`
  }
];
