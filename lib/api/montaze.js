import { supabase } from '../supabase';

export async function nacitajMontaze() {
  const { data, error } = await supabase
    .from('montaze')
    .select('*, zakazky(nazov), montaz_etapy(etapy(id, nazov))')
    .order('termin', { ascending: true, nullsFirst: false });

  if (error) throw error;
  return (data || []).map(m => ({
    ...m,
    zakazkaNazov: m.zakazky?.nazov || null,
    etapyNazvy: (m.montaz_etapy || []).map(me => me.etapy?.nazov).filter(Boolean)
  }));
}

export async function pridajMontaz(m) {
  const { data, error } = await supabase.from('montaze').insert([{
    zakazka_id: m.zakazkaId,
    tag: m.tag || null,
    nazov: m.nazov,
    planovany_zaciatok: m.planovanyZaciatok || null,
    termin: m.termin || null,
    stav: m.stav || 'planovane',
    zavisi_na_inom: !!m.zavisiNaInom,
    zavislost_popis: m.zavislostPopis || null,
    poznamka: m.poznamka || null
  }]).select('id').single();

  if (error) throw error;

  if (m.etapaIds && m.etapaIds.length) {
    const riadky = m.etapaIds.map(eid => ({ montaz_id: data.id, etapa_id: eid }));
    const { error: linkErr } = await supabase.from('montaz_etapy').insert(riadky);
    if (linkErr) throw linkErr;
  }

  return data.id;
}

export async function aktualizujMontaz(id, m) {
  const { error } = await supabase.from('montaze').update({
    tag: m.tag || null,
    nazov: m.nazov,
    planovany_zaciatok: m.planovanyZaciatok || null,
    termin: m.termin || null,
    stav: m.stav || 'planovane',
    zavisi_na_inom: !!m.zavisiNaInom,
    zavislost_popis: m.zavislostPopis || null,
    poznamka: m.poznamka || null
  }).eq('id', id);

  if (error) throw error;
  return true;
}

export async function prepniStavMontaze(id, stav) {
  const { error } = await supabase.from('montaze').update({ stav }).eq('id', id);
  if (error) throw error;
  return true;
}

export async function vymazMontaz(id) {
  const { error } = await supabase.from('montaze').delete().eq('id', id);
  if (error) throw error;
  return true;
}
