// Guarda e busca os clientes: no Supabase ou, na demonstração, só neste aparelho.
import { SUPABASE_URL, SUPABASE_CHAVE } from './config.js?v=978716624e';
import { exemplos, DIA } from './exemplos.js?v=978716624e';

// Com "?demo" no endereço, abre a demonstração mesmo com o banco ligado.
export const demo = !(SUPABASE_URL && SUPABASE_CHAVE) || new URLSearchParams(location.search).has('demo');
// Na demonstração, o dia é fixo em janeiro, para a meta aparecer andando.
export const agora = () => {
  const d = new Date();
  if (demo) { const [a, m, x] = DIA.split('-').map(Number); d.setFullYear(a, m - 1, x); }
  return d;
};
const falha = (msg, codigo) => Object.assign(new Error(msg), { codigo });

// ---------- demonstração ----------
const GAVETA = 'meus-clientes-demo-8';
const local = {
  ler() { try { return JSON.parse(localStorage.getItem(GAVETA)); } catch { return null; } },
  gravar(d) { try { localStorage.setItem(GAVETA, JSON.stringify(d)); } catch { /* sem espaço ou janela privada: segue só na memória */ } },
};
let memoria = null;
const bancoDemo = {
  iniciar: async () => ({ logado: true }),
  async carregar() { memoria ??= local.ler() ?? exemplos(); return structuredClone(memoria); },
  async salvar(c) {
    const i = memoria.clientes.findIndex((x) => x.id === c.id), n = { ...c, versao: (c.versao ?? 0) + 1 };
    if (i < 0) memoria.clientes.push(n); else memoria.clientes[i] = n;
    local.gravar(memoria); return structuredClone(n);
  },
  async salvarVarios(l) { const r = []; for (const c of l) r.push(await this.salvar(c)); return r; },
  async excluir(id) { memoria.clientes = memoria.clientes.filter((c) => c.id !== id); local.gravar(memoria); },
  async lerAjustes() { return structuredClone(memoria.ajustes); },
  async salvarAjustes(a) { memoria.ajustes = a; local.gravar(memoria); },
  async recomecar() { memoria = exemplos(); local.gravar(memoria); },
};

// ---------- Supabase ----------
let ligacao = null;
const conectar = () => (ligacao ??= new Promise((ok, ruim) => {
  const s = document.createElement('script');
  s.src = new URL('./supabase.js?v=978716624e', import.meta.url);
  s.onload = () => ok(window.supabase.createClient(SUPABASE_URL, SUPABASE_CHAVE, { auth: { storageKey: 'meus-clientes', detectSessionInUrl: false } }));
  s.onerror = () => { ligacao = null; ruim(falha('Sem conexão. Confira a internet e tente de novo.')); };
  document.head.append(s);
}));
function conferir({ data, error, status }) {
  if (!error) return data;
  if (error.code === 'invalid_credentials') throw falha('E-mail ou senha incorretos.');
  if (error.code === 'over_request_rate_limit') throw falha('Muitas tentativas. Espere alguns minutos.');
  if (error.name === 'AuthRetryableFetchError' || status === 0) throw falha('Sem conexão. Confira a internet e tente de novo.');
  if (status === 401 || error.code === '42501' || error.code === 'PGRST301') throw falha('Entre na sua conta de novo.', 'login');
  if (['42P01', 'PGRST205'].includes(error.code)) throw falha('O banco ainda não foi preparado. Rode o arquivo banco.sql no Supabase.');
  if (error.code === '23505') throw falha('Esse telefone já está na sua lista.');
  console.error(error.code, error.message);
  throw falha('O banco recusou a mudança. Tente de novo.');
}
// Só as colunas da tabela vão para o banco.
const COLUNAS = ['id', 'nome', 'telefone', 'ramo', 'cidade', 'origem', 'site', 'nota', 'avaliacoes', 'etapa', 'vez', 'tentativas', 'proximo', 'valor', 'mensalidade', 'motivo', 'fechado_em', 'pago_em', 'ordem', 'historico'];
const linha = (c) => ({ ...Object.fromEntries(COLUNAS.map((k) => [k, c[k] ?? null])), versao: (c.versao ?? 0) + 1 });
const bancoNuvem = {
  async iniciar() { const { session } = conferir(await (await conectar()).auth.getSession()); return { logado: !!session }; },
  async entrar(email, password) { conferir(await (await conectar()).auth.signInWithPassword({ email, password })); },
  async sair() { await (await conectar()).auth.signOut({ scope: 'local' }); },
  async carregar() {
    const b = await conectar(), clientes = [];
    for (let de = 0; ; de += 1000) {
      const parte = conferir(await b.from('mc_clientes').select([...COLUNAS, 'versao'].join(',')).order('id').range(de, de + 999));
      clientes.push(...parte);
      if (parte.length < 1000) break;
    }
    const a = conferir(await b.from('mc_ajustes').select('dados').maybeSingle());
    return { clientes, ajustes: a?.dados ?? {} };
  },
  // A versão impede que um aparelho grave por cima do que o outro acabou de mudar.
  async salvar(c) {
    const b = await conectar(), t = b.from('mc_clientes');
    const r = conferir(await (c.versao ? t.update(linha(c)).eq('id', c.id).eq('versao', c.versao) : t.insert(linha(c))).select([...COLUNAS, 'versao'].join(',')));
    if (!r.length) throw falha('Este cliente mudou em outro aparelho. A lista foi atualizada, confira e repita.', 'versao');
    return r[0];
  },
  async salvarVarios(l) { return conferir(await (await conectar()).from('mc_clientes').insert(l.map(linha)).select([...COLUNAS, 'versao'].join(','))); },
  async excluir(id) { conferir(await (await conectar()).from('mc_clientes').delete().eq('id', id)); },
  async lerAjustes() { return conferir(await (await conectar()).from('mc_ajustes').select('dados').maybeSingle())?.dados ?? {}; },
  async salvarAjustes(dados) { conferir(await (await conectar()).from('mc_ajustes').upsert({ dados }, { onConflict: 'user_id' })); },
};
export const banco = demo ? bancoDemo : bancoNuvem;
