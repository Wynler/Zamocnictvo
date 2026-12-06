import { supabase } from '../supabase';

export async function nacitajMaterialEtapy(etapaId) {
  const { data, error } = await supabase
    .from('material_objednavky')
    .select('*')
    .eq('etapa_id', etapaId)
    .order('created_at', { ascending: true });
  if (error) throw error;
  return data || [];
}

export async function nacitajVsetokMaterial() {
  const { data, error } = await supabase
    .from('material_objednavky')
    .select('*, etapy(nazov, tag, zakazky(nazov))')
    .order('created_at', { ascending: true });
  if (error) throw error;
  return (data || []).map(m => ({
    ...m,
    etapaNazov: m.etapy?.nazov || null,
    etapaTag: m.etapy?.tag || null,
    zakazkaNazov: m.etapy?.zakazky?.nazov || null
  }));
}

export async function pridajMaterial(etapaId, m) {
  const { error } = await supabase.from('material_objednavky').insert([{
    etapa_id: etapaId,
    profil: m.profil,
    mnozstvo: m.mnozstvo || null,
    hmotnost: m.hmotnost || null,
    poznamka: m.poznamka || null,
    stav: m.stav || 'chyba'
  }]);
  if (error) throw error;
  return true;
}

export async function aktualizujMaterial(id, m) {
  const { error } = await supabase.from('material_objednavky').update({
    profil: m.profil,
    mnozstvo: m.mnozstvo || null,
    hmotnost: m.hmotnost || null,
    poznamka: m.poznamka || null,
    stav: m.stav || 'chyba'
  }).eq('id', id);
  if (error) throw error;
  return true;
}

export async function nastavStavMaterialu(id, stav) {
  const { error } = await supabase.from('material_objednavky').update({ stav }).eq('id', id);
  if (error) throw error;
  return true;
}

export async function vymazMaterial(id) {
  const { error } = await supabase.from('material_objednavky').delete().eq('id', id);
  if (error) throw error;
  return true;
}
