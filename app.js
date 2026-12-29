// Telas e cliques. As regras da venda estão em regras.js.
import * as R from './regras.js?v=8626cb412e';
import { banco, demo, agora } from './dados.js?v=8626cb412e';
import { RAMOS, ESTADOS, cidadeLimpa, filtrar as filtrarAchados, procurar } from './achar.js?v=8626cb412e';

const S = { clientes: [], ajustes: {}, logado: false, pronto: false, erro: '', foco: null, msg: {}, filtro: 'todos', busca: '' };
const $ = (s, em = document) => em.querySelector(s);
const hoje = () => R.dataDe(agora());
const ctx = () => ({ hoje: hoje(), agora: agora() });
const achar = (id) => S.clientes.find((c) => c.id === id);

// ---------- html ----------
class Cru { constructor(s) { this.s = s; } }
const limpo = (v) => (v instanceof Cru ? v.s : Array.isArray(v) ? v.map(limpo).join('') : v === false || v == null ? '' : String(v).replace(/[&<>"']/g, (x) => `&#${x.charCodeAt(0)};`));
const html = (p, ...v) => new Cru(p.reduce((t, x, i) => t + limpo(v[i - 1]) + x));
const TRACOS = {
  hoje: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  gente: '<circle cx="9" cy="8.5" r="3.5"/><path d="M2.8 19.5c.6-3.4 3-5.2 6.2-5.2s5.600 1.800 6.200 5.200M16 5.300a3.500 3.500 0 0 1 0 6.400M18 14.700c1.800.7 2.900 2.300 3.200 4.800"/>',
  ajustes: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  mais: '<path d="M12 5v14M5 12h14"/>', volta: '<path d="M15 5l-7 7 7 7"/>', vai: '<path d="M9 5l7 7-7 7"/>', certo: '<path d="M5 12.500l4.500 4.500L19 7.500"/>',
  zap: '<path d="M4 20l1.200-4A8.300 8.300 0 1 1 8.300 19z"/>', busca: '<circle cx="11" cy="11" r="6.500"/><path d="M16 16l4 4"/>', fecha: '<path d="M6 6l12 12M18 6L6 18"/>',
  fone: '<path d="M6 4h3l1.500 4.500L8.300 10a12 12 0 0 0 5.700 5.700l1.500-2.200L20 15v3a2 2 0 0 1-2.200 2A15.800 15.800 0 0 1 4 6.200 2 2 0 0 1 6 4z"/>',
};
const icone = (n) => new Cru(`<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${TRACOS[n]}</svg>`);

// ---------- partes ----------
function blocoMeta() {
  const m = R.meta(S.clientes, hoje());
  const nota = m.falta === 0 ? 'Meta batida.' : m.comecaEm > 0 ? `Começa em ${m.comecaEm} ${m.comecaEm === 1 ? 'dia' : 'dias'}.` : m.dias ? `${m.falta === 1 ? 'Falta' : 'Faltam'} ${m.falta}, em ${m.dias} ${m.dias === 1 ? 'dia' : 'dias'}.` : `Janeiro terminou. ${m.falta === 1 ? 'Faltou' : 'Faltaram'} ${m.falta}.`;
  return html`<section class="meta" aria-label="Meta de janeiro">
    <p><b>${m.feitos} de ${m.alvo}</b> fechados em janeiro. <span>${nota}</span></p>
    <div class="marcas" aria-hidden="true">${Array.from({ length: m.alvo }, (_, i) => html`<i class="${i < m.feitos ? 'cheia' : ''}"></i>`)}</div></section>`;
}
const sub = (c) => [c.ramo, c.cidade].filter(Boolean).join(', ');
const fatos = (c) => [c.nota && c.avaliacoes ? `Nota ${Number(c.nota).toLocaleString('pt-BR', { minimumFractionDigits: 1 })} em ${Number(c.avaliacoes).toLocaleString('pt-BR')} avaliações` : '', c.site ? c.site[0].toUpperCase() + c.site.slice(1) : '', c.origem === 'indicacao' ? 'Veio por indicação' : ''].filter(Boolean);
function motivoFila(c) {
  const d = hoje();
  if (c.vez === 'minha') return ['Esperando sua resposta', 'forte'];
  if (R.decidir(c, d)) return [c.etapa === 'chamar' ? 'Não atendeu nenhuma ligação' : 'Sem resposta depois de todos os retornos', ''];
  if (R.precisaLigar(c)) return [c.tentativas ? `Ligar de novo, tentativa ${c.tentativas + 1}` : c.origem === 'indicacao' ? 'Indicação: pedir autorização' : 'Ligar e pedir autorização', ''];
  if (c.etapa === 'chamar') return ['Autorizou: pode mandar', 'forte'];
  if (c.etapa === 'fechado') return [c.proximo ? `Entrega: ${R.quando(c.proximo, d)}` : 'Entrada paga', c.proximo && c.proximo < d ? 'tarde' : ''];
  if (c.etapa === 'pago') return ['Pago', ''];
  if (c.etapa === 'nao') return [`Encerrado: ${c.motivo || 'sem motivo'}`, ''];
  const quando = c.proximo ? R.quando(c.proximo, d) : '';
  return [`${{ chamei: 'Retorno', conversando: 'Retomar conversa', proposta: 'Retorno da proposta' }[c.etapa]}: ${quando || 'sem data'}`, quando.startsWith('atrasado') ? 'tarde' : ''];
}

// Texto da mensagem de cada cliente, enquanto a pessoa mexe.
function mensagem(c) {
  const tipo = S.msg[c.id]?.tipo ?? R.modeloPara(c);
  const salvo = S.ajustes.modelos?.[tipo], padrao = R.preencher(salvo ?? R.MODELOS[tipo].texto, c, S.ajustes.nome);
  return { tipo, padrao, aprovado: !!salvo, texto: S.msg[c.id]?.texto ?? padrao, aberto: !!S.msg[c.id]?.aberto };
}
const GAVETA_MSG = demo ? 'mc-msg-demo-3' : 'mc-msg-3';
function guardarMsg() {
  for (const [id, m] of Object.entries(S.msg)) m.versao ??= achar(id)?.versao;
  try { localStorage.setItem(GAVETA_MSG, JSON.stringify({ msg: S.msg, foco: S.foco })); } catch { /* segue na memória */ }
}
function limparMsg() { for (const [id, m] of Object.entries(S.msg)) if (!achar(id) || (m.versao && m.versao !== achar(id).versao)) delete S.msg[id]; }

// O cartão de ação: o mesmo em Hoje e na página do cliente.
function acao(c) {
  const b = (a, texto, extra = '') => html`<button class="botao ${extra}" data-a="${a}" data-id="${c.id}">${texto}</button>`;
  const x = S.msg[c.id], ligar = R.precisaLigar(c);
  if (R.decidir(c, hoje()) && !x) return html`<p class="explica">${c.etapa === 'chamar' ? `Você ligou ${c.tentativas} vezes.` : `Você já mandou ${c.tentativas} ${c.tentativas === 1 ? 'retorno' : 'retornos'}.`} Quer encerrar ou tentar mais uma vez?</p>
    ${b('tentar', 'Tentar mais uma vez', 'principal')}<div class="acoes">${b('respondeu', 'Respondeu')}${b('encerrar', 'Encerrar')}</div>`;
  if (c.etapa === 'pago') return html`<p class="explica">Tudo pago: ${R.reais(c.valor)}. Mensalidade de ${R.reais(c.mensalidade)}.</p>`;
  if (c.etapa === 'nao') return html`${R.parou(c) && html`<p class="explica">Pediu para parar. Só volte a falar se a pessoa chamar você.</p>`}<div class="acoes">${b('respondeu', 'Voltou a falar comigo')}</div>`;
  if (ligar && x?.ligou) return html`<p class="pergunta">Pode mandar no WhatsApp?</p>${b('autorizou', 'Autorizou', 'principal')}
    <div class="acoes">${x.ligou !== 'visita' && b('naoAtendeu', 'Não atendeu')}${b('naoQuis', 'Não quis')}${b('fechado', 'Voltar', 'simples')}</div>`;
  if (ligar) return html`<div class="roteiro"><span>${c.origem === 'indicacao' ? 'Ligue, ou peça a quem indicou para perguntar' : 'O que dizer'}</span><q>${R.preencher(R.ROTEIRO, c, S.ajustes.nome)}</q>${!S.ajustes.nome && html`<a class="mais" href="#/ajustes">Colocar seu nome</a>`}</div>
    ${c.telefone ? html`<a class="botao principal" data-a="ligar" data-id="${c.id}" href="${demo ? '#' : `tel:+${c.telefone}`}">${icone('fone')}Ligar: ${R.mostrarTelefone(c.telefone)}</a>` : html`<p class="explica">Falta o telefone. Preencha em Dados.</p>`}
    <div class="acoes">${b('falei', c.origem === 'indicacao' ? 'Já autorizou' : 'Falei pessoalmente')}${b('amanha', 'Deixar para amanhã')}${b('naoQuis', 'Não chamar', 'simples')}</div>`;
  if (c.etapa === 'fechado' && c.vez === 'dele' && !x?.tipo) return html`<p class="pergunta">O site está pronto?</p><p class="explica">Falta receber ${R.reais(c.valor - R.entrada(c))}.</p>${b('pronto', 'Sim, cobrar o restante', 'principal')}<div class="acoes">${b('aindaNao', 'Ainda não')}${b('pagou', `Recebi ${R.reais(c.valor - R.entrada(c))}`)}</div>`;
  const m = mensagem(c), prop = m.tipo === 'proposta';
  const outras = prop && c.etapa !== 'proposta' ? [b('cancelarProposta', 'Voltar')]
    : c.etapa === 'chamar' ? [b('respondeu', 'Já me escreveu'), b('naoQuis', 'Não quis')]
    : c.etapa === 'chamei' ? [b('respondeu', 'Respondeu'), b('naoQuis', 'Não quis')]
    : c.etapa === 'conversando' ? [b('proposta', 'Fazer proposta'), c.vez === 'dele' && b('respondeu', 'Respondeu'), b('naoQuis', 'Não quis')]
    : c.etapa === 'proposta' ? [b('fechou', 'Pagou a entrada'), c.vez === 'dele' && b('respondeu', 'Respondeu'), b('naoQuis', 'Não quis')]
    : [b('pagou', `Recebi ${R.reais(c.valor - R.entrada(c))}`), c.vez === 'dele' && b('cancelarProposta', 'Voltar')];
  const zap = (classe, texto) => (c.telefone ? html`<a class="botao ${classe}" data-a="zap" data-id="${c.id}" href="${demo ? '#' : R.linkZap(c, m.texto)}" target="_blank" rel="noopener noreferrer">${icone('zap')}${texto}</a>` : html`<a class="botao ${classe}" href="#/cliente/${c.id}">Adicionar telefone</a>`);
  if (m.aprovado && m.aberto) return html`<p class="pergunta">Enviou?</p><button class="botao principal" data-a="enviei" data-id="${c.id}">${icone('certo')}${prop ? 'Enviei a proposta' : 'Enviei'}</button>
    <div class="acoes">${zap('', 'Abrir de novo')}${b('naoEnviei', 'Não enviei')}</div>`;
  return html`<label class="texto"><span>Mensagem recomendada: ${R.MODELOS[m.tipo].nome.toLowerCase()}</span><textarea id="msg-${c.id}" data-i="msg" data-id="${c.id}" rows="4" ${!m.aprovado && new Cru('readonly')}>${m.texto}</textarea></label>${m.aprovado && html`<p class="ajuda"><span ${m.texto !== m.padrao && new Cru('hidden')}>Toque no texto para editar.</span><button data-a="padrao" data-id="${c.id}" ${m.texto === m.padrao && new Cru('hidden')}>Voltar à recomendada</button></p>`}
    ${!m.aprovado ? html`<a class="botao principal" href="#/mensagens">Ler e aprovar este texto</a>`
    : m.texto.includes(R.SEM_NOME) ? html`<a class="botao principal" href="#/ajustes">Colocar seu nome</a>`
    : zap('principal', 'Abrir WhatsApp')}
    <div class="acoes">${outras}</div>`;
}

// ---------- telas ----------
function telaHoje() {
  const d = hoje(), f = R.fila(S.clientes, d), n = R.contarHoje(S.clientes, d);
  const atual = f.itens.find((c) => c.id === S.foco) ?? f.itens[0], resto = f.itens.filter((c) => c !== atual);
  const acaba = Math.ceil(S.clientes.filter((c) => c.etapa === 'chamar' && R.precisaLigar(c)).length / R.LIGACOES_DIA);
  const h = agora().getHours(), fora = !R.domingo(d) && (h < R.HORARIO[0] || h >= R.HORARIO[1]);
  const [mot, tom] = atual ? motivoFila(atual) : [];
  const vazio = !S.clientes.length ? html`<h2>Comece pela sua lista</h2><p>Importe seus contatos ou cadastre alguém. A primeira pessoa para chamar aparece aqui.</p><div class="acoes"><a class="botao principal" href="#/achar">Achar clientes</a><a class="botao" href="#/ajustes">Importar lista</a><button class="botao" data-a="novo">Cadastrar alguém</button></div>`
    : R.domingo(d) ? html`<h2>Domingo é só para responder</h2><p>Ninguém está esperando você. A fila volta na segunda.</p>`
    : html`<h2>Fila de hoje terminada</h2><p>${n.ligacoes >= R.LIGACOES_DIA ? `Você ligou para ${n.ligacoes} pessoas. Os próximos ficam para amanhã.` : 'Não há mais ninguém para hoje. Que tal pedir uma indicação?'}</p><div class="acoes"><a class="botao" href="#/achar">Achar clientes</a><button class="botao" data-a="novo">Cadastrar alguém</button></div>`;
  return html`<header class="topo"><div><h1>Hoje</h1><p>${R.formatar(d, { weekday: 'long', day: 'numeric' })}</p></div><button class="botao" data-a="quemRespondeu">Alguém respondeu</button></header>
    ${blocoMeta()}
    <div class="hoje"><section class="cartao agora" aria-label="Próxima pessoa">${atual ? html`<div class="chega" data-quem="${atual.id}"><p class="motivo ${tom}">${mot}</p>
      <h2><a href="#/cliente/${atual.id}">${atual.nome}</a></h2><p class="sub">${[sub(atual), ...fatos(atual)].filter(Boolean).join('. ')}</p>
      ${fora && atual.vez === 'dele' && html`<p class="aviso">Fora do horário: chame das ${R.HORARIO[0]}h às ${R.HORARIO[1]}h.</p>`}${acao(atual)}</div>` : html`<div class="vazio">${vazio}</div>`}</section>
    <section class="depois"><header><h2>Depois</h2><p><b>${n.ligacoes} de ${R.LIGACOES_DIA}</b> ligações hoje</p></header>
      ${resto.length ? html`<ul class="linhas">${resto.slice(0, 3).map((c) => { const [m0, tm] = motivoFila(c), t = R.precisaLigar(c) && !c.tentativas && sub(c) ? `Ligar. ${sub(c)}` : m0; return html`<li><button data-a="focar" data-id="${c.id}"><span><b>${c.nome}</b><small class="${tm}">${t}</small></span>${icone('vai')}</button></li>`; })}</ul>${resto.length > 3 && html`<p class="nota">E mais ${resto.length - 3} na fila de hoje.</p>`}` : html`<p class="nota">Ninguém mais na fila.</p>`}${acaba > 0 && acaba <= 5 && html`<p class="aviso">Sua lista de ligações acaba em ${acaba} ${acaba === 1 ? 'dia' : 'dias'}. Peça indicações ou procure mais.</p><a class="mais" href="#/achar">Achar clientes</a>`}</section></div>`;
}

const semAcento = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const combina = (c, t) => { const n = t.replace(/\D/g, ''); const alvo = semAcento(`${c.nome} ${c.ramo} ${c.cidade}`); return semAcento(t).trim().split(/\s+/).every((p) => alvo.includes(p)) || (n.length > 3 && c.telefone.includes(n)); };
// Primeiro o que ainda pode virar venda.
const ORDEM_LISTA = ['proposta', 'conversando', 'fechado', 'chamei', 'chamar', 'pago', 'nao'];
function listaClientes() {
  const d = hoje();
  const l = S.clientes.filter((c) => (S.filtro === 'todos' || c.etapa === S.filtro) && combina(c, S.busca));
  l.sort((a, b) => (b.vez === 'minha') - (a.vez === 'minha') || ORDEM_LISTA.indexOf(a.etapa) - ORDEM_LISTA.indexOf(b.etapa) || (a.proximo ?? '9').localeCompare(b.proximo ?? '9') || a.ordem - b.ordem || a.nome.localeCompare(b.nome, 'pt-BR'));
  if (!l.length) return html`<p class="nota">${S.busca ? `Ninguém encontrado para “${S.busca}”.` : 'Ninguém nesta etapa.'}</p>`;
  return html`<ul class="linhas tabela">${l.map((c) => { const q = c.proximo && !['pago', 'nao'].includes(c.etapa) ? R.quando(c.proximo, d) : ''; return html`<li><a href="#/cliente/${c.id}"><span><b>${c.nome}</b><small>${sub(c) || R.mostrarTelefone(c.telefone)}</small></span><em class="etapa e-${c.etapa}">${R.ETAPAS[c.etapa]}</em><small class="data ${q.startsWith('atrasado') ? 'tarde' : ''}">${c.vez === 'minha' ? 'responder' : q}</small></a></li>`; })}</ul>`;
}
function telaClientes() {
  const conta = (e) => S.clientes.filter((c) => c.etapa === e).length;
  return html`<header class="topo"><div><h1>Clientes</h1></div><a class="botao" href="#/achar">${icone('busca')}Achar clientes</a></header>
    <label class="busca">${icone('busca')}<span class="so-leitor">Buscar cliente</span><input id="busca" type="search" data-i="busca" placeholder="Nome, ramo, cidade ou telefone" value="${S.busca}" autocomplete="off"></label>
    <div class="chips" role="group" aria-label="Filtrar por etapa">${[['todos', 'Todos', S.clientes.length], ...Object.entries(R.ETAPAS).map(([k, t]) => [k, t, conta(k)])].filter(([k, , n]) => n || k === 'todos' || k === S.filtro).map(([k, t, n]) => html`<button data-a="filtrar" data-v="${k}" aria-pressed="${S.filtro === k}">${t} <span>${n}</span></button>`)}</div>
    <div id="lista">${listaClientes()}</div>`;
}

function telaCliente(id) {
  const c = achar(id);
  if (!c) return html`<header class="topo"><h1>Cliente não encontrado</h1></header><p><a class="botao" href="#/clientes">Ver todos os clientes</a></p>`;
  const i = R.CAMINHO.indexOf(c.etapa);
  const campo = (nome, rotulo, valor, extra = '') => html`<label class="campo"><span>${rotulo}</span><input name="${nome}" value="${valor}" autocomplete="off" ${new Cru(extra)}></label>`;
  return html`<a class="voltar" href="#/clientes">${icone('volta')}Clientes</a>
    <header class="topo larga"><div><h1>${c.nome}</h1><p>${[sub(c), ...fatos(c)].filter(Boolean).join('. ')}</p></div>${c.telefone && !R.precisaLigar(c) && html`<a class="botao" href="tel:+${c.telefone}">${icone('fone')}${R.mostrarTelefone(c.telefone)}</a>`}</header>
    <div class="hoje"><div>
      <section class="cartao" aria-label="Próximo passo"><p class="motivo ${motivoFila(c)[1]}">${motivoFila(c)[0]}</p>${acao(c)}</section>
      <section class="cartao"><h2>Anotações e histórico</h2>
        <form class="anotar" data-f="anotar" data-id="${c.id}"><label class="so-leitor" for="nota-nova">O que aconteceu?</label><textarea id="nota-nova" name="texto" rows="2" maxlength="1000" placeholder="O que aconteceu?" required></textarea>
          <div class="acoes"><button class="botao" name="tipo" value="nota">Salvar nota</button><button class="botao" name="tipo" value="ligacao">Foi ligação</button><button class="botao" name="tipo" value="visita">Foi visita</button></div></form>
        <ol class="historia">${[...c.historico].reverse().map((h) => html`<li><small>${R.formatar(R.dataDe(new Date(h.quando)))}</small><p>${{ ligacao: 'Ligação: ', visita: 'Visita: ' }[h.tipo]}${h.texto}</p></li>`)}</ol>${!c.historico.length && html`<p class="nota">Nada registrado ainda.</p>`}</section></div>
    <div><section class="cartao"><h2>Etapa</h2>
        <div class="trilho" aria-hidden="true">${R.CAMINHO.map((_, k) => html`<i class="${k <= i ? 'cheia' : ''}"></i>`)}</div>
        <label class="campo"><span>${i >= 0 ? `${i + 1} de 6` : 'Fora do caminho'}</span><select id="etapa" aria-label="Etapa" data-c="etapa" data-id="${c.id}">${Object.entries(R.ETAPAS).map(([k, t]) => html`<option value="${k}" ${k === c.etapa && new Cru('selected')}>${t}</option>`)}</select></label>
        ${!['pago', 'nao'].includes(c.etapa) && html`<label class="campo"><span>${c.etapa === 'fechado' ? 'Entrega prevista' : 'Próximo contato em'}</span><input id="proximo" type="date" data-c="proximo" data-id="${c.id}" value="${c.proximo ?? ''}"></label>`}</section>
      <form class="cartao dados" data-f="dados" data-id="${c.id}"><h2>Dados</h2>${campo('nome', 'Negócio', c.nome, 'required maxlength="80"')}${campo('telefone', 'Telefone', R.mostrarTelefone(c.telefone), 'type="tel" inputmode="tel"')}
        <div class="par">${campo('ramo', 'Ramo', c.ramo, 'maxlength="60"')}${campo('cidade', 'Cidade', c.cidade, 'maxlength="60"')}</div>
        <div class="par">${campo('valor', 'Valor do site', R.reais(c.valor), 'inputmode="decimal"')}${campo('mensalidade', 'Mensalidade', R.reais(c.mensalidade), 'inputmode="decimal"')}</div>
        <label class="campo"><span>De onde veio</span><select name="origem">${Object.entries(R.ORIGENS).map(([k, t]) => html`<option value="${k}" ${k === c.origem && new Cru('selected')}>${t}</option>`)}</select></label>
        <p class="erro" role="alert" hidden></p><div class="acoes"><button class="botao">Salvar dados</button><button type="button" class="botao perigo" data-a="excluir" data-id="${c.id}">Apagar cliente</button></div></form></div></div>`;
}

function telaAchar() {
  const a = S.achar ?? {}, uf = a.uf ?? S.ajustes.uf ?? 'DF', n = a.itens?.length;
  return html`<a class="voltar" href="#/clientes">${icone('volta')}Clientes</a><header class="topo"><div><h1>Achar clientes</h1><p>Procura empresas com telefone e sem site cadastrado em um mapa aberto.</p></div></header><div class="estreito">
    <form class="cartao" data-f="achar" data-id="achar"><label class="campo"><span>Ramo</span><select name="ramo">${Object.entries(RAMOS).map(([k, [t]]) => html`<option value="${k}" ${k === a.ramo && new Cru('selected')}>${t}</option>`)}</select></label>
      <div class="lugar"><label class="campo"><span>Estado</span><select name="uf">${ESTADOS.map((e) => html`<option ${e === uf && new Cru('selected')}>${e}</option>`)}</select></label><label class="campo"><span>Cidade, menos no DF</span><input name="cidade" value="${a.cidade ?? S.ajustes.cidade ?? ''}" maxlength="60" autocomplete="off"></label></div>
      <p class="erro" role="alert" hidden></p><button class="botao principal">${icone('busca')}Procurar</button></form>
    ${a.itens && html`<section aria-live="polite">${n ? html`<h2>${n} ${n === 1 ? 'empresa nova' : 'empresas novas'}</h2><p class="explica">Confira se a empresa já tem site antes de ligar. O mapa pode estar desatualizado.</p>
      <form data-f="adicionar" data-id="adicionar"><ul class="linhas achados">${a.itens.slice(0, 60).map((x, i) => html`<li><label><input type="checkbox" name="i" value="${i}" ${i < R.LIGACOES_DIA && new Cru('checked')}><span><b>${x.nome}</b><small>${R.mostrarTelefone(x.telefone)}. ${x.site}</small></span></label></li>`)}</ul><button class="botao principal">Adicionar escolhidas</button></form>` : html`<h2>Nenhuma empresa nova</h2><p class="explica">Tente outro ramo, outra cidade ou confira os acentos do nome.</p>`}
      <p class="nota">Dados: © colaboradores do OpenStreetMap.</p></section>`}</div>`;
}
function telaMensagens() {
  const ex = achar(S.foco) ?? S.clientes.find((c) => c.nota) ?? R.novo({ nome: 'Pet Sol', nota: 4.9, avaliacoes: 120 });
  return html`<a class="voltar" href="#/ajustes">${icone('volta')}Ajustes</a><header class="topo"><div><h1>Mensagens</h1><p>O site só usa os textos que você aprovar. Palavras entre chaves, como {negocio}, são trocadas pelos dados de cada cliente.</p></div></header>
    <div class="modelos">${Object.entries(R.MODELOS).map(([k, m]) => { const salvo = S.ajustes.modelos?.[k]; return html`<form class="cartao" data-f="modelo" data-id="${k}"><header><h2>${m.nome}</h2><span class="selo ${salvo ? 'ok' : ''}">${salvo ? 'Aprovado' : 'Falta aprovar'}</span></header>
      <label class="texto"><span>${m.quando}</span><textarea id="mod-${k}" name="texto" rows="6" maxlength="1200" required data-i="modelo">${salvo ?? m.texto}</textarea></label>
      <details><summary>Ver como fica</summary><p class="previa">${R.preencher(salvo ?? m.texto, ex, S.ajustes.nome)}</p></details><div class="acoes"><button class="botao ${salvo ? '' : 'principal'}">${salvo ? 'Salvar mudança' : 'Aprovar este texto'}</button>${salvo && salvo !== m.texto && html`<button type="button" class="botao simples" data-a="recomendado" data-id="${k}">Voltar ao recomendado</button>`}</div></form>`; })}</div>`;
}
function telaAjustes() {
  const falta = Object.keys(R.MODELOS).filter((k) => !S.ajustes.modelos?.[k]).length;
  return html`<header class="topo"><h1>Ajustes</h1></header><div class="estreito">
    <form class="cartao" data-f="nome" data-id="nome"><h2>Seu nome</h2><p class="explica">Aparece no que dizer ao ligar e nas mensagens novas.</p><label class="campo"><span>Como você se apresenta</span><input name="nome" value="${S.ajustes.nome ?? ''}" maxlength="40" required autocomplete="given-name"></label><button class="botao ${S.ajustes.nome ? '' : 'principal'}">Salvar nome</button></form>
    <ul class="linhas"><li><a href="#/mensagens"><span><b>Mensagens</b><small>${falta ? `${falta} ${falta === 1 ? 'texto falta' : 'textos faltam'} aprovar` : 'Todos os textos aprovados'}</small></span>${icone('vai')}</a></li></ul>
    <section class="cartao"><h2>Importar contatos</h2><p class="explica">Escolha o arquivo da sua lista. Quem já está aqui não entra de novo.</p><label class="botao arquivo">Escolher arquivo<input type="file" accept=".csv,.json,text/csv,application/json" data-c="importar"></label></section>
    <section class="cartao"><h2>Cópia de segurança</h2><p class="explica">Baixa todos os clientes em um arquivo. Ele tem telefones: guarde só com você.</p><button class="botao" data-a="baixar">Baixar cópia</button></section>
    ${demo ? html`<section class="cartao"><h2>Demonstração</h2><p class="explica">Os clientes aqui são inventados.</p><button class="botao" data-a="recomecar">Recomeçar do zero</button></section>` : html`<section class="cartao"><h2>Conta</h2><p class="explica">Sair não apaga nada.</p><button class="botao" data-a="sair">Sair deste aparelho</button></section>`}</div>`;
}
function telaEntrar() {
  return html`<main id="tela" class="entrar" tabindex="-1"><form class="cartao" data-f="entrar"><h1>Meus Clientes</h1><p class="explica">Use o mesmo e-mail e senha do The Woods.</p>
    <label class="campo"><span>E-mail</span><input name="email" type="email" autocomplete="username" required></label><label class="campo"><span>Senha</span><input name="senha" type="password" autocomplete="current-password" required></label>
    <p class="erro" role="alert" hidden></p><button class="botao principal">Entrar</button></form></main>`;
}

// ---------- desenhar ----------
const rota = () => location.hash.replace(/^#\/?/, '').split('/');
let ultimaRota = null, ultimaPessoa = null;
function desenhar() {
  const [t = '', id] = rota(), nome = ['clientes', 'cliente', 'ajustes', 'mensagens', 'achar'].includes(t) ? t : 'hoje', chave = `${nome}/${id ?? ''}`;
  const el0 = document.activeElement, ativo = el0?.id, sel = el0?.selectionStart, acao0 = el0?.dataset?.a, noCartao = !!el0?.closest?.('.cartao');
  const rascunhos = ultimaRota === chave ? lerRascunhos() : [];
  if (S.pronto && !S.logado) { $('#moldura').innerHTML = telaEntrar().s; return; }
  const corpo = S.erro ? html`<div class="vazio"><h1>Não deu para abrir</h1><p>${S.erro}</p><button class="botao principal" data-a="tentarDeNovo">Tentar de novo</button></div>`
    : !S.pronto ? html`<div class="esqueleto" role="status"><span class="so-leitor">Abrindo</span><i></i><i></i><i></i></div>`
    : { hoje: telaHoje, clientes: telaClientes, cliente: () => telaCliente(id), ajustes: telaAjustes, mensagens: telaMensagens, achar: telaAchar }[nome]();
  const aba = (h, t2, ic, on) => html`<a href="#/${h}" ${on && new Cru('aria-current="page"')}>${icone(ic)}<span>${t2}</span></a>`;
  if (ultimaRota === 'clientes/' && chave !== ultimaRota) S.rolagem = scrollY;
  const antes = $('.chega')?.innerHTML;
  $('#moldura').innerHTML = html`${demo && html`<p class="faixa">Demonstração com clientes inventados</p>`}
    <div class="casa"><nav class="menu" aria-label="Principal"><strong>Meus Clientes</strong>${aba('hoje', 'Hoje', 'hoje', nome === 'hoje')}${aba('clientes', 'Clientes', 'gente', ['clientes', 'cliente', 'achar'].includes(nome))}${aba('ajustes', 'Ajustes', 'ajustes', ['ajustes', 'mensagens'].includes(nome))}<button data-a="novo">${icone('mais')}<span>Novo</span></button></nav>
    <main id="tela" tabindex="-1">${corpo}</main></div>`.s;
  document.title = `${{ hoje: 'Hoje', clientes: 'Clientes', cliente: achar(id)?.nome ?? 'Cliente', ajustes: 'Ajustes', mensagens: 'Mensagens', achar: 'Achar clientes' }[nome]} | Meus Clientes`;
  if (ultimaRota !== chave) { scrollTo(0, chave === 'clientes/' && ultimaRota?.startsWith('cliente/') ? S.rolagem ?? 0 : 0); if (ultimaRota !== null) $('#tela').focus({ preventScroll: true }); ultimaRota = chave; } else if (acao0 && !ativo) {
    const igual = [...document.querySelectorAll(`[data-a="${acao0}"]`)].find((b) => b.dataset.id === el0.dataset.id && b.dataset.v === el0.dataset.v);
    (igual ?? (noCartao ? $('.cartao .principal') : null))?.focus({ preventScroll: true });
  } else if (ativo) {
    const el = document.getElementById(ativo); el?.focus({ preventScroll: true });
    if (el && sel != null && el.setSelectionRange && el.type !== 'date') try { el.setSelectionRange(sel, sel); } catch { /* campo sem cursor */ }
  }
  for (const [f, n, v] of rascunhos) { const e = document.querySelector(`form[data-f="${f.f}"][data-id="${f.id}"]`)?.elements[n]; if (e) e.value = v; }
  if (antes !== undefined && antes !== $('.chega')?.innerHTML) trocouEm = Date.now();
  const quem = $('.chega')?.dataset.quem;
  if (quem && ultimaPessoa && quem !== ultimaPessoa) $('.chega').classList.add('entra');
  ultimaPessoa = quem ?? ultimaPessoa;
  document.querySelectorAll('textarea').forEach(crescer);
}
// Depois que o cartão muda, um segundo toque rápido não pode agir na pessoa seguinte.
let trocouEm = 0;
let semRascunho = null;
const lerRascunhos = () => [...document.querySelectorAll('#tela form[data-f][data-id]')].filter((f) => f !== semRascunho).flatMap((f) => [...f.elements].filter((e) => e.name && e.matches('input, textarea') && e.value !== e.defaultValue).map((e) => [{ f: f.dataset.f, id: f.dataset.id }, e.name, e.value]));
const crescer = (t) => { if (CSS.supports('field-sizing', 'content')) return; t.style.height = 'auto'; t.style.height = `${t.scrollHeight + 2}px`; };

// ---------- avisos e janelas ----------
let relogio;
function avisar(texto, desfazer) {
  const r = $('#recado'); clearTimeout(relogio);
  r.innerHTML = html`<p>${texto}</p>${desfazer && html`<button data-a="desfazer">Desfazer</button>`}<button data-a="fecharRecado" aria-label="Fechar aviso">${icone('fecha')}</button>`.s;
  r.classList.add('aberto'); S.desfazer = desfazer;
  relogio = setTimeout(fecharRecado, desfazer ? 9000 : 5000);
}
function fecharRecado() { $('#recado').classList.remove('aberto'); S.desfazer = null; }
function janela(titulo, corpo) {
  const j = $('#janela');
  j.innerHTML = html`<header><h2 id="janela-titulo">${titulo}</h2><button class="so-icone" data-a="fecharJanela" aria-label="Fechar">${icone('fecha')}</button></header>${corpo}`.s;
  if (!j.open) j.showModal();
}
const erroEm = (f, msg) => { const e = $('.erro', f); e.textContent = msg; e.hidden = !msg; };

function janelaNovo() {
  janela('Novo cliente', html`<form data-f="novo"><label class="campo"><span>Nome do negócio</span><input name="nome" required maxlength="80" autocomplete="off" autofocus></label>
    <label class="campo"><span>WhatsApp com DDD</span><input name="telefone" type="tel" inputmode="tel" required autocomplete="off" placeholder="(61) 90000-0000" data-i="repetido"></label>
    <fieldset class="escolha"><legend>De onde veio</legend>${Object.entries(R.ORIGENS).map(([k, t]) => html`<label><input type="radio" name="origem" value="${k}" ${k === 'indicacao' && new Cru('checked')}><span>${t}</span></label>`)}</fieldset>
    <label class="campo"><span>Ramo, se souber</span><input name="ramo" maxlength="60" autocomplete="off"></label><p class="erro" role="alert" hidden></p><button class="botao principal">Salvar cliente</button></form>`);
}
function janelaRespondeu(busca = '') {
  // Quem ainda não foi chamado só aparece na busca, para a lista não começar com 200 nomes.
  const l = S.clientes.filter((c) => c.vez === 'dele' && [...(busca.trim() ? ['chamar'] : []), 'chamei', 'conversando', 'proposta', 'fechado', 'nao'].includes(c.etapa) && combina(c, busca)).sort((a, b) => (a.etapa === 'nao') - (b.etapa === 'nao') || (b.historico.at(-1)?.quando ?? '').localeCompare(a.historico.at(-1)?.quando ?? ''));
  return html`<ul class="linhas">${l.slice(0, 30).map((c) => html`<li><button data-a="respondeu" data-id="${c.id}"><span><b>${c.nome}</b><small>${R.ETAPAS[c.etapa]}</small></span>${icone('vai')}</button></li>`)}</ul>${!l.length && html`<p class="nota">Ninguém encontrado.</p>`}`;
}
const MOTIVOS = ['sem interesse', 'achou caro', 'já tem site', R.PARAR];
const MOTIVOS_LIGACAO = ['sem interesse', 'já tem site', 'número errado', 'sem WhatsApp', 'não combina', R.PARAR];

// Comemoração curta: marcas azuis que sobem e somem.
function comemorar() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const f = document.createElement('div'); f.className = 'festa'; f.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < 26; i++) {
    const p = document.createElement('i'); f.append(p);
    const x = (Math.random() - .5) * Math.min(innerWidth, 720), y = -(140 + Math.random() * 320);
    p.animate([{ transform: 'translate(0,0) rotate(0)', opacity: 1 }, { transform: `translate(${x}px,${y}px) rotate(${x}deg)`, opacity: 1, offset: .6 }, { transform: `translate(${x * 1.1}px,${y + 90}px) rotate(${x * 1.6}deg)`, opacity: 0 }], { duration: 1100 + Math.random() * 400, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'both' });
  }
  document.body.append(f); setTimeout(() => f.remove(), 1600);
}

// ---------- mudar ----------
// A tela muda na hora. As gravações do mesmo cliente vão uma de cada vez. Se o banco recusar, tudo volta como estava, inclusive o texto.
let mudancas = 0, gravando = 0;
const ultimaGravacao = new Map();
const trocar = (id, f) => { const i = S.clientes.findIndex((c) => c.id === id); if (i >= 0) S.clientes[i] = f(S.clientes[i]); };
async function mudar(c, novoC, texto) {
  const msg = S.msg[c.id], foco = S.foco;
  trocar(c.id, () => novoC); delete S.msg[c.id]; if (S.foco === c.id) S.foco = null; mudancas++; gravando++; guardarMsg(); desenhar();
  const tarefa = (ultimaGravacao.get(c.id) ?? Promise.resolve()).then(() => banco.salvar({ ...novoC, versao: achar(c.id)?.versao ?? novoC.versao }));
  ultimaGravacao.set(c.id, tarefa.catch(() => {}));
  try {
    const salvo = await tarefa; gravando--;
    trocar(c.id, (at) => (at === novoC ? salvo : { ...at, versao: salvo.versao }));
    if (texto) avisar(texto, async () => { const at = achar(c.id); if (at) await mudar(at, { ...c, versao: at.versao }); });
    return salvo;
  } catch (e) {
    gravando--;
    if (achar(c.id) === novoC) { trocar(c.id, () => c); if (msg) S.msg[c.id] = msg; S.foco = foco; }
    if (e.codigo === 'versao') await recarregar().catch(() => {});
    if (e.codigo === 'login') S.logado = false;
    guardarMsg(); desenhar(); avisar(e.message); return null;
  }
}
const agir = (nome, id, texto, extra = {}) => { const c = achar(id); return c && mudar(c, R.ACOES[nome](c, { ...ctx(), ...extra }), typeof texto === 'function' ? texto(c) : texto); };
const dia = (c) => (c?.proximo ? R.quando(c.proximo, hoje()) : '');

// Se algo mudou aqui enquanto a lista vinha do banco, ela já chegou velha: fica a daqui.
async function recarregar() {
  if (gravando) return;
  const n = mudancas, d = await banco.carregar();
  if (n !== mudancas) return;
  S.clientes = d.clientes; S.ajustes = d.ajustes; limparMsg();
}
// Lê os ajustes do banco antes de gravar, para um aparelho não apagar o que o outro aprovou.
async function mudarAjustes(f) { const a = f(await banco.lerAjustes()); await banco.salvarAjustes(a); S.ajustes = a; }
const bloqueado = (tel) => !!tel && (S.ajustes.bloqueados ?? []).includes(R.chave(tel));

async function abrirTudo() {
  S.erro = '';
  try { S.logado = (await banco.iniciar()).logado; if (S.logado) await recarregar(); } catch (e) { if (e.codigo === 'login') S.logado = false; else S.erro = e.message; }
  S.pronto = true; desenhar();
}

const CLIQUES = {
  novo: janelaNovo, fecharJanela: () => $('#janela').close(), fecharRecado,
  desfazer: () => { const f = S.desfazer; fecharRecado(); f?.(); },
  tentarDeNovo: () => { S.pronto = false; desenhar(); abrirTudo(); },
  focar: (id) => { S.foco = id; guardarMsg(); desenhar(); $('.agora').scrollIntoView({ block: 'nearest' }); },
  filtrar: (_, el) => { S.filtro = el.dataset.v; desenhar(); [...document.querySelectorAll('.chips button')].find((b) => b.dataset.v === S.filtro)?.focus(); },
  zap(id, el, e) {
    const c = achar(id), m = mensagem(c);
    S.msg[id] = { ...S.msg[id], tipo: m.tipo, texto: m.texto, aberto: true }; S.foco = id; guardarMsg();
    if (demo) { e.preventDefault(); avisar('Na demonstração, o WhatsApp não abre.'); }
    setTimeout(desenhar, 0);
  },
  async enviei(id) {
    const c = achar(id), prop = S.msg[id]?.tipo === 'proposta';
    const n = R.ACOES[prop ? 'proposta' : 'enviei'](c, ctx());
    await mudar(c, n, `${c.nome}: ${prop ? 'proposta enviada' : 'marcado'}.${n.proximo ? ` Retorno: ${dia(n)}.` : ''}`);
  },
  async respondeu(id) { $('#janela').close(); await agir('respondeu', id, (c) => `${c.nome} está esperando sua resposta.`); S.foco = id; guardarMsg(); if (rota()[0] !== 'cliente') { if (['', 'hoje'].includes(rota()[0])) desenhar(); else location.hash = '#/hoje'; } },
  ligar(id, el, e) { S.msg[id] = { ligou: 'ligação' }; S.foco = id; guardarMsg(); if (demo) { e.preventDefault(); avisar('Na demonstração, o telefone não liga.'); } setTimeout(desenhar, 0); },
  falei: (id) => { const c = achar(id); if (c.origem === 'indicacao') return CLIQUES.autorizou(id, null, null, 'indicação'); S.msg[id] = { ligou: 'visita' }; S.foco = id; guardarMsg(); desenhar(); },
  async autorizou(id, el, e, meio = S.msg[id]?.ligou ?? 'ligação') { if (await agir('autorizou', id, (c) => `${c.nome} autorizou. Mande a mensagem agora.`, { meio })) { S.foco = id; guardarMsg(); desenhar(); } },
  naoAtendeu: (id) => agir('naoAtendeu', id, (c) => `${c.nome} volta no próximo dia útil.`),
  fechado: (id) => { delete S.msg[id]; guardarMsg(); desenhar(); },
  naoEnviei: (id) => { S.msg[id] = { ...S.msg[id], aberto: false }; guardarMsg(); desenhar(); },
  pronto: (id) => { S.msg[id] = { tipo: 'restante' }; S.foco = id; guardarMsg(); desenhar(); },
  aindaNao: (id) => { const data = R.pularDomingo(R.somar(hoje(), 3)); agir('adiar', id, (c) => `Entrega de ${c.nome}: ${R.quando(data, hoje())}.`, { data }); },
  tentar: (id) => { S.msg[id] = achar(id).etapa === 'chamar' ? { tentar: true } : { tipo: 'retorno' }; S.foco = id; guardarMsg(); desenhar(); },
  encerrar: (id) => agir('naoQuis', id, (c) => `${c.nome} encerrado.`, { motivo: 'sem resposta' }),
  proposta: (id) => { S.msg[id] = { tipo: 'proposta' }; S.foco = id; guardarMsg(); desenhar(); },
  padrao(id) { const { tipo, aberto } = S.msg[id] ?? {}; S.msg[id] = { tipo, aberto }; guardarMsg(); desenhar(); document.getElementById(`msg-${id}`)?.focus(); },
  recomendado(id) { const t = document.getElementById(`mod-${id}`); t.value = R.MODELOS[id].texto; crescer(t); t.focus(); avisar('Texto recomendado de volta. Falta salvar.'); },
  cancelarProposta: (id) => { delete S.msg[id]; guardarMsg(); desenhar(); },
  amanha: (id) => { const data = R.pularDomingo(R.somar(hoje(), 1)); agir('adiar', id, (c) => `${c.nome} ficou para ${R.quando(data, hoje())}.`, { data }); },
  pagou: (id) => agir('pagou', id, (c) => `${c.nome} pagou tudo.`),
  naoQuis: (id) => janela(R.precisaLigar(achar(id)) && !S.msg[id]?.ligou ? 'Por que não chamar?' : 'Por que não quis?', html`<div class="motivos">${(R.precisaLigar(achar(id)) ? MOTIVOS_LIGACAO : MOTIVOS).map((m) => html`<button class="botao" data-a="motivo" data-id="${id}" data-v="${m}">${m[0].toUpperCase() + m.slice(1)}</button>`)}</div>`),
  motivo: (id, el) => { $('#janela').close(); agir('naoQuis', id, (c) => `${c.nome} encerrado.`, { motivo: el.dataset.v, ligou: !!S.msg[id]?.ligou }); },
  fechou(id) {
    const c = achar(id);
    janela(`${c.nome} pagou a entrada`, html`<form data-f="fechou" data-id="${id}"><div class="par"><label class="campo"><span>Valor do site</span><input name="valor" inputmode="decimal" value="${R.reais(c.valor)}" data-i="entrada" required></label><label class="campo"><span>Mensalidade</span><input name="mensalidade" inputmode="decimal" value="${R.reais(c.mensalidade)}"></label></div><label class="campo"><span>Entrega prevista</span><input name="entrega" type="date" value="${R.pularDomingo(R.somar(hoje(), R.DIAS_ENTREGA))}"></label><p class="erro" role="alert" hidden></p><button class="botao principal">Recebi ${R.reais(R.entrada(c))}</button></form>`);
  },
  quemRespondeu: () => { janela('Quem respondeu?', html`<label class="busca">${icone('busca')}<span class="so-leitor">Buscar pelo nome</span><input type="search" data-i="respondeu" placeholder="Buscar pelo nome" autocomplete="off"></label><div id="respondeu">${janelaRespondeu()}</div>`); },
  excluir: (id) => janela(`Apagar ${achar(id).nome}?`, html`<p class="explica">O cliente e o histórico somem de vez. Se ele só não quis comprar, use a etapa “Não quis”.</p><div class="acoes"><button class="botao" data-a="fecharJanela">Manter</button><button class="botao perigo" data-a="excluirSim" data-id="${id}">Apagar cliente</button></div>`),
  async excluirSim(id) { const c = achar(id); try { if (R.parou(c) && c.telefone) await mudarAjustes((a) => ({ ...a, bloqueados: [...new Set([...(a.bloqueados ?? []), R.chave(c.telefone)])] })); await banco.excluir(id); mudancas++; S.clientes = S.clientes.filter((x) => x.id !== id); $('#janela').close(); location.hash = '#/clientes'; avisar(`${c.nome} foi apagado.`); } catch (e) { $('#janela').close(); avisar(e.message); } },
  baixar() {
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify({ clientes: S.clientes, ajustes: S.ajustes }, null, 1)], { type: 'application/json' }));
    a.download = `meus-clientes-${hoje()}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); avisar('Cópia baixada.');
  },
  async importarSim() {
    const l = S.importar; S.importar = null;
    try { S.clientes.push(...await banco.salvarVarios(l)); mudancas++; $('#janela').close(); location.hash = '#/hoje'; desenhar(); avisar(l.length === 1 ? '1 contato importado.' : `${l.length} contatos importados.`); } catch (e) { $('#janela').close(); avisar(e.message); }
  },
  async recomecar() { await banco.recomecar(); S.msg = {}; S.foco = null; guardarMsg(); await recarregar(); location.hash = '#/hoje'; desenhar(); },
  async sair() { await banco.sair(); Object.assign(S, { logado: false, clientes: [], ajustes: {}, msg: {}, foco: null }); try { localStorage.removeItem(GAVETA_MSG); } catch { /* nada guardado */ } desenhar(); },
};
document.addEventListener('click', (e) => {
  if (e.target === $('#janela')) return $('#janela').close();
  if (e.target.closest('.pular')) { e.preventDefault(); return $('#tela').focus(); }
  const el = e.target.closest('[data-a]');
  if (el?.closest('.agora') && Date.now() - trocouEm < 500) return e.preventDefault();
  if (el) CLIQUES[el.dataset.a]?.(el.dataset.id, el, e);
});

document.addEventListener('input', (e) => {
  const el = e.target, i = el.dataset.i;
  if (el.tagName === 'TEXTAREA') crescer(el);
  if (i === 'busca') { S.busca = el.value; $('#lista').innerHTML = listaClientes().s; }
  if (i === 'respondeu') $('#respondeu').innerHTML = janelaRespondeu(el.value).s;
  if (i === 'msg') {
    const id = el.dataset.id, m = mensagem(achar(id)); S.msg[id] = { ...S.msg[id], tipo: m.tipo, texto: el.value }; guardarMsg();
    const igual = el.value === m.padrao, aj = el.closest('.cartao').querySelector('.ajuda'); if (aj) { $('span', aj).hidden = !igual; $('button', aj).hidden = igual; }
    const a = el.closest('.cartao').querySelector('a[data-a=zap]'); if (a && !demo) a.href = R.linkZap(achar(id), el.value);
  }
  if (i === 'repetido') { const r = R.repetido(S.clientes, R.telefone(el.value)); erroEm(el.form, r ? `${r.nome} já tem esse telefone, na etapa ${R.ETAPAS[r.etapa]}.` : ''); }
  if (i === 'entrada') { const v = R.lerReais(el.value); if (v) $('.botao.principal', el.form).textContent = `Recebi ${R.reais(R.entrada({ valor: v }))}`; }
});

document.addEventListener('change', async (e) => {
  const el = e.target, c = achar(el.dataset.id);
  if (el.dataset.c === 'etapa') {
    if (el.value === 'fechado') { el.value = c.etapa; CLIQUES.fechou(c.id); } else if (el.value === 'nao') { el.value = c.etapa; CLIQUES.naoQuis(c.id); } else await agir('mover', c.id, `${c.nome} passou para ${R.ETAPAS[el.value]}.`, { etapa: el.value });
  }
  if (el.dataset.c === 'proximo' && !R.dataBoa(el.value)) {
    if (document.activeElement !== el || !el.value) { el.value = c.proximo ?? ''; avisar('Escolha uma data. Sem data, a pessoa some da sua fila.'); }
  } else if (el.dataset.c === 'proximo') await agir('adiar', c.id, `Data de ${c.nome} salva.`, { data: el.value });
  if (el.dataset.c === 'importar' && el.files[0]) {
    try {
      const t = await el.files[0].text(); let r;
      if (/^\s*[{[]/.test(t)) {
        const j = JSON.parse(t), l = (j.clientes ?? j).filter((x) => x?.nome), rep = l.filter((x) => achar(x.id) || R.repetido(S.clientes, x.telefone));
        const pararam = l.filter((x) => !rep.includes(x) && bloqueado(x.telefone));
        r = { entram: l.filter((x) => !rep.includes(x) && !pararam.includes(x)).map((x) => ({ ...R.novo(x), versao: undefined })), repetidos: rep.map((x) => x.nome), invalidos: [], pararam };
      } else r = R.prepararImportacao(R.lerCsv(t), S.clientes, S.ajustes.bloqueados);
      S.importar = r.entram;
      const n = r.entram.length;
      janela('Importar contatos', html`<p class="explica">${n ? `${n} ${n === 1 ? 'contato novo entra' : 'contatos novos entram'} em “A chamar”.` : 'Nenhum contato novo neste arquivo.'}${r.repetidos.length > 0 && ` ${r.repetidos.length} já ${r.repetidos.length === 1 ? 'existe e fica' : 'existem e ficam'} de fora.`}${r.pararam.length > 0 && ` ${r.pararam.length} pediram para parar e ficam de fora.`}${r.invalidos.length > 0 && ` ${r.invalidos.length} sem telefone válido: ${r.invalidos.slice(0, 5).join(', ')}.`}</p><div class="acoes">${n > 0 && html`<button class="botao principal" data-a="importarSim">Importar ${n}</button>`}<button class="botao" data-a="fecharJanela">${n ? 'Cancelar' : 'Fechar'}</button></div>`);
    } catch { avisar('Não consegui ler esse arquivo. Use a lista em CSV ou uma cópia baixada daqui.'); }
    el.value = '';
  }
});

const FORMULARIOS = {
  async achar(f, d) {
    const cidade = d.uf === 'DF' ? 'DF' : cidadeLimpa(d.cidade); if (!cidade) throw new Error('Escreva o nome da cidade.');
    const b = $('.principal', f); b.textContent = 'Procurando, até 30 segundos'; erroEm(f, '');
    try {
      // A demonstração não usa a internet: só empresas inventadas.
      const l = demo ? Array.from({ length: 8 }, (_, i) => ({ tags: { name: `Empresa Inventada ${i + 1}`, phone: `61 90000-01${10 + i}` } })) : await procurar(d.uf, cidade, d.ramo);
      S.achar = { ramo: d.ramo, uf: d.uf, cidade: d.cidade, itens: filtrarAchados(l, { lista: S.clientes, bloqueados: S.ajustes.bloqueados, cidade, ramo: d.ramo }) };
      desenhar();
    } finally { if (b.isConnected) b.textContent = 'Procurar'; }
  },
  async adicionar(f) {
    const l = [...new FormData(f).getAll('i')].map((i) => S.achar.itens[i]); if (!l.length) throw new Error('Escolha pelo menos uma empresa.');
    let ordem = S.clientes.reduce((m, c) => Math.max(m, c.ordem), 0);
    S.clientes.push(...await banco.salvarVarios(l.map((x) => R.novo({ ...x, origem: 'lista', ordem: ++ordem })))); mudancas++;
    S.achar = null; location.hash = '#/hoje'; desenhar(); avisar(l.length === 1 ? '1 empresa entrou na sua fila de ligações.' : `${l.length} empresas entraram na sua fila de ligações.`);
  },
  async nome(f, d) { const nome = d.nome.trim(); if (!nome) throw new Error('Escreva seu nome.'); await mudarAjustes((a) => ({ ...a, nome })); desenhar(); avisar('Nome salvo.'); },
  async entrar(f, d) { await banco.entrar(d.email.trim(), d.senha); S.pronto = false; await abrirTudo(); },
  async novo(f, d) {
    const nome = d.nome.trim(), tel = R.telefone(d.telefone), r = R.repetido(S.clientes, tel);
    if (!nome) throw new Error('Escreva o nome do negócio.');
    if (!tel) throw new Error('Confira o telefone: DDD e número, como (61) 90000-0000.');
    if (r) throw new Error(`${r.nome} já tem esse telefone, na etapa ${R.ETAPAS[r.etapa]}.`);
    if (bloqueado(tel)) throw new Error('Essa pessoa pediu para parar. Não chame de novo.');
    mudancas++; S.clientes.push(await banco.salvar(R.novo({ nome, telefone: tel, origem: d.origem, ramo: d.ramo.trim() })));
    $('#janela').close(); desenhar(); avisar(`${nome} entrou em “A chamar”.`);
  },
  async dados(f, d) {
    const c = achar(f.dataset.id), tel = d.telefone.trim() ? R.telefone(d.telefone) : '', valor = d.valor.trim() ? R.lerReais(d.valor) : c.valor, mensalidade = d.mensalidade.trim() ? R.lerReais(d.mensalidade) : c.mensalidade;
    if (tel === null) throw new Error('Confira o telefone: DDD e número, como (61) 90000-0000.');
    const r = R.repetido(S.clientes, tel, c.id); if (r) throw new Error(`${r.nome} já tem esse telefone.`);
    if (bloqueado(tel) && tel !== c.telefone) throw new Error('Esse telefone é de alguém que pediu para parar.');
    if (!valor || mensalidade === null) throw new Error('Escreva os valores só com números, como 1.500.');
    await mudar(c, { ...c, nome: d.nome.trim() || c.nome, telefone: tel, ramo: d.ramo.trim(), cidade: d.cidade.trim(), origem: d.origem, valor, mensalidade }, 'Dados salvos.');
  },
  async fechou(f, d) {
    const valor = R.lerReais(d.valor), mensalidade = R.lerReais(d.mensalidade);
    if (!valor || mensalidade === null) throw new Error('Escreva os valores só com números, como 1.500.');
    const antes = achar(f.dataset.id);
    $('#janela').close();
    if (await agir('fechou', f.dataset.id, null, { valor, mensalidade, entrega: d.entrega })) { const m = R.meta(S.clientes, hoje()); comemorar(); avisar(`${achar(f.dataset.id).nome} fechou! ${m.feitos} de ${m.alvo} em janeiro.`, () => { const at = achar(antes.id); mudar(at, { ...antes, versao: at.versao }); }); $('.marcas .cheia:nth-last-child(1 of .cheia)')?.classList.add('nova'); }
  },
  async anotar(f, d, tipo) { const texto = d.texto.trim(); if (!texto) return; if (!await agir('registrar', f.dataset.id, 'Anotação salva.', { tipo, texto })) { const n = $('#nota-nova'); if (n && !n.value) n.value = texto; } },
  async modelo(f, d) {
    const texto = d.texto.trim(); if (!texto) throw new Error('O texto está vazio.');
    await mudarAjustes((a) => ({ ...a, modelos: { ...a.modelos, [f.dataset.id]: texto } })); desenhar(); avisar(`${R.MODELOS[f.dataset.id].nome}: texto aprovado.`);
  },
};
document.addEventListener('submit', async (e) => {
  const f = e.target; if (!f.dataset.f) return;
  e.preventDefault(); if (f.ariaBusy === 'true') return;
  f.ariaBusy = 'true'; semRascunho = f;
  try { await FORMULARIOS[f.dataset.f](f, Object.fromEntries(new FormData(f)), e.submitter?.value); } catch (x) { if ($('.erro', f)) erroEm(f, x.message); else avisar(x.message); } finally { f.ariaBusy = 'false'; semRascunho = null; }
});

addEventListener('hashchange', () => { if ($('#janela').open) $('#janela').close(); desenhar(); });
// Ao voltar do WhatsApp ou de outro aparelho: busca o que mudou, sem perder o que está sendo escrito.
let saiuEm = 0, buscouEm = 0;
async function atualizar() {
  if (demo || !S.logado || $('#janela').open || Date.now() - buscouEm < 5000) return;
  buscouEm = Date.now();
  try { await recarregar(); if (!document.activeElement?.matches('input, textarea, select')) desenhar(); } catch (e) { if (e.codigo === 'login') { S.logado = false; desenhar(); } }
}
document.addEventListener('visibilitychange', () => { if (document.hidden) saiuEm = Date.now(); else if (Date.now() - saiuEm > 3000) atualizar(); });
addEventListener('focus', atualizar);

try { const g = JSON.parse(localStorage.getItem(GAVETA_MSG)); if (g) { S.msg = g.msg ?? {}; S.foco = g.foco; } } catch { /* começa limpo */ }
desenhar(); abrirTudo();
