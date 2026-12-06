import { supabase } from '../supabase';

export async function nacitajUlohy() {
  const { data, error } = await supabase
    .from('todolist')
    .select('*, zakazky(nazov)')
    .order('termin', { ascending: true, nullsFirst: false });

  if (error) throw error;
  return (data || []).map(u => ({ ...u, zakazkaNazov: u.zakazky?.nazov || null }));
}

export async function pridajUlohu(uloha) {
  const { error } = await supabase.from('todolist').insert([{
    nazov: uloha.nazov,
    popis: uloha.popis || null,
    kategoria: uloha.kategoria || 'ine',
    zakazka_id: uloha.zakazkaId || null,
    tag: uloha.tag || null,
    termin: uloha.termin || null,
    priorita: uloha.priorita || 'stredna',
    zavisi_na_inom: !!uloha.zavisiNaInom,
    zavislost_popis: uloha.zavislostPopis || null,
    stav: uloha.stav || 'otvorene'
  }]);
  if (error) throw error;
  return true;
}

export async function aktualizujUlohu(id, uloha) {
  const { error } = await supabase.from('todolist').update({
    nazov: uloha.nazov,
    popis: uloha.popis || null,
    kategoria: uloha.kategoria || 'ine',
    zakazka_id: uloha.zakazkaId || null,
    tag: uloha.tag || null,
    termin: uloha.termin || null,
    priorita: uloha.priorita || 'stredna',
    zavisi_na_inom: !!uloha.zavisiNaInom,
    zavislost_popis: uloha.zavislostPopis || null,
    stav: uloha.stav || 'otvorene'
  }).eq('id', id);
  if (error) throw error;
  return true;
}

export async function prepniStavUlohy(id, stav) {
  const { error } = await supabase.from('todolist').update({ stav }).eq('id', id);
  if (error) throw error;
  return true;
}

export async function vymazUlohu(id) {
  const { error } = await supabase.from('todolist').delete().eq('id', id);
  if (error) throw error;
  return true;
}
