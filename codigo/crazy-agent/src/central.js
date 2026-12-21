// CENTRAL do Crazy Agent: roda em UM PC só (o do Thales).
// - Conecta no WhatsApp (biblioteca baileys, login por QR code, como o WhatsApp Web).
// - Recebe pedidos em linguagem natural do Thales e do Gabriel ("cria um app que...").
// - Guarda uma fila de tarefas por PC; o trabalhador de cada PC busca a sua.
// - Devolve as respostas no WhatsApp e registra cada permissão pedida como bug.
// Uso: node src/central.js            (com WhatsApp)
//      node src/central.js --sem-whatsapp   (teste: você digita as ordens no terminal)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';
import { randomUUID, timingSafeEqual } from 'node:crypto';
import { carregarConfig, resolverCaminho, log, agora } from './comum.js';

const cfg = carregarConfig();
const SEM_WHATSAPP = process.argv.includes('--sem-whatsapp');
const PORTA = cfg.central?.porta || 7777;
const ARQ_BUGS = resolverCaminho(cfg.central?.arquivoBugs || './dados/bugs-permissoes.md');
const PREFIXO_BOT = `🤖 *${cfg.nomeAgente}*`;
const pessoas = cfg.pessoas || {};
const nomesPcs = [...new Set(Object.values(pessoas).map((p) => p.pcPadrao).concat(Object.keys(pessoas)))];

fs.mkdirSync(path.dirname(ARQ_BUGS), { recursive: true });

// ---------- estado ----------
const filas = Object.fromEntries(nomesPcs.map((pc) => [pc, []]));
const esperando = Object.fromEntries(nomesPcs.map((pc) => [pc, []])); // long-poll pendentes
const ultimoContato = {}; // pc -> Date.now()
const tarefas = new Map(); // id -> tarefa

function pcOnline(pc) {
  return ultimoContato[pc] && Date.now() - ultimoContato[pc] < 60_000;
}

function criarTarefa({ destino, texto, origem, responderPara, novaConversa = false }) {
  const t = { id: randomUUID().slice(0, 8), destino, texto, origem, responderPara, novaConversa, criadaEm: agora(), status: 'na fila' };
  tarefas.set(t.id, t);
  const espera = esperando[destino]?.shift();
  if (espera) entregar(espera, t);
  else filas[destino].push(t);
  log('central', `tarefa ${t.id} de ${origem} para o PC ${destino}: ${texto.slice(0, 80)}`);
  return t;
}

function entregar(res, t) {
  t.status = 'executando';
  clearTimeout(res._timer);
  responderJson(res, 200, t);
}

// ---------- bugs de permissão ----------
function proximoNumeroBug() {
  if (!fs.existsSync(ARQ_BUGS)) return 1;
  const m = fs.readFileSync(ARQ_BUGS, 'utf8').match(/^## #(\d+)/gm);
  return m ? Number(m[m.length - 1].slice(4)) + 1 : 1;
}

function registrarBug({ pc, descricao, tarefa }) {
  const desc = descricao.replace(/\n/g, ' ').slice(0, 500);
  // mesmo bug ainda aberto? não duplica, devolve o número dele
  if (fs.existsSync(ARQ_BUGS)) {
    for (const bloco of fs.readFileSync(ARQ_BUGS, 'utf8').split(/^## /m)) {
      if (bloco.includes(`- [ ] ${desc}\n`) && bloco.includes(`PC ${pc}`)) return Number(bloco.match(/^#(\d+)/)?.[1]);
    }
  }
  const n = proximoNumeroBug();
  if (!fs.existsSync(ARQ_BUGS)) {
    fs.writeFileSync(ARQ_BUGS, `# Bugs de permissão do ${cfg.nomeAgente}\n\nCada vez que o agente precisou de permissão, isso é um bug: anote a correção (regra de allow, pasta, login) e marque [x].\n\n`);
  }
  fs.appendFileSync(ARQ_BUGS, `## #${n} — ${agora()} — PC ${pc}\n- [ ] ${desc}${tarefa ? `\n- tarefa: ${tarefa}` : ''}\n\n`);
  log('central', `bug de permissão #${n} (${pc}): ${descricao.slice(0, 100)}`);
  return n;
}

// ---------- WhatsApp ----------
let sock = null;
let meuNumero = '';

function digitos(jid) {
  return String(jid || '').split('@')[0].split(':')[0].replace(/\D/g, '');
}

function pessoaPorNumero(num) {
  for (const [nome, p] of Object.entries(pessoas)) {
    if (num && digitos(p.numero) === num) return nome;
  }
  return null;
}

function jidDe(destino) {
  if (destino === 'grupo') return cfg.central?.grupoWhatsapp || null;
  if (pessoas[destino]) return `${digitos(pessoas[destino].numero)}@s.whatsapp.net`;
  if (String(destino).includes('@')) return destino;
  return null;
}

async function enviarWhatsapp(destino, texto) {
  const corpo = `${PREFIXO_BOT}\n${texto}`;
  const jid = jidDe(destino);
  if (SEM_WHATSAPP || !sock) {
    console.log(`\n📤 [para ${destino}${jid ? ` (${jid})` : ''}]\n${corpo}\n`);
    return;
  }
  if (!jid) throw new Error(`destino desconhecido: ${destino}`);
  await sock.sendMessage(jid, { text: corpo.slice(0, 60000) });
}

async function enviarArquivo(destino, { nome, base64, mime }) {
  const buf = Buffer.from(base64, 'base64');
  const jid = jidDe(destino);
  if (SEM_WHATSAPP || !sock) { console.log(`📎 [para ${destino}] arquivo ${nome} (${buf.length} bytes)`); return; }
  await sock.sendMessage(jid, { document: buf, fileName: nome, mimetype: mime || 'application/octet-stream' });
}

async function avisarTodos(texto) {
  if (cfg.central?.grupoWhatsapp) return enviarWhatsapp('grupo', texto);
  for (const nome of Object.keys(pessoas)) await enviarWhatsapp(nome, texto).catch(() => {});
}

// Entende pedidos em linguagem natural.
// - No PRIVADO com o número do agente: qualquer mensagem é um pedido.
// - No GRUPO: o pedido precisa citar o agente ("crazy, cria um app de ..."), senão é conversa entre vocês.
// - O PC sai do próprio texto: "no PC do Gabriel", "pro Gabriel", "nos dois PCs". Sem isso, vai para o PC de quem pediu.
function citaAgente(texto) {
  const g = cfg.gatilho.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(^|[\\s@])${g}\\b`, 'i').test(texto);
}

function escolherPcs(texto, remetente) {
  const t = texto.toLowerCase();
  if (/\b(nos dois|em ambos|nos 2|todos os pcs|nos dois pcs|em todos)\b/.test(t)) return { pcs: nomesPcs, texto };
  const prefixo = t.match(/^(\S+?)\s*[:,]\s+/);
  if (prefixo && (nomesPcs.includes(prefixo[1]) || ['todos', 'ambos'].includes(prefixo[1]))) {
    return { pcs: nomesPcs.includes(prefixo[1]) ? [prefixo[1]] : nomesPcs, texto: texto.slice(prefixo[0].length) };
  }
  for (const pc of nomesPcs) {
    if (new RegExp(`\\b(pc|computador|m[aá]quina|note|notebook)\\s+(do|da|de)\\s+${pc}\\b|\\b(pro|para o|pra|no)\\s+${pc}\\b`, 'i').test(t)) return { pcs: [pc], texto };
  }
  return { pcs: [pessoas[remetente]?.pcPadrao || remetente], texto };
}

async function tratarOrdem({ remetente, texto, responderPara, emGrupo = false }) {
  let t = texto.trim();
  if (emGrupo && !citaAgente(t)) return; // conversa normal entre vocês dois: o agente não se mete
  const g = cfg.gatilho;
  t = t.replace(new RegExp(`^@?${g}\\b[\\s,:;.!-]*`, 'i'), '').trim();
  const cmd = t.toLowerCase().replace(/[?!.]+$/, '');

  if (!t || ['ajuda', 'help', 'menu', 'oi', 'olá', 'ola'].includes(cmd)) {
    return enviarWhatsapp(responderPara, [
      `Oi! Eu sou o ${cfg.nomeAgente}. É só pedir do jeito que você falaria:`,
      '• "cria um app que converte vídeo em mp3"',
      '• "faz um site simples pra minha playlist"',
      '• "no PC do Gabriel, abre o projeto X e roda os testes"',
      '• "nos dois PCs, atualiza o repositório"',
      '',
      emGrupo ? `No grupo, cite meu nome ("${g}, ...") para eu saber que é comigo.` : 'Aqui no privado, toda mensagem é um pedido.',
      'Atalhos: *status* (PCs online), *bugs* (permissões que faltaram), *novo* (esquecer a conversa anterior).',
    ].join('\n'));
  }
  if (cmd === 'status') {
    const linhas = nomesPcs.map((pc) => `• PC ${pc}: ${pcOnline(pc) ? '🟢 online' : '🔴 offline'}, ${filas[pc].length} na fila`);
    return enviarWhatsapp(responderPara, linhas.join('\n'));
  }
  if (cmd === 'bugs') {
    const txt = fs.existsSync(ARQ_BUGS) ? fs.readFileSync(ARQ_BUGS, 'utf8') : '';
    const abertos = txt.split(/^## /m).filter((b) => b.includes('- [ ]')).slice(-8);
    return enviarWhatsapp(responderPara, abertos.length ? 'Bugs de permissão abertos:\n' + abertos.map((b) => '#' + b.split('\n')[0].slice(1) + '\n' + (b.split('\n')[1] || '')).join('\n') : 'Nenhum bug de permissão aberto. 🎉');
  }

  let novaConversa = false;
  if (/^(novo|esquece|nova conversa)\b/i.test(t)) {
    novaConversa = true;
    t = t.replace(/^(novo|esquece|nova conversa)\b[\s,:;.!-]*/i, '');
    if (!t) return enviarWhatsapp(responderPara, 'Beleza, começamos do zero. O que você quer?');
  }
  const { pcs, texto: pedido } = escolherPcs(t, remetente);

  for (const pc of pcs) {
    const tarefa = criarTarefa({ destino: pc, texto: pedido, origem: remetente, responderPara, novaConversa });
    const ondeTxt = pc === (pessoas[remetente]?.pcPadrao || remetente) ? 'no seu PC' : `no PC do ${pc}`;
    const aviso = pcOnline(pc) ? ' Te aviso quando terminar.' : ` ${ondeTxt === 'no seu PC' ? 'Seu PC' : `O PC do ${pc}`} está desligado agora; começo assim que ele ligar.`;
    await enviarWhatsapp(responderPara, `🛠️ Bora! Fazendo isso ${ondeTxt} (tarefa ${tarefa.id}).${aviso}`);
  }
}

async function iniciarWhatsapp() {
  const baileys = await import('baileys');
  const makeWASocket = baileys.default?.default || baileys.default || baileys.makeWASocket;
  const { useMultiFileAuthState, DisconnectReason, fetchLatestBaileysVersion } = baileys;
  const qrcode = (await import('qrcode-terminal')).default;
  const pino = (await import('pino')).default;

  const pasta = resolverCaminho(cfg.central?.pastaSessaoWhatsapp || './dados/sessao-whatsapp');
  const { state, saveCreds } = await useMultiFileAuthState(pasta);
  let version;
  try { ({ version } = await fetchLatestBaileysVersion()); } catch { /* usa a padrão */ }

  sock = makeWASocket({ auth: state, version, logger: pino({ level: 'warn' }), markOnlineOnConnect: false });
  sock.ev.on('creds.update', saveCreds);
  sock.ev.on('connection.update', ({ connection, lastDisconnect, qr }) => {
    if (qr) {
      console.log('\nEscaneie no celular do número do agente: WhatsApp > Aparelhos conectados > Conectar um aparelho\n');
      qrcode.generate(qr, { small: true });
    }
    if (connection === 'open') {
      meuNumero = digitos(sock.user?.id);
      log('whatsapp', `conectado como ${meuNumero}`);
    }
    if (connection === 'close') {
      const code = lastDisconnect?.error?.output?.statusCode;
      if (code === DisconnectReason.loggedOut) {
        log('whatsapp', `desconectado (logout). Apague a pasta ${pasta} e rode de novo para gerar outro QR.`);
        sock = null;
      } else {
        log('whatsapp', `conexão caiu (${code}); reconectando em 5 s`);
        setTimeout(() => iniciarWhatsapp().catch((e) => log('whatsapp', 'erro', e.message)), 5000);
      }
    }
  });

  sock.ev.on('messages.upsert', async ({ messages, type }) => {
    if (type !== 'notify') return;
    for (const m of messages) {
      try {
        const texto = m.message?.conversation || m.message?.extendedTextMessage?.text || '';
        if (!texto || texto.startsWith('🤖')) continue; // ignora as próprias respostas
        const chat = m.key.remoteJid;
        const emGrupo = chat.endsWith('@g.us');
        if (emGrupo && !cfg.central?.grupoWhatsapp && citaAgente(texto)) {
          log('whatsapp', `ordem num grupo. Para usar este grupo, ponha "grupoWhatsapp": "${chat}" no config.json`);
        }
        if (emGrupo && cfg.central?.grupoWhatsapp && chat !== cfg.central.grupoWhatsapp) continue;

        // Descobre o número de quem mandou (o WhatsApp novo usa @lid; os campos *Alt trazem o número).
        const candidatos = m.key.fromMe ? [sock.user?.id] : [m.key.participantAlt, m.key.remoteJidAlt, m.key.participant, chat];
        const numero = candidatos.filter((j) => j && j.includes('@s.whatsapp.net')).map(digitos)[0] || '';
        const remetente = pessoaPorNumero(numero);
        if (!remetente) {
          if (!emGrupo || citaAgente(texto)) log('whatsapp', `ignorado: ${numero || chat} não está em "pessoas"`);
          continue;
        }
        // Agente rodando no número do próprio Thales: só vale o "conversar comigo mesmo" e o grupo.
        if (m.key.fromMe && !emGrupo && ![meuNumero, digitos(sock.user?.lid)].includes(digitos(chat))) continue;
        // Responder (citar) uma mensagem do agente no grupo também conta como falar com ele.
        const citada = m.message?.extendedTextMessage?.contextInfo?.quotedMessage;
        const respondeuAoAgente = String(citada?.conversation || citada?.extendedTextMessage?.text || '').startsWith('🤖');
        await tratarOrdem({ remetente, texto, responderPara: chat, emGrupo: emGrupo && !respondeuAoAgente });
      } catch (e) {
        log('whatsapp', 'erro ao tratar mensagem:', e.message);
      }
    }
  });
}

// ---------- HTTP (trabalhadores e MCP falam por aqui) ----------
function responderJson(res, status, obj) {
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(obj));
}

function autorizado(req) {
  const a = Buffer.from(String(req.headers.authorization || ''));
  const b = Buffer.from(`Bearer ${cfg.token}`);
  return a.length === b.length && timingSafeEqual(a, b);
}

function lerCorpo(req) {
  return new Promise((ok, erro) => {
    let s = '';
    req.on('data', (c) => { s += c; if (s.length > 80e6) req.destroy(); });
    req.on('end', () => { try { ok(s ? JSON.parse(s) : {}); } catch (e) { erro(e); } });
  });
}

const servidor = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  if (!autorizado(req)) return responderJson(res, 401, { erro: 'token inválido' });
  try {
    // trabalhador pede a próxima tarefa (espera até 25 s)
    if (req.method === 'GET' && url.pathname === '/proxima') {
      const pc = url.searchParams.get('pc');
      if (!filas[pc]) return responderJson(res, 400, { erro: `PC desconhecido: ${pc}. Use um de: ${nomesPcs.join(', ')}` });
      const eraOffline = !pcOnline(pc);
      ultimoContato[pc] = Date.now();
      if (eraOffline) log('central', `PC ${pc} conectou`);
      const t = filas[pc].shift();
      if (t) return entregar(res, t);
      res._timer = setTimeout(() => {
        esperando[pc] = esperando[pc].filter((r) => r !== res);
        res.writeHead(204).end();
      }, 25_000);
      req.on('close', () => { esperando[pc] = esperando[pc].filter((r) => r !== res); clearTimeout(res._timer); });
      esperando[pc].push(res);
      return;
    }
    const corpo = req.method === 'POST' ? await lerCorpo(req) : {};
    if (req.method === 'POST' && url.pathname === '/resultado') {
      const t = tarefas.get(corpo.id);
      if (!t) return responderJson(res, 404, { erro: 'tarefa não existe' });
      t.status = corpo.status || 'feita';
      const bugs = [];
      for (const p of corpo.permissoes || []) bugs.push(registrarBug({ pc: t.destino, descricao: p, tarefa: t.texto.slice(0, 200) }));
      const icone = t.status === 'ok' ? '✅' : '⚠️';
      let msg = `${icone} PC ${t.destino}, tarefa ${t.id}:\n${(corpo.texto || '(sem resposta)').slice(0, 3500)}`;
      if (bugs.length) msg += `\n\n🐞 O agente esbarrou em permissão (bug ${bugs.map((n) => '#' + n).join(', ')}). Ver: *${cfg.gatilho} bugs*`;
      await enviarWhatsapp(t.responderPara, msg);
      for (const a of corpo.arquivos || []) await enviarArquivo(t.responderPara, a).catch((e) => log('whatsapp', `não enviei ${a.nome}: ${e.message}`));
      return responderJson(res, 200, { ok: true, bugs });
    }
    if (req.method === 'POST' && url.pathname === '/progresso') {
      const t = tarefas.get(corpo.id);
      if (t) await enviarWhatsapp(t.responderPara, `⏳ ${String(corpo.texto || '').slice(0, 1000)}`);
      return responderJson(res, 200, { ok: true });
    }
    if (req.method === 'POST' && url.pathname === '/tarefa') {
      if (!filas[corpo.destino]) return responderJson(res, 400, { erro: `PC desconhecido. Use um de: ${nomesPcs.join(', ')}` });
      const t = criarTarefa({ destino: corpo.destino, texto: String(corpo.texto || ''), origem: corpo.origem || 'mcp', responderPara: corpo.responderPara || 'grupo' });
      return responderJson(res, 200, { id: t.id, online: pcOnline(corpo.destino) });
    }
    if (req.method === 'POST' && url.pathname === '/whatsapp') {
      await enviarWhatsapp(corpo.para || 'grupo', String(corpo.texto || ''));
      return responderJson(res, 200, { ok: true });
    }
    if (req.method === 'POST' && url.pathname === '/bug') {
      const n = registrarBug({ pc: corpo.pc || '?', descricao: String(corpo.descricao || '') });
      await avisarTodos(`🐞 Bug de permissão #${n} no PC ${corpo.pc}: ${String(corpo.descricao).slice(0, 300)}`);
      return responderJson(res, 200, { numero: n });
    }
    if (req.method === 'GET' && url.pathname === '/status') {
      return responderJson(res, 200, {
        agente: cfg.nomeAgente,
        whatsapp: SEM_WHATSAPP ? 'desligado (teste)' : sock ? 'ligado' : 'desconectado',
        pcs: Object.fromEntries(nomesPcs.map((pc) => [pc, { online: !!pcOnline(pc), fila: filas[pc].length }])),
      });
    }
    responderJson(res, 404, { erro: 'rota não existe' });
  } catch (e) {
    responderJson(res, 500, { erro: e.message });
  }
});

servidor.listen(PORTA, '0.0.0.0', () => {
  log('central', `${cfg.nomeAgente}: central ouvindo na porta ${PORTA}. PCs: ${nomesPcs.join(', ')}`);
});

if (SEM_WHATSAPP) {
  const quem = Object.keys(pessoas)[0];
  log('central', `modo teste: escreva como se fosse ${quem} no privado do agente (ex.: "cria um app de lista de tarefas")`);
  readline.createInterface({ input: process.stdin }).on('line', (linha) => {
    tratarOrdem({ remetente: quem, texto: linha, responderPara: quem }).catch((e) => log('central', e.message));
  });
} else {
  iniciarWhatsapp().catch((e) => { log('whatsapp', 'falhou ao iniciar:', e.message); });
}
