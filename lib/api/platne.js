import { supabase } from '../supabase';

export async function nacitajPlatneEtapy(etapaId) {
  const { data, error } = await supabase
    .from('platne')
    .select('*')
    .eq('etapa_id', etapaId)
    .order('created_at', { ascending: true });
  if (error) throw error;
  return data || [];
}

export async function nacitajVsetkyPlatne() {
  const { data, error } = await supabase
    .from('platne')
    .select('*, etapy(nazov, tag, zakazky(nazov))')
    .order('created_at', { ascending: true });
  if (error) throw error;
  return (data || []).map(p => ({
    ...p,
    etapaNazov: p.etapy?.nazov || null,
    etapaTag: p.etapy?.tag || null,
    zakazkaNazov: p.etapy?.zakazky?.nazov || null
  }));
}

export async function pridajPlatnu(etapaId, p) {
  const { error } = await supabase.from('platne').insert([{
    etapa_id: etapaId,
    popis: p.popis,
    hrubka: p.hrubka || null,
    akost: p.akost || null,
    pocet_ks: p.pocetKs || null,
    hmotnost: p.hmotnost || null,
    zadane_datum: p.zadaneDatum || null,
    poznamka: p.poznamka || null
  }]);
  if (error) throw error;
  return true;
}

export async function prepniSpravene(id, spravene) {
  const { error } = await supabase.from('platne').update({
    spravene,
    spravene_datum: spravene ? new Date().toISOString().slice(0, 10) : null
  }).eq('id', id);
  if (error) throw error;
  return true;
}

export async function vymazPlatnu(id) {
  const { error } = await supabase.from('platne').delete().eq('id', id);
  if (error) throw error;
  return true;
}
