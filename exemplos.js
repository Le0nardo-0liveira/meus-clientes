// Clientes INVENTADOS, para a demonstração. Nenhum nome ou telefone é real.
import { novo, ACOES, somar, MODELOS } from './regras.js?v=8626cb412e';
export const DIA = '2027-01-12';

export function exemplos() {
  let n = 0;
  const em = (dias, hora = 10) => { const hoje = somar(DIA, -dias); return { hoje, agora: new Date(`${hoje}T${String(hora).padStart(2, '0')}:00:00`) }; };
  const c = (nome, ramo, cidade, nota, avaliacoes, site = 'sem site', d = {}) => novo({ nome, ramo, cidade, nota, avaliacoes, site, origem: 'lista', telefone: `55619000000${String(++n).padStart(2, '0')}`, ordem: n, ...d });
  const faz = (x, ...passos) => (passos[0][0] === 'enviei' ? [['autorizou', passos[0][1]], ...passos] : passos).reduce((y, [a, dias, extra]) => ACOES[a](y, { ...em(dias, 9 + (n % 7)), ...extra }), x);
  const clientes = [
    faz(c('Buffet Lua Cheia', 'buffet infantil', 'Exemplópolis', 4.8, 412), ['enviei', 4], ['respondeu', 0]),
    faz(c('Oficina Dois Irmãos', 'oficina', 'Vila Modelo', 4.9, 187), ['enviei', 6], ['respondeu', 5], ['proposta', 1]),
    faz(c('Clínica Bem Cuidar', 'estética', 'Exemplópolis', 4.7, 268, 'só Instagram'), ['enviei', 7], ['respondeu', 6], ['enviei', 5], ['enviei', 4], ['enviei', 1]),
    faz(c('Vidraçaria Cristal Azul', 'vidraçaria', 'Vila Modelo', 5, 96), ['enviei', 2]),
    faz(c('Espaço Quintal da Festa', 'eventos', 'Exemplópolis', 4.5, 530), ['enviei', 4]),
    faz(c('Marmoraria Pedra Boa', 'marmoraria', 'Porto Exemplo', 4.6, 74), ['enviei', 2]),
    faz(c('Pet Sol', 'pet shop', 'Exemplópolis', null, null, '', { origem: 'indicacao' }), ['enviei', 8], ['respondeu', 7], ['proposta', 6], ['fechou', 5]),
    faz(c('Studio Lótus', 'estética', 'Vila Modelo', 4.9, 341), ['enviei', 8], ['respondeu', 8], ['proposta', 7], ['fechou', 6, { valor: 140000, mensalidade: 12000 }], ['pagou', 1]),
    faz(c('Buffet Nome Inventado', 'buffet infantil', 'Porto Exemplo', 4.4, 220), ['enviei', 7], ['respondeu', 6], ['proposta', 5], ['fechou', 1]),
    faz(c('Auto Elétrica Faísca', 'auto elétrica', 'Exemplópolis', 4.8, 133), ['enviei', 5], ['naoQuis', 4, { motivo: 'já tem site' }]),
    faz(c('Casa do Móvel Antigo', 'móveis', 'Vila Modelo', 4.7, 88), ['enviei', 0]),
    faz(c('Borracharia Estrela', 'oficina', 'Exemplópolis', 4.6, 61), ['enviei', 0]),
    faz(c('Festa & Cia Modelo', 'eventos', 'Porto Exemplo', 4.3, 155), ['enviei', 0]),
    faz(c('Doce Encontro Confeitaria', 'confeitaria', 'Exemplópolis', null, null, '', { origem: 'indicacao' }), ['autorizou', 0, { meio: 'indicação' }]),
    c('Buffet Castelinho Feliz', 'buffet infantil', 'Vila Modelo', 4.9, 702),
    faz(c('Mecânica Ponto Certo', 'oficina', 'Exemplópolis', 4.8, 245), ['naoAtendeu', 1]),
    c('Estética Flor de Lis', 'estética', 'Porto Exemplo', 4.6, 190, 'só Instagram'),
    c('Vidros Horizonte', 'vidraçaria', 'Vila Modelo', 5, 58),
    c('Salão Recanto das Festas', 'eventos', 'Exemplópolis', 4.5, 377),
  ].map((x) => ({ ...x, versao: 1 }));
  return { clientes, ajustes: { nome: 'Bia', modelos: Object.fromEntries(Object.entries(MODELOS).map(([k, m]) => [k, m.texto])) } };
}
