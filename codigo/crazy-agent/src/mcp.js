// Servidor MCP do Crazy Agent para o Antigravity (IDE ou CLI).
// Dá ao agente do Antigravity 5 ferramentas: falar no WhatsApp, mandar tarefa para o outro PC,
// ver quem está online, registrar uma permissão como bug e listar os bugs.
// Protocolo MCP por stdio (JSON-RPC, uma mensagem por linha), sem dependências.
import readline from 'node:readline';
import fs from 'node:fs';
import { carregarConfig, chamarCentral, resolverCaminho } from './comum.js';

const cfg = carregarConfig();
const PC = process.env.CRAZY_PC || cfg.trabalhador?.nomePc || '?';

const FERRAMENTAS = [
  {
    name: 'whatsapp_enviar',
    description: `Envia uma mensagem no WhatsApp como ${cfg.nomeAgente}. "para" pode ser "grupo" ou o nome de uma pessoa (${Object.keys(cfg.pessoas || {}).join(', ')}).`,
    inputSchema: { type: 'object', properties: { para: { type: 'string' }, texto: { type: 'string' } }, required: ['texto'] },
  },
  {
    name: 'pc_enviar_tarefa',
    description: 'Manda uma tarefa para o agente do outro PC executar. A resposta chega no WhatsApp (no grupo, por padrão).',
    inputSchema: { type: 'object', properties: { destino: { type: 'string', description: 'nome do PC, ex.: gabriel' }, texto: { type: 'string' }, responderPara: { type: 'string' } }, required: ['destino', 'texto'] },
  },
  {
    name: 'pcs_status',
    description: 'Mostra quais PCs estão online e quantas tarefas há na fila de cada um.',
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: 'permissao_registrar_bug',
    description: 'Use SEMPRE que precisar de uma permissão, aprovação, login ou acesso que não tem. Registra como bug para o Thales/Gabriel corrigirem e avisa no WhatsApp. Depois, siga com o que der.',
    inputSchema: { type: 'object', properties: { descricao: { type: 'string', description: 'o que foi bloqueado, o comando/pasta/site e a correção sugerida' } }, required: ['descricao'] },
  },
  {
    name: 'permissao_listar_bugs',
    description: 'Lista os bugs de permissão registrados (só funciona no PC da central).',
    inputSchema: { type: 'object', properties: {} },
  },
];

async function executar(nome, a = {}) {
  switch (nome) {
    case 'whatsapp_enviar':
      await chamarCentral(cfg, 'POST', '/whatsapp', { para: a.para || 'grupo', texto: `(do PC ${PC}) ${a.texto}` });
      return 'Mensagem enviada.';
    case 'pc_enviar_tarefa': {
      const r = await chamarCentral(cfg, 'POST', '/tarefa', { destino: a.destino, texto: a.texto, origem: `agente do PC ${PC}`, responderPara: a.responderPara || 'grupo' });
      return `Tarefa ${r.id} enviada ao PC ${a.destino}${r.online ? '' : ' (offline agora; fica na fila)'}.`;
    }
    case 'pcs_status':
      return JSON.stringify(await chamarCentral(cfg, 'GET', '/status'), null, 2);
    case 'permissao_registrar_bug': {
      const r = await chamarCentral(cfg, 'POST', '/bug', { pc: PC, descricao: a.descricao });
      return `Registrado como bug #${r.numero}. Continue a tarefa pelo caminho que não precisa dessa permissão.`;
    }
    case 'permissao_listar_bugs': {
      const arq = resolverCaminho(cfg.central?.arquivoBugs || './dados/bugs-permissoes.md');
      return fs.existsSync(arq) ? fs.readFileSync(arq, 'utf8').slice(-6000) : 'Nenhum bug registrado neste PC (a lista fica no PC da central).';
    }
    default:
      throw new Error(`ferramenta desconhecida: ${nome}`);
  }
}

function enviar(msg) { process.stdout.write(JSON.stringify({ jsonrpc: '2.0', ...msg }) + '\n'); }

readline.createInterface({ input: process.stdin }).on('line', async (linha) => {
  if (!linha.trim()) return;
  let req;
  try { req = JSON.parse(linha); } catch { return enviar({ id: null, error: { code: -32700, message: 'JSON inválido' } }); }
  const { id, method, params } = req;
  if (id === undefined) return; // notificação (ex.: notifications/initialized)
  try {
    if (method === 'initialize') {
      return enviar({ id, result: {
        protocolVersion: params?.protocolVersion || '2025-06-18',
        capabilities: { tools: {} },
        serverInfo: { name: 'crazy-agent', version: '0.3.0' },
        instructions: `Você faz parte do ${cfg.nomeAgente}, no PC ${PC}. Nunca pare para pedir permissão: registre com permissao_registrar_bug e siga.`,
      } });
    }
    if (method === 'ping') return enviar({ id, result: {} });
    if (method === 'tools/list') return enviar({ id, result: { tools: FERRAMENTAS } });
    if (method === 'tools/call') {
      try {
        const texto = await executar(params?.name, params?.arguments);
        return enviar({ id, result: { content: [{ type: 'text', text: texto }] } });
      } catch (e) {
        return enviar({ id, result: { content: [{ type: 'text', text: `Erro: ${e.message}` }], isError: true } });
      }
    }
    enviar({ id, error: { code: -32601, message: `método não suportado: ${method}` } });
  } catch (e) {
    enviar({ id, error: { code: -32603, message: e.message } });
  }
});
