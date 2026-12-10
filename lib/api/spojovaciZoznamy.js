import { supabase } from '../supabase';

export async function nacitajZoznamyEtapy(etapaId) {
  const { data, error } = await supabase
    .from('spojovaci_zoznamy')
    .select('*')
    .eq('etapa_id', etapaId);
  if (error) throw error;
  const mapa = {};
  for (const row of data || []) mapa[row.typ] = row.obsah;
  return mapa;
}
