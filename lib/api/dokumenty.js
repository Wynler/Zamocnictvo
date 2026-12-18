import { supabase } from '../supabase';

const BUCKET = 'dokumenty';

export const TYPY_DOKUMENTOV = {
  rozpocet: 'Rozpočet',
  vtd: 'VTD',
  montazka: 'Montážka',
  objednavka: 'Objednávka'
};

function verejnaUrl(storagePath) {
  const { data } = supabase.storage.from(BUCKET).getPublicUrl(storagePath);
  return data.publicUrl;
}

export async function nacitajDokumentyZakazky(zakazkaId) {
  const { data, error } = await supabase
    .from('dokumenty')
    .select('*')
    .eq('zakazka_id', zakazkaId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data || []).map(d => ({ ...d, url: verejnaUrl(d.storage_path) }));
}

export async function nacitajDokumentyEtapy(etapaId) {
  const { data, error } = await supabase
    .from('dokumenty')
    .select('*')
    .eq('etapa_id', etapaId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data || []).map(d => ({ ...d, url: verejnaUrl(d.storage_path) }));
}

export async function nacitajDokumentyObjednavky(objednavkaId) {
  const { data, error } = await supabase
    .from('dokumenty')
    .select('*')
    .eq('objednavka_id', objednavkaId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data || []).map(d => ({ ...d, url: verejnaUrl(d.storage_path) }));
}

export async function nahrajDokument(file, { zakazkaId, etapaId, objednavkaId, typ }) {
  const cestaBezpecna = `${Date.now()}-${file.name.replace(/[^A-Za-z0-9._-]/g, '_')}`;
  const { error: eUpload } = await supabase.storage.from(BUCKET).upload(cestaBezpecna, file);
  if (eUpload) throw eUpload;

  const { error: eInsert } = await supabase.from('dokumenty').insert([{
    zakazka_id: zakazkaId || null,
    etapa_id: etapaId || null,
    objednavka_id: objednavkaId || null,
    typ,
    nazov: file.name,
    storage_path: cestaBezpecna
  }]);
  if (eInsert) throw eInsert;
  return true;
}

export async function vymazDokument(dokument) {
  const { error: eStorage } = await supabase.storage.from(BUCKET).remove([dokument.storage_path]);
  if (eStorage) throw eStorage;

  const { error: eDb } = await supabase.from('dokumenty').delete().eq('id', dokument.id);
  if (eDb) throw eDb;
  return true;
}
