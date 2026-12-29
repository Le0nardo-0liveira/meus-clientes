// Acha empresas no OpenStreetMap, um mapa aberto e grátis. Só o estado, a cidade e o ramo saem daqui.
import { telefone, chave } from './regras.js?v=8626cb412e';

export const RAMOS = {
  oficina: ['Oficina e pneus', '["shop"~"^(car_repair|tyres|car_parts|motorcycle_repair)$"]'],
  beleza: ['Salão e estética', '["shop"~"^(beauty|hairdresser|cosmetics|massage)$"]'],
  comida: ['Restaurante e lanchonete', '["amenity"~"^(restaurant|fast_food|cafe|bar|ice_cream)$"]'],
  padaria: ['Padaria e confeitaria', '["shop"~"^(bakery|confectionery|pastry)$"]'],
  pet: ['Pet shop e veterinário', '[~"^(shop|amenity)$"~"^(pet|pet_grooming|veterinary)$"]'],
  saude: ['Clínica e dentista', '["amenity"~"^(clinic|dentist|doctors)$"]'],
  festa: ['Festas e eventos', '[~"^(amenity|shop)$"~"^(events_venue|party|florist)$"]'],
  casa: ['Móveis e construção', '["shop"~"^(furniture|glaziery|doityourself|hardware|kitchen|curtain|carpet|paint)$"]'],
  academia: ['Academia', '["leisure"="fitness_centre"]'],
  loja: ['Roupas, ótica e presentes', '["shop"~"^(clothes|shoes|optician|gift|jewelry)$"]'],
};
export const ESTADOS = 'AC AL AM AP BA CE DF ES GO MA MG MS MT PA PB PE PI PR RJ RN RO RR RS SC SE SP TO'.split(' ');
const SERVIDORES = ['https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter'];
const MINUSCULAS = new Set(['de', 'da', 'do', 'das', 'dos', 'e']);
// Só letras, espaço, hífen e apóstrofo entram na consulta.
export const cidadeLimpa = (v) => String(v).normalize('NFC').replace(/[^\p{L}\s'-]/gu, '').trim().replace(/\s+/g, ' ').slice(0, 60).toLowerCase().split(' ').map((p, i) => (i && MINUSCULAS.has(p) ? p : p.charAt(0).toUpperCase() + p.slice(1))).join(' ');

export function consulta(uf, cidade, ramo) {
  const area = uf === 'DF' ? 'area["ISO3166-2"="BR-DF"]->.a;' : `area["ISO3166-2"="BR-${uf}"]->.e;rel(area.e)["boundary"="administrative"]["admin_level"="8"]["name"="${cidade}"];map_to_area->.a;`;
  return `[out:json][timeout:20];${area}nwr(area.a)${RAMOS[ramo][1]}["name"][!"website"][!"contact:website"][!"url"][!"brand:wikidata"][~"^(phone|contact:phone|contact:mobile|contact:whatsapp)$"~"."];out tags 300;`;
}
// Tira quem já está na lista, quem pediu para parar, telefones repetidos e números inválidos.
export function filtrar(elementos, { lista, bloqueados = [], cidade, ramo }) {
  const vistos = new Set([...lista.map((c) => chave(c.telefone)), ...bloqueados]), r = [];
  for (const { tags: t = {} } of elementos) {
    const tel = ['contact:whatsapp', 'contact:mobile', 'phone', 'contact:phone'].flatMap((k) => (t[k] ?? '').split(/[;,/]/)).map(telefone).filter(Boolean).sort((a, b) => b.length - a.length)[0];
    if (!t.name || !tel || vistos.has(chave(tel))) continue;
    vistos.add(chave(tel));
    r.push({ nome: t.name.slice(0, 80), telefone: tel, ramo: RAMOS[ramo][0].toLowerCase(), cidade, site: t['contact:instagram'] || t['contact:facebook'] ? 'só rede social no mapa' : 'site não conferido' });
  }
  return r;
}
export async function procurar(uf, cidade, ramo) {
  const q = consulta(uf, cidade, ramo);
  for (const s of SERVIDORES) {
    try {
      const r = await fetch(s, { method: 'POST', body: new URLSearchParams({ data: q }), signal: AbortSignal.timeout(25000) });
      if (!r.ok) continue;
      const j = await r.json();
      if (!j.remark) return j.elements;
    } catch { /* tenta o outro servidor */ }
  }
  throw new Error('O mapa está ocupado. Espere um minuto e tente de novo.');
}
