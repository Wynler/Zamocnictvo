import { supabase } from '../supabase';

export const STAVY_OBJEDNAVKY = ['nezadane', 'objednane', 'dodane'];
export const STAV_INFO = {
  nezadane: { label: 'Nezadané', farba: 'bg-red-900 text-red-300' },
  objednane: { label: 'Objednané', farba: 'bg-blue-900 text-blue-300' },
  dodane: { label: 'Dodané', farba: 'bg-green-900 text-green-300' }
};

export async function nacitajObjednavkyEtapy(etapaId) {
  const { data, error } = await supabase
    .from('objednavky')
    .select('*, dodavatelia(nazov)')
    .eq('etapa_id', etapaId)
    .order('created_at', { ascending: true });
  if (error) throw error;
  return (data || []).map(o => ({ ...o, dodavatelNazov: o.dodavatelia?.nazov || null }));
}

export async function nacitajVsetkyObjednavky() {
  const { data, error } = await supabase
    .from('objednavky')
    .select('*, dodavatelia(nazov), etapy(nazov, tag, zakazky(nazov))')
    .order('created_at', { ascending: true });
  if (error) throw error;
  return (data || []).map(o => ({
    ...o,
    dodavatelNazov: o.dodavatelia?.nazov || null,
    etapaNazov: o.etapy?.nazov || null,
    etapaTag: o.etapy?.tag || null,
    zakazkaNazov: o.etapy?.zakazky?.nazov || null
  }));
}

export async function nastavStavObjednavky(id, stav) {
  const { error } = await supabase.from('objednavky').update({ stav }).eq('id', id);
  if (error) throw error;
  return true;
}
