// Regras da venda, sem tela e sem banco. Testes em testes/regras.test.js.
export const ETAPAS = {
  chamar: 'A chamar', chamei: 'Chamei', conversando: 'Conversando', proposta: 'Proposta',
  fechado: 'Fechado', pago: 'Pago', nao: 'Não quis',
};
export const CAMINHO = ['chamar', 'chamei', 'conversando', 'proposta', 'fechado', 'pago'];
export const ORIGENS = { indicacao: 'Indicação', lista: 'Lista', visita: 'Visita', outro: 'Outro' };

// Dias de espera antes de cada retorno. Proposta: 1, 3 e 7 dias depois do envio.
export const PRAZOS = { chamei: [2], conversando: [1, 3], proposta: [1, 2, 4] };
// Espera depois do último retorno, antes de encerrar.
const ESPERA_FINAL = { chamei: 2, conversando: 3, proposta: 3 };
export const LIMITE_DIA = 30;
export const LIMITE_NOVOS = 15;
export const HORARIO = [9, 18];
export const META = { inicio: '2027-01-01', fim: '2027-01-31', alvo: 10, melhor: 15 };
export const VALOR_PADRAO = 100000; // centavos
export const MENSAL_PADRAO = 10000;

// ---------- datas ("2027-01-02", no horário do aparelho) ----------
export const dataDe = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const abrir = (iso) => { const [a, m, d] = iso.split('-').map(Number); return new Date(a, m - 1, d, 12); };
export const somar = (iso, n) => { const d = abrir(iso); d.setDate(d.getDate() + n); return dataDe(d); };
export const diasEntre = (a, b) => Math.round((abrir(b) - abrir(a)) / 864e5);
export const domingo = (iso) => abrir(iso).getDay() === 0;
export const pularDomingo = (iso) => (domingo(iso) ? somar(iso, 1) : iso);
export const formatar = (iso, o = { day: 'numeric', month: 'short' }) => abrir(iso).toLocaleDateString('pt-BR', o).replace('.', '');
export function quando(iso, hoje) {
  const n = diasEntre(hoje, iso);
  if (n === 0) return 'hoje';
  if (n === 1) return 'amanhã';
  if (n < 0) return `atrasado ${-n} ${n === -1 ? 'dia' : 'dias'}`;
  return n < 7 ? formatar(iso, { weekday: 'long' }) : formatar(iso);
}

// ---------- telefone ----------
// Devolve só números, com 55, ou null se não for um telefone do Brasil.
export function telefone(v) {
  let n = String(v ?? '').replace(/\D/g, '').replace(/^0+/, '');
  if (n.length >= 12 && n.startsWith('55')) n = n.slice(2);
  return /^[1-9]\d(9\d{8}|[2-9]\d{7})$/.test(n) ? `55${n}` : null;
}
export const mostrarTelefone = (t) => (t ? t.replace(/^55(\d\d)(\d{4,5})(\d{4})$/, '($1) $2-$3') : '');
// Com ou sem o nono dígito, é a mesma pessoa.
export const chave = (t) => (t ? t.slice(2, 4) + t.slice(-8) : '');
export const repetido = (lista, t, menos) => (t ? lista.find((c) => c.id !== menos && chave(c.telefone) === chave(t)) : undefined);

// ---------- dinheiro ----------
export const reais = (c) => (c / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: c % 100 ? 2 : 0 });
export function lerReais(v) {
  let s = String(v ?? '').replace(/[R$\s]/gi, '');
  if (!s) return 0;
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
  return /^\d+(\.\d{1,2})?$/.test(s) ? Math.round(Number(s) * 100) : null;
}
export const entrada = (c) => Math.ceil(c.valor / 2);

// ---------- cliente ----------
// randomUUID não existe em endereço http da rede local (teste no celular): aí monta o mesmo formato.
const uuid = () => crypto.randomUUID?.() ?? '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, (x) => (x ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (x / 4)))).toString(16));
export const novo = (d) => ({
  id: uuid(), nome: '', telefone: '', ramo: '', cidade: '', origem: 'outro', site: '', nota: null, avaliacoes: null,
  etapa: 'chamar', vez: 'dele', tentativas: 0, proximo: null, valor: VALOR_PADRAO, mensalidade: MENSAL_PADRAO,
  motivo: '', fechado_em: null, pago_em: null, ordem: 0, historico: [], ...d,
});
const anotar = (c, tipo, texto, agora) => [...c.historico, { tipo, texto, quando: agora.toISOString() }];
const esperar = (hoje, dias) => pularDomingo(somar(hoje, dias));
const comeco = (etapa, hoje) => ({ etapa, vez: 'dele', tentativas: 0, motivo: '', proximo: PRAZOS[etapa] ? esperar(hoje, PRAZOS[etapa][0]) : null });

// Cada ação devolve o cliente mudado. O original não muda, e por isso dá para desfazer.
export const ACOES = {
  // Mensagem enviada: primeiro contato, retorno ou resposta, conforme a etapa.
  enviei(c, { hoje, agora }) {
    if (c.etapa === 'chamar') return { ...c, ...comeco('chamei', hoje), historico: anotar(c, 'novo', 'Primeira mensagem enviada', agora) };
    if (c.vez === 'minha') return { ...c, ...comeco(c.etapa, hoje), historico: anotar(c, 'resposta', 'Você respondeu', agora) };
    if (!PRAZOS[c.etapa]) return { ...c, proximo: c.etapa === 'fechado' ? esperar(hoje, 2) : c.proximo, historico: anotar(c, 'resposta', 'Mensagem enviada', agora) };
    const t = c.tentativas + 1;
    return { ...c, tentativas: t, proximo: esperar(hoje, PRAZOS[c.etapa][t] ?? ESPERA_FINAL[c.etapa]),
      historico: anotar(c, c.etapa === 'chamei' ? 'retorno' : 'resposta', `${t}º retorno enviado`, agora) };
  },
  respondeu: (c, { hoje, agora }) => ({ ...c, etapa: ['chamar', 'chamei', 'nao'].includes(c.etapa) ? 'conversando' : c.etapa, vez: 'minha', tentativas: 0, motivo: '', proximo: hoje, historico: anotar(c, 'dele', 'Respondeu você', agora) }),
  proposta: (c, { hoje, agora }) => ({ ...c, ...comeco('proposta', hoje), historico: anotar(c, 'resposta', `Proposta enviada: ${reais(c.valor)}`, agora) }),
  fechou: (c, { hoje, agora, valor = c.valor, mensalidade = c.mensalidade }) => ({ ...c, ...comeco('fechado', hoje), valor, mensalidade, fechado_em: hoje, pago_em: null, historico: anotar(c, 'dinheiro', `Pagou a entrada: ${reais(entrada({ valor }))}`, agora) }),
  pagou: (c, { hoje, agora }) => ({ ...c, ...comeco('pago', hoje), fechado_em: c.fechado_em ?? hoje, pago_em: hoje, historico: anotar(c, 'dinheiro', `Pagou o restante: ${reais(c.valor - entrada(c))}`, agora) }),
  naoQuis: (c, { hoje, agora, motivo = 'recusou' }) => ({ ...c, ...comeco('nao', hoje), motivo, historico: anotar(c, 'etapa', `Encerrado: ${motivo}`, agora) }),
  adiar: (c, { data }) => ({ ...c, proximo: data ? pularDomingo(data) : null }),
  registrar(c, { hoje, agora, tipo, texto }) {
    const h = { historico: anotar(c, tipo, texto, agora) };
    return tipo !== 'nota' && c.etapa === 'chamar' ? { ...c, ...comeco('chamei', hoje), ...h } : { ...c, ...h };
  },
  // Correção manual da etapa.
  mover(c, ctx) {
    if (ctx.etapa === c.etapa) return c;
    const base = { ...c, ...comeco(ctx.etapa, ctx.hoje), historico: anotar(c, 'etapa', `Passou para ${ETAPAS[ctx.etapa]}`, ctx.agora) };
    if (ctx.etapa === 'conversando') Object.assign(base, { vez: 'minha', proximo: ctx.hoje });
    if (!['fechado', 'pago'].includes(ctx.etapa)) Object.assign(base, { fechado_em: null, pago_em: null });
    if (ctx.etapa === 'fechado') Object.assign(base, { fechado_em: c.fechado_em ?? ctx.hoje, pago_em: null });
    if (ctx.etapa === 'pago') Object.assign(base, { fechado_em: c.fechado_em ?? ctx.hoje, pago_em: ctx.hoje });
    return base;
  },
};

const venceu = (c, hoje) => !!c.proximo && c.proximo <= hoje;
const acabou = (c) => !!PRAZOS[c.etapa] && c.vez === 'dele' && c.tentativas >= PRAZOS[c.etapa].length;
// Quem não respondeu nem ao retorno: sai da fila sozinho.
export const semResposta = (c, hoje) => c.etapa === 'chamei' && acabou(c) && venceu(c, hoje);
// Quem já conversou não some sozinho: a pessoa decide.
export const decidir = (c, hoje) => ['conversando', 'proposta'].includes(c.etapa) && acabou(c) && venceu(c, hoje);
export const fria = (c) => ['chamar', 'chamei'].includes(c.etapa);

export function contarHoje(lista, hoje) {
  let novos = 0, retornos = 0;
  for (const c of lista) for (const h of c.historico) {
    if (h.tipo !== 'novo' && h.tipo !== 'retorno') continue;
    if (dataDe(new Date(h.quando)) !== hoje) continue;
    if (h.tipo === 'novo') novos++; else retornos++;
  }
  return { novos, retornos, total: novos + retornos };
}

// Ordem da fila: quem espera você, propostas, conversas e cobranças, retornos e, por fim, contatos novos.
export function fila(lista, hoje) {
  const { novos, total } = contarHoje(lista, hoje);
  const grupo = (c) => {
    if (c.vez === 'minha' && ['conversando', 'proposta', 'fechado'].includes(c.etapa)) return 0;
    if (domingo(hoje)) return -1;
    if (c.etapa === 'chamar') return !c.proximo || venceu(c, hoje) ? 4 : -1;
    if (!venceu(c, hoje)) return -1;
    return { proposta: 1, conversando: 2, fechado: 2, chamei: 3 }[c.etapa] ?? -1;
  };
  const g = [[], [], [], [], []];
  for (const c of lista) { const i = grupo(c); if (i >= 0) g[i].push(c); }
  for (const i of [0, 1, 2, 3]) g[i].sort((a, b) => (a.proximo ?? '').localeCompare(b.proximo ?? ''));
  g[4].sort((a, b) => (b.origem === 'indicacao') - (a.origem === 'indicacao') || a.ordem - b.ordem || a.nome.localeCompare(b.nome, 'pt-BR'));
  const sobra = Math.max(0, LIMITE_DIA - total);
  const retornos = g[3].slice(0, sobra);
  const chamar = g[4].slice(0, Math.max(0, Math.min(sobra - retornos.length, LIMITE_NOVOS - novos)));
  return { itens: [...g[0], ...g[1], ...g[2], ...retornos, ...chamar], porTras: g[3].length + g[4].length - retornos.length - chamar.length };
}

export function meta(lista, hoje) {
  const feitos = lista.filter((c) => c.fechado_em && c.fechado_em >= META.inicio && c.fechado_em <= META.fim).length;
  const alvo = feitos >= META.alvo ? META.melhor : META.alvo;
  const dias = hoje > META.fim ? 0 : diasEntre(hoje < META.inicio ? META.inicio : hoje, META.fim) + 1;
  return { feitos, alvo, falta: Math.max(0, alvo - feitos), dias, comecaEm: Math.max(0, diasEntre(hoje, META.inicio)) };
}

// ---------- mensagens ----------
export const MODELOS = {
  primeiro: { nome: 'Primeiro contato', quando: 'Para quem está nas suas listas.', texto: 'Olá, tudo bem? Meu nome é Leonardo e trabalho com criação de sites profissionais para empresas.\n\nEncontrei {negocio} no Google, {nota}, e não achei um site de vocês. Um site próprio ajuda quem está pesquisando a conhecer os serviços, ver fotos e falar direto com vocês pelo WhatsApp.\n\nPosso te apresentar uma ideia pensada para o seu negócio?\n\nSe não tiver interesse, é só me avisar que não escrevo mais.' },
  indicacao: { nome: 'Primeiro contato por indicação', quando: 'Para quem alguém indicou.', texto: 'Olá, tudo bem? Meu nome é Leonardo e trabalho com criação de sites profissionais para empresas. Recebi o seu contato por indicação.\n\nDesenvolvo sites sob medida, do design à publicação, para apresentar bem o negócio e facilitar o contato de novos clientes.\n\nPosso te apresentar uma ideia pensada para {negocio}?' },
  resposta: { nome: 'Resposta', quando: 'Para quem respondeu e quer conversar.', texto: 'Obrigado por responder! Para eu te apresentar uma ideia que combine com {negocio}, me conta duas coisas:\n\n1. Quais serviços você mais quer destacar?\n2. O que você espera do site: mais contatos, mostrar seu trabalho ou outra coisa?' },
  retorno: { nome: 'Retorno', quando: 'Para quem parou de responder.', texto: 'Olá! Conseguiu ver minha última mensagem? Se fizer sentido ter um site profissional para {negocio}, posso te explicar como funciona em poucos minutos.\n\nSe não for o momento, sem problema, é só me avisar.' },
  proposta: { nome: 'Proposta', quando: 'Preço e condições.', texto: 'Olá! Segue a proposta para {negocio}:\n\n• Criação do site com design próprio, apresentando serviços, fotos, localização e botão de WhatsApp\n• Versão para celular e computador\n• Investimento: {valor}, sendo {entrada} para começar e {restante} na entrega\n• Mensalidade: {mensalidade}, com hospedagem e pequenas mudanças\n\nPodemos começar?' },
  fechamento: { nome: 'Resposta sobre a proposta', quando: 'Para quem respondeu depois de receber o preço.', texto: 'Obrigado por responder! Se estiver tudo certo com a proposta, começamos com a entrada de {entrada}. Posso te mandar o Pix?\n\nSe ficou alguma dúvida, pode me perguntar.' },
  restante: { nome: 'Cobrar o restante', quando: 'Para quando o site estiver pronto.', texto: 'Oi! O site de {negocio} está pronto. Falta a segunda parte, de {restante}, para concluir a entrega. Posso te mandar o Pix?' },
};
export function preencher(texto, c) {
  const nota = c.nota && c.avaliacoes ? `com nota ${Number(c.nota).toLocaleString('pt-BR', { minimumFractionDigits: 1 })} em ${Number(c.avaliacoes).toLocaleString('pt-BR')} avaliações` : '';
  const v = { negocio: c.nome, valor: reais(c.valor), entrada: reais(entrada(c)), restante: reais(c.valor - entrada(c)), mensalidade: `${reais(c.mensalidade)} por mês` };
  return (nota ? texto.replaceAll('{nota}', nota) : texto.replace(/,\s*\{nota\},?|\{nota\}/g, '')).replace(/\{(\w+)\}/g, (t, k) => v[k] ?? t);
}
// Toda situação em que dá para escrever tem uma mensagem recomendada.
export function modeloPara(c) {
  if (['pago', 'nao'].includes(c.etapa)) return null;
  if (c.vez === 'minha') return c.etapa === 'proposta' ? 'fechamento' : 'resposta';
  if (c.etapa === 'fechado') return 'restante';
  if (c.etapa === 'chamar') return c.origem === 'indicacao' ? 'indicacao' : 'primeiro';
  return 'retorno';
}
export const linkZap = (c, texto) => `https://wa.me/${c.telefone}${texto ? `?text=${encodeURIComponent(texto)}` : ''}`;

// ---------- importar ----------
// CSV com vírgula ou ponto e vírgula, com aspas. A primeira linha tem os nomes das colunas.
export function lerCsv(texto) {
  const t = texto.replace(/^\uFEFF/, ''), sep = (t.split('\n')[0].match(/;/g) ?? []).length ? ';' : ',';
  const linhas = [[]]; let campo = '', aspas = false;
  for (let i = 0; i < t.length; i++) {
    const x = t[i];
    if (aspas) { if (x === '"' && t[i + 1] === '"') { campo += '"'; i++; } else if (x === '"') aspas = false; else campo += x; }
    else if (x === '"') aspas = true;
    else if (x === sep) { linhas.at(-1).push(campo); campo = ''; }
    else if (x === '\n') { linhas.at(-1).push(campo.replace(/\r$/, '')); campo = ''; linhas.push([]); }
    else campo += x;
  }
  linhas.at(-1).push(campo.replace(/\r$/, ''));
  const simples = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').trim().toLowerCase();
  const [cab, ...resto] = linhas.filter((l) => l.some((x) => x.trim()));
  return resto.map((l) => Object.fromEntries((cab ?? []).map((k, i) => [simples(k), (l[i] ?? '').trim()])));
}
export function prepararImportacao(linhas, lista) {
  const vistos = new Set(lista.map((c) => chave(c.telefone)).filter(Boolean));
  const entram = [], repetidos = [], invalidos = [];
  let ordem = lista.reduce((m, c) => Math.max(m, c.ordem), 0);
  for (const l of linhas) {
    const nome = (l.nome || l.negocio || '').slice(0, 80), tel = telefone(l.telefone);
    if (!nome || !tel) { invalidos.push(nome || 'Linha sem nome'); continue; }
    if (vistos.has(chave(tel))) { repetidos.push(nome); continue; }
    vistos.add(chave(tel));
    entram.push(novo({ nome, telefone: tel, ramo: l.ramo ?? '', cidade: l.cidade ?? '', site: l.site ?? '', origem: 'lista', ordem: ++ordem,
      nota: Number(String(l.nota ?? '').replace(',', '.')) || null, avaliacoes: Number(String(l.avaliacoes ?? '').replace(/\D/g, '')) || null }));
  }
  return { entram, repetidos, invalidos };
}
