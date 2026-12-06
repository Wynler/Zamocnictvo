import { supabase } from '../supabase';

export async function nacitajMaterialEtapy(etapaId) {
  const { data, error } = await supabase
    .from('material_objednavky')
    .select('*, dodavatelia(nazov)')
    .eq('etapa_id', etapaId)
    .order('created_at', { ascending: true });
  if (error) throw error;
  return (data || []).map(m => ({ ...m, dodavatelNazov: m.dodavatelia?.nazov || null }));
}

export async function nacitajVsetokMaterial() {
  const { data, error } = await supabase
    .from('material_objednavky')
    .select('*, dodavatelia(nazov), etapy(nazov, tag, zakazky(nazov))')
    .order('created_at', { ascending: true });
  if (error) throw error;
  return (data || []).map(m => ({
    ...m,
    dodavatelNazov: m.dodavatelia?.nazov || null,
    etapaNazov: m.etapy?.nazov || null,
    etapaTag: m.etapy?.tag || null,
    zakazkaNazov: m.etapy?.zakazky?.nazov || null
  }));
}

export async function nacitajDodavatelovNaVyber() {
  const { data, error } = await supabase.from('dodavatelia').select('id, nazov').order('nazov');
  if (error) throw error;
  return data || [];
}

export async function pridajMaterial(etapaId, m) {
  const { error } = await supabase.from('material_objednavky').insert([{
    etapa_id: etapaId,
    profil: m.profil,
    akost: m.akost || null,
    mnozstvo: m.mnozstvo || null,
    hmotnost: m.hmotnost || null,
    poznamka: m.poznamka || null,
    stav: m.stav || 'chyba',
    termin_dodania: m.terminDodania || null,
    dodavatel_id: m.dodavatelId || null
  }]);
  if (error) throw error;
  return true;
}

export async function aktualizujMaterial(id, m) {
  const { error } = await supabase.from('material_objednavky').update({
    profil: m.profil,
    akost: m.akost || null,
    mnozstvo: m.mnozstvo || null,
    hmotnost: m.hmotnost || null,
    poznamka: m.poznamka || null,
    stav: m.stav || 'chyba',
    termin_dodania: m.terminDodania || null,
    dodavatel_id: m.dodavatelId || null
  }).eq('id', id);
  if (error) throw error;
  return true;
}

export function vytvorTextDopytu(polozky) {
  const riadky = polozky.map(m => {
    const nazov = m.akost ? `${m.profil} ${m.akost}` : m.profil;
    return `${nazov}\t\t${m.mnozstvo || ''}`;
  });
  return `Dobrý deň,\nDopytujem:\n${riadky.join('\n')}\n\nĎakujem`;
}

export async function nastavStavMaterialu(id, stav) {
  const { error } = await supabase.from('material_objednavky').update({ stav }).eq('id', id);
  if (error) throw error;
  return true;
}

export async function nastavTerminADodavatela(id, terminDodania, dodavatelId) {
  const { error } = await supabase.from('material_objednavky').update({
    termin_dodania: terminDodania || null,
    dodavatel_id: dodavatelId || null
  }).eq('id', id);
  if (error) throw error;
  return true;
}

export async function vymazMaterial(id) {
  const { error } = await supabase.from('material_objednavky').delete().eq('id', id);
  if (error) throw error;
  return true;
}
