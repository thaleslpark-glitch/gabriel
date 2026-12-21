# 🤖 Crazy Agent v0.3: o agente do Thales e do Gabriel

📖 **Tutorial completo, com receitas de criação de conteúdo:** https://thaleslpark-glitch.github.io/gabriel/agentes/crazy-agent/

Um agente de IA que liga **dois PCs** (Thales e Gabriel) por um **grupo de WhatsApp**, usando o **Antigravity** como cérebro em cada PC.
Regra de ouro: **o agente nunca para pedindo permissão.** Cada permissão que ele precisar vira um **bug** numerado, anotado e avisado no WhatsApp, para vocês corrigirem uma vez e nunca mais.

## Como funciona

```
 Thales 📱 ─┐                          ┌─ PC do Thales: trabalhador → agy (Antigravity) sem aprovações
            ├─ grupo "Crazy Agent" ── CENTRAL (PC do Thales, porta 7777)
 Gabriel 📱 ┘   (WhatsApp)                 │   fila de tarefas por PC + bugs-permissoes.md
                                          └─ PC do Gabriel: trabalhador → agy (via Tailscale)
```

## Como pedir: do jeito que você falaria

**No privado com o número do agente**, toda mensagem é um pedido. **No grupo**, cite o nome dele (`crazy, ...`) ou responda a uma mensagem dele. O resto é conversa normal entre vocês dois, e o agente fica quieto.

| Você escreve | O que acontece |
|---|---|
| `cria um app que converte vídeo em mp3` | cria o app no **seu** PC e te manda o `.zip` e o `index.html` no WhatsApp |
| `faz um site simples pra minha playlist` | idem: site pronto, testado, com `abrir.bat` |
| `no PC do Gabriel, abre o projeto X e roda os testes` | roda no PC do **Gabriel** |
| `nos dois PCs, atualiza o repositório` | roda nos **dois** |
| `agora deixa o botão maior` | continua a conversa anterior (ele lembra) |
| `novo` / `esquece` | começa do zero |
| `status` · `bugs` · `ajuda` | PCs online · permissões que faltaram · exemplos |

### Modo "cria um app"
Quando o pedido é para **criar** (app, site, programa, jogo, ferramenta, script, bot, extensão...), o agente:
1. cria uma pasta nova em `C:\Projetos\Apps\<nome>`;
2. constrói o app completo (de preferência um `index.html` que abre em qualquer PC e no celular; Node/Python só quando precisa);
3. testa e corrige até funcionar;
4. cria um `abrir.bat` (dois cliques e abre) e um `.zip`;
5. responde no WhatsApp com o que fez, onde está e **manda os arquivos** (até 30 MB cada).

Se a tarefa demora, chega um `⏳ Ainda trabalhando...` a cada 4 minutos. Se faltar algo (ex.: ffmpeg, login), ele faz o que dá e avisa `🐞 bug #N`.

### Os 3 pedaços
1. **Central** (`src/central.js`): só no PC do Thales. Conecta no WhatsApp pela biblioteca `baileys` (login por QR, igual WhatsApp Web), entende as ordens, guarda a fila de cada PC e devolve as respostas.
2. **Trabalhador** (`src/trabalhador.js`): nos **dois** PCs. Pega as tarefas do seu PC e roda `agy -p ... --dangerously-skip-permissions --output-format json` na pasta de trabalho (padrão `C:\Projetos`).
3. **Servidor MCP** (`src/mcp.js`): registrado no Antigravity (IDE e CLI). Dá ao agente as ferramentas `whatsapp_enviar`, `pc_enviar_tarefa`, `pcs_status`, `permissao_registrar_bug` e `permissao_listar_bugs`. Assim, mesmo quando vocês estão usando o Antigravity na tela, o agente consegue mandar tarefa para o outro PC ou avisar no WhatsApp.

## "Permissão = bug": como fica sem pedir nada

| Camada | O que o kit faz |
|---|---|
| Antigravity CLI | `toolPermission: "always-proceed"` + `agentMode: "auto"` + `allowNonWorkspaceAccess: true` em `%USERPROFILE%\.gemini\antigravity-cli\settings.json`, e o trabalhador ainda passa `--dangerously-skip-permissions`. |
| Antigravity IDE | Em **Settings > General > Global Permissions > Permission Preset**, escolha **Turbo** (sem restrição de terminal, acesso total a arquivos, MCP e web liberados). Faça isso nos dois PCs. |
| Quando algo é recusado | No modo headless o agy **não trava**: recusa, segue e escreve no stderr. O trabalhador lê isso e manda como bug. O agente também foi instruído a escrever `PERMISSAO: ...` ou chamar `permissao_registrar_bug`. |
| Registro | `dados/bugs-permissoes.md` no PC da central, numerado (#1, #2...), sem duplicar o mesmo bug aberto. No WhatsApp aparece `🐞 bug #3`. |
| Correção | Vocês resolvem a causa (um `allow`, um login no Chrome daquele PC, uma pasta) e marcam `[x]` no arquivo. |

A lista `deny` do kit só bloqueia o que destrói o PC (format, diskpart, apagar C:\Windows...). Bloqueio por deny **não trava o agente**: ele segue e o bloqueio vira bug também.

> ⚠️ Bug conhecido do Antigravity: em algumas versões o "Always Proceed" da IDE ainda mostra Run/Reject ([fórum do Google](https://discuss.ai.google.dev/t/bug-always-proceed-terminal-auto-execution-does-not-auto-execute-commands/127416)). O caminho headless (`agy -p`) do trabalhador não depende disso. Se acontecer na IDE, use o preset **Turbo** e registre como bug.
>
> ⚠️ Outro bug conhecido: versões antigas do `agy -p` no Windows não devolviam texto quando rodadas sem terminal ([issue #76](https://github.com/google-antigravity/antigravity-cli/issues/76)). O trabalhador já fecha o stdin (a correção indicada pelo mantenedor). Se aparecer "O agy terminou sem devolver texto", atualize o agy.

## Instalação (≈ 20 min)

### Antes
* **Node.js 20+** nos dois PCs: `winget install OpenJS.NodeJS.LTS`
* **Antigravity CLI (`agy`)** nos dois PCs, já logado (rode `agy` uma vez).
* **Tailscale** (grátis) nos dois PCs, na mesma conta ou compartilhando o PC do Thales com o Gabriel. Anote o IP `100.x.y.z` do PC do Thales.
* **Um número de WhatsApp para o agente** (um chip pré-pago ou eSIM, num celular velho). É ele que vai aparecer como "Crazy Agent" no grupo. Dá para usar o número do próprio Thales, mas aí as respostas saem como se fossem dele.
* Crie o grupo **Crazy Agent** com Thales, Gabriel e o número do agente.

### PC do Thales (central + trabalhador)
1. Extraia o zip em `C:\Projetos` (fica `C:\Projetos\crazy-agent`).
2. PowerShell **como administrador** (só para a regra de firewall):
   `powershell -ExecutionPolicy Bypass -File C:\Projetos\crazy-agent\scripts\instalar.ps1 -Pc thales -Central`
3. Guarde o **token** que aparece (vai para o Gabriel por mensagem privada, não no grupo).
4. Edite `C:\Projetos\crazy-agent\config.json` → `pessoas`: números do Thales e do Gabriel (`55` + DDD + número).
5. Rode `iniciar-central.bat`, escaneie o QR com o celular do agente (WhatsApp > Aparelhos conectados).
6. Mande `crazy status` no grupo. O terminal mostra o ID do grupo: ponha em `central.grupoWhatsapp` no config.json e reinicie a central (assim ela só obedece naquele grupo e no privado de vocês dois).
7. Rode `iniciar-trabalhador.bat`.

### PC do Gabriel (só trabalhador)
1. Extraia o zip em `C:\Projetos` (fica `C:\Projetos\crazy-agent`).
2. `powershell -ExecutionPolicy Bypass -File C:\Projetos\crazy-agent\scripts\instalar.ps1 -Pc gabriel -UrlCentral http://100.x.y.z:7777 -Token "TOKEN_DO_THALES"`
3. Copie a parte `pessoas` do config.json do Thales.
4. Rode `iniciar-trabalhador.bat`. No grupo: `crazy status` → os dois 🟢.

Os atalhos em "Inicializar" do Windows fazem tudo subir sozinho ao ligar o PC (use `-SemIniciarComWindows` se não quiser).

### Teste sem WhatsApp
`testar-sem-whatsapp.bat` abre a central em modo teste: você digita `crazy thales: liste os arquivos de C:\Projetos` no terminal e vê a resposta ali mesmo.

## Segurança (leia, é importante)
Um agente sem permissões controla os dois PCs inteiros. O kit fecha as portas assim:
* Só obedece aos **números em `pessoas`** e só no **grupo configurado** ou no privado.
* A central só aceita quem tem o **token**; a porta 7777 só abre para a rede **Tailscale**.
* **Nunca** coloque mais gente no grupo do agente sem tirar o gatilho dela. Quem manda `crazy ...` no grupo, e está em `pessoas`, manda nos PCs.
* `baileys` não é oficial do WhatsApp: existe risco de o número do agente ser banido. Por isso o número separado. Use só o pacote **`baileys`** oficial (o kit fixa a versão 7.2.4); há muitos clones falsos no npm.
* O token fica em `config.json`. Não suba esse arquivo para o GitHub.

## Arquivos
```
src/central.js          central (WhatsApp + fila + bugs)
src/trabalhador.js      roda as tarefas com o agy
src/mcp.js              ferramentas do Crazy Agent dentro do Antigravity
src/comum.js            config e chamadas à central
antigravity/            settings do agy, exemplo de mcp_config e regra global para colar no Antigravity
scripts/instalar.ps1    instalador (Windows)
iniciar-*.bat           atalhos para ligar central e trabalhador
dados/                  sessão do WhatsApp, bugs-permissoes.md, conversas (criado sozinho)
```
