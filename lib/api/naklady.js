import { supabase } from '../supabase';

export const STAVY_NAKLADU = ['planovane', 'naložené', 'dorucene'];
export const STAV_NAKLADU_INFO = {
  planovane: { label: 'Plánované', farba: 'bg-gray-700 text-gray-300' },
  'naložené': { label: 'Naložené', farba: 'bg-blue-900 text-blue-300' },
  dorucene: { label: 'Doručené', farba: 'bg-green-900 text-green-300' }
};

export async function nacitajNaklady(etapaId) {
  const { data, error } = await supabase
    .from('naklady')
    .select('*, dodavatelia(nazov), naklad_dielce(*, dielce(cislo_dielca, nazov))')
    .eq('etapa_id', etapaId)
    .order('created_at', { ascending: true });
  if (error) throw error;
  return (data || []).map(n => ({
    ...n,
    dodavatelNazov: n.dodavatelia?.nazov || null,
    polozky: (n.naklad_dielce || []).map(p => ({
      ...p,
      cisloDielca: p.dielce?.cislo_dielca || null,
      nazovDielca: p.dielce?.nazov || null
    }))
  }));
}

export async function nastavStavNakladu(id, stav) {
  const { error } = await supabase.from('naklady').update({ stav }).eq('id', id);
  if (error) throw error;
  return true;
}
