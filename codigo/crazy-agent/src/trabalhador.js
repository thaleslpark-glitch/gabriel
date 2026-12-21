// TRABALHADOR do Crazy Agent: roda nos DOIS PCs (Thales e Gabriel).
// Busca na central as tarefas do seu PC, executa com o Antigravity em modo headless
// (agy -p ... --dangerously-skip-permissions) e devolve a resposta para o WhatsApp.
// Toda vez que o agente esbarra numa permissão, isso volta como "bug" para a central.
import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { carregarConfig, chamarCentral, resolverCaminho, log, esperar } from './comum.js';

const cfg = carregarConfig();
const tb = cfg.trabalhador || {};
const PC = process.env.CRAZY_PC || tb.nomePc;
if (!PC) { console.error('Defina trabalhador.nomePc no config.json'); process.exit(1); }
const ARQ_CONVERSAS = resolverCaminho(`./dados/conversas-${PC}.json`);
fs.mkdirSync(path.dirname(ARQ_CONVERSAS), { recursive: true });

// Linhas do stderr do agy que indicam permissão negada ou pedida.
const SINAIS_PERMISSAO = /(permission|permiss[aã]o|denied|negad|not allowed|approval|aprova|requires? review|soft[- ]?den)/i;

function lerConversas() {
  try { return JSON.parse(fs.readFileSync(ARQ_CONVERSAS, 'utf8')); } catch { return {}; }
}
function salvarConversa(origem, id) {
  const c = lerConversas();
  if (id) c[origem] = id; else delete c[origem];
  fs.writeFileSync(ARQ_CONVERSAS, JSON.stringify(c, null, 2));
}

// Descobre como chamar o agy. No Windows, .exe recebe o pedido por argumento;
// .cmd/.ps1 precisam de shell, então o pedido vai pela entrada padrão (sem risco de injeção).
function planoDeExecucao() {
  const cmd = tb.comandoAgente || 'agy';
  let modo = tb.modoEntrada || 'auto';
  let caminho = cmd;
  if (process.platform === 'win32') {
    try { caminho = execFileSync('where', [cmd], { encoding: 'utf8' }).split(/\r?\n/).find(Boolean) || cmd; } catch { /* usa o nome */ }
  }
  const ext = path.extname(caminho).toLowerCase();
  const precisaShell = process.platform === 'win32' && ['.cmd', '.bat', '.ps1'].includes(ext);
  if (modo === 'auto') modo = precisaShell ? 'stdin' : 'arg';
  if (precisaShell && caminho.includes(' ')) caminho = `"${caminho}"`;
  return { caminho, modo, precisaShell };
}
const PLANO = planoDeExecucao();

// "cria um app...", "faz um site...", "monta uma ferramenta..." → modo criação.
const PEDIDO_CRIACAO = /\b(cri[aeo]\w*|fa[zç]\w*|fa[çc]a|mont[ae]\w*|desenvolv\w*|ger[ae]\w*|constr[oó]i\w*|program[ae]\w*)\b[\s\S]*\b(app|apps|aplicativo|site|p[áa]gina|programa|jogo|ferramenta|extens[ãa]o|script|bot|sistema|dashboard|painel|calculadora|conversor|plugin)\b/i;

// "faz um post / roteiro / thumbnail / carrossel / corte de vídeo..." → modo conteúdo.
const PEDIDO_CONTEUDO = /\b(posts?|legendas?|roteiros?|thumbs?|thumbnails?|capas?|carross?[ée]is|carross?el|reels?|shorts?|tiktok|stories|story|cortes?|v[íi]deos?|vinhetas?|calend[áa]rio|hashtags?|copy|newsletter|youtube|instagram|feed|banner|flyer|an[úu]ncio|logo)\b/i;

function montarPedido(t) {
  const base = tb.pastaTrabalho || process.cwd();
  const criacao = PEDIDO_CRIACAO.test(t.texto);
  const conteudo = !criacao && PEDIDO_CONTEUDO.test(t.texto);
  const hoje = new Date().toISOString().slice(0, 10);
  const linhas = [
    `Você é o ${cfg.nomeAgente}, um agente autônomo rodando no PC de ${PC} (Windows).`,
    `${t.origem} pediu pelo WhatsApp o que está em PEDIDO. Entenda a intenção e entregue pronto, sem pedir confirmação nem fazer perguntas:`,
    'quando faltar detalhe, escolha o mais sensato e diga no fim o que escolheu.',
    'Se algo exigir permissão, login ou aprovação que você não tem, NÃO pare: siga pelo caminho que der e, no fim,',
    'escreva uma linha começando com "PERMISSAO:" dizendo exatamente o que faltou (é tratado como bug a corrigir).',
  ];
  if (criacao) {
    linhas.push(
      '',
      'É um pedido de CRIAÇÃO. Faça assim:',
      `1. Crie uma pasta nova em ${path.join(base, 'Apps')}\\<nome-curto-sem-espaços> (você escolhe o nome).`,
      '2. Construa o app completo e funcionando. Prefira um único index.html com HTML/CSS/JS (abre em qualquer PC e no celular);',
      '   use Node ou Python só se a função exigir (arquivos, áudio/vídeo, internet sem CORS etc.). Visual bonito e em português.',
      '3. Teste de verdade: rode, abra, confira que não há erro. Corrija até funcionar.',
      '4. Crie "abrir.bat" na pasta, que abre/inicia o app com dois cliques. Se tiver dependências, "abrir.bat" instala na primeira vez.',
      '5. Gere um .zip da pasta (sem node_modules, .venv ou arquivos grandes) ao lado dela.',
      '6. Resposta final, curta: o que o app faz, onde está, como abrir. Depois, uma linha "ARQUIVO: <caminho completo>" para o .zip',
      '   e outra para o index.html, se existir. Esses arquivos serão enviados no WhatsApp.',
    );
  } else if (conteudo) {
    linhas.push(
      '',
      'É um pedido de CRIAÇÃO DE CONTEÚDO. Faça assim:',
      `1. Trabalhe numa pasta nova: ${path.join(base, 'Conteudo')}\\${hoje}-<tema-curto>.`,
      '2. TEXTO (roteiro, legenda, hashtags, copy, calendário): escreva pronto para colar, em conteudo.md, e repita o texto principal na resposta.',
      '   Roteiro de vídeo: gancho nos 3 primeiros segundos, cenas numeradas com fala + o que aparece na tela + duração, e chamada final.',
      '3. IMAGEM (post 1080x1350, carrossel 1080x1350 por lâmina, story/reels 1080x1920, thumbnail 1280x720, banner): monte cada arte em HTML/CSS',
      '   e exporte para PNG com o navegador sem janela, por exemplo:',
      '   "msedge --headless=new --disable-gpu --hide-scrollbars --screenshot=<saida.png> --window-size=1080,1350 <arte.html>" (ou chrome).',
      '   Texto grande e legível no celular, contraste forte, no máximo 2 fontes. Confira o PNG gerado antes de entregar.',
      '4. VÍDEO (cortes, vertical 9:16, legenda queimada, vinheta, trilha): use ffmpeg (se faltar, instale: winget install Gyan.FFmpeg).',
      '   Vertical: 1080x1920. Legendas: gere .srt quando houver transcrição; sem transcrição disponível, avise com PERMISSAO.',
      '5. Use só material da própria pessoa ou que ela tenha direito de usar. Não baixe conteúdo de outras pessoas para repostar.',
      '6. Resposta final: o texto pronto e, para cada arquivo que ela vai postar, uma linha "ARQUIVO: <caminho completo>" (até 10).',
    );
  } else {
    linhas.push('Se gerar algum arquivo que a pessoa vá querer receber, termine com uma linha "ARQUIVO: <caminho completo>" para cada um.');
  }
  linhas.push('Responda em português do Brasil, curto, com o resultado final (o texto vai para o WhatsApp).', '', `PEDIDO: ${t.texto}`);
  return linhas.join('\n');
}

const MIME = { '.zip': 'application/zip', '.html': 'text/html', '.pdf': 'application/pdf', '.mp3': 'audio/mpeg', '.mp4': 'video/mp4', '.png': 'image/png', '.jpg': 'image/jpeg', '.txt': 'text/plain', '.exe': 'application/octet-stream', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.mov': 'video/quicktime', '.wav': 'audio/wav', '.md': 'text/markdown', '.srt': 'text/plain', '.csv': 'text/csv' };
const LIMITE_ARQUIVO = 30 * 1024 * 1024;

function coletarArquivos(texto) {
  const arquivos = [], avisos = [];
  for (const m of String(texto).matchAll(/^\s*ARQUIVO:\s*(.+?)\s*$/gim)) {
    const caminho = m[1].replace(/^["'`]|["'`]$/g, '');
    try {
      const st = fs.statSync(caminho);
      if (!st.isFile()) continue;
      if (st.size > LIMITE_ARQUIVO) { avisos.push(`${path.basename(caminho)} é grande demais para o WhatsApp (${Math.round(st.size / 1e6)} MB); está em ${caminho}`); continue; }
      arquivos.push({ nome: path.basename(caminho), mime: MIME[path.extname(caminho).toLowerCase()], base64: fs.readFileSync(caminho).toString('base64') });
    } catch { avisos.push(`não achei ${caminho}`); }
  }
  return { arquivos: arquivos.slice(0, 10), avisos };
}

function msTempoLimite() {
  const m = String(tb.tempoLimite || '20m').match(/^(\d+)\s*([smh])$/);
  if (!m) return 20 * 60_000;
  return Number(m[1]) * { s: 1000, m: 60_000, h: 3_600_000 }[m[2]];
}

function extrairResposta(saida, modo) {
  const objs = [];
  for (const linha of saida.split(/\r?\n/)) {
    const l = linha.trim();
    if (l.startsWith('{')) { try { objs.push(JSON.parse(l)); } catch { /* ignora */ } }
  }
  if (!objs.length) { try { objs.push(JSON.parse(saida)); } catch { /* texto puro */ } }
  const fim = [...objs].reverse().find((o) => o.response !== undefined || o.event === 'result' || o.type === 'result' || o.status) || null;
  if (!fim) return { texto: saida.trim(), status: null, conversa: null };
  const texto = fim.response ?? fim.result?.response ?? fim.result ?? fim.message?.content ?? '';
  const conversa = fim.conversation_id || objs.find((o) => o.conversation_id)?.conversation_id || null;
  return { texto: typeof texto === 'string' ? texto : JSON.stringify(texto), status: fim.status || null, conversa, erro: fim.error };
}

function executarAgente(t) {
  return new Promise((resolver) => {
    const conversas = lerConversas();
    if (t.novaConversa) delete conversas[t.origem];
    const conv = conversas[t.origem];
    const args = [...(tb.argsExtras || [])];
    if (tb.tempoLimite) args.push('--print-timeout', tb.tempoLimite);
    if (conv && /^[\w-]+$/.test(conv)) args.push('--conversation', conv);
    const pedido = montarPedido(t);
    if (PLANO.modo === 'stdin') args.push('--input-format', 'stream-json', '--output-format', 'stream-json');
    else args.push('--output-format', 'json', '-p', pedido); // o pedido vai por último

    const filho = spawn(PLANO.caminho, args, {
      cwd: tb.pastaTrabalho || process.cwd(),
      shell: PLANO.precisaShell,
      stdio: ['pipe', 'pipe', 'pipe'],
      env: { ...process.env, CRAZY_PC: PC, CRAZY_TAREFA: t.id },
      windowsHide: true,
    });
    let out = '', err = '';
    filho.stdout.on('data', (d) => {
      out += d;
      // no modo stream, fecha a entrada quando chega o resultado
      if (PLANO.modo === 'stdin' && /"(event|type)"\s*:\s*"result"/.test(String(d))) filho.stdin.end();
    });
    filho.stderr.on('data', (d) => { err += d; });
    if (PLANO.modo === 'stdin') filho.stdin.write(JSON.stringify({ event: 'user', message: { content: pedido } }) + '\n');
    else filho.stdin.end(); // evita o travamento conhecido do agy -p com stdin aberto

    const matar = setTimeout(() => { err += '\n[crazy] tempo limite estourado, processo encerrado'; filho.kill(); }, msTempoLimite() + 60_000);
    filho.on('error', (e) => { clearTimeout(matar); resolver({ codigo: -1, out, err: err + `\n[crazy] não consegui rodar "${PLANO.caminho}": ${e.message}` }); });
    filho.on('close', (codigo) => { clearTimeout(matar); resolver({ codigo, out, err }); });
  });
}

async function processar(t) {
  log(PC, `executando tarefa ${t.id}: ${t.texto.slice(0, 80)}`);
  const inicio = Date.now();
  // aviso de andamento a cada 4 minutos, para ninguém achar que travou
  const andamento = setInterval(() => {
    const min = Math.round((Date.now() - inicio) / 60000);
    chamarCentral(cfg, 'POST', '/progresso', { id: t.id, texto: `Ainda trabalhando no PC ${PC} (${min} min)...` }).catch(() => {});
  }, 4 * 60_000);
  let resultado;
  try { resultado = await executarAgente(t); } finally { clearInterval(andamento); }
  const { codigo, out, err } = resultado;
  const r = extrairResposta(out, PLANO.modo);
  if (r.conversa) salvarConversa(t.origem, r.conversa);

  const permissoes = [];
  for (const linha of err.split(/\r?\n/)) if (SINAIS_PERMISSAO.test(linha)) permissoes.push(linha.trim());
  for (const linha of String(r.texto).split(/\r?\n/)) if (/^\s*PERMISS[AÃ]O:/i.test(linha)) permissoes.push(linha.trim());
  if (r.status === 'WAITING') permissoes.push('o agente ficou esperando aprovação (status WAITING)');

  let texto = String(r.texto || '').trim();
  if (!texto) {
    texto = codigo === 0
      ? 'O agy terminou sem devolver texto. Pode ser o bug conhecido do "agy -p" sem terminal: atualize o agy e veja o LEIA-ME.'
      : `O agy falhou (código ${codigo}).\n${(r.erro?.message || r.erro || err).toString().slice(-1200)}`;
  }
  const status = codigo === 0 && r.status !== 'ERROR' ? 'ok' : 'erro';
  const { arquivos, avisos } = coletarArquivos(texto);
  texto = texto.replace(/^\s*ARQUIVO:.*$/gim, '').replace(/^\s*PERMISS[AÃ]O:.*$/gim, '').replace(/\n{3,}/g, '\n\n').trim();
  if (arquivos.length) texto += `\n\n📎 ${arquivos.map((a) => a.nome).join(', ')}`;
  if (avisos.length) texto += `\n${avisos.join('\n')}`;
  await chamarCentral(cfg, 'POST', '/resultado', { id: t.id, status, texto, arquivos, permissoes: [...new Set(permissoes)].slice(0, 10) }, { timeoutMs: 120_000 });
  log(PC, `tarefa ${t.id} ${status}${permissoes.length ? `, ${permissoes.length} permissão(ões) virou(aram) bug` : ''}`);
}

log(PC, `${cfg.nomeAgente}: trabalhador do PC "${PC}" ligado. Central: ${tb.urlCentral}. Agente: ${PLANO.caminho} (modo ${PLANO.modo})`);
let falhas = 0;
for (;;) {
  try {
    const t = await chamarCentral(cfg, 'GET', `/proxima?pc=${encodeURIComponent(PC)}`, null, { timeoutMs: 40_000 });
    if (falhas) log(PC, 'reconectado à central');
    falhas = 0;
    if (t) await processar(t).catch((e) => log(PC, 'erro na tarefa:', e.message));
  } catch (e) {
    falhas++;
    if (falhas === 1 || falhas % 20 === 0) log(PC, `central fora do ar (${e.message}); tentando de novo...`);
    await esperar(Math.min(30_000, 2000 * falhas));
  }
}
