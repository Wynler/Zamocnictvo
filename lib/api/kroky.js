import { supabase } from '../supabase';

export async function nacitajKroky(etapaId) {
  const { data, error } = await supabase
    .from('etapa_kroky')
    .select('*, dodavatelia(nazov)')
    .eq('etapa_id', etapaId)
    .order('poradie', { ascending: true });
  if (error) throw error;
  return (data || []).map(k => ({ ...k, dodavatelNazov: k.dodavatelia?.nazov || null }));
}

export async function pridajKrok(etapaId, krok) {
  const { data: existujuce } = await supabase.from('etapa_kroky').select('poradie').eq('etapa_id', etapaId).order('poradie', { ascending: false }).limit(1);
  const dalsiePoradie = existujuce && existujuce.length > 0 ? existujuce[0].poradie + 1 : 0;

  const { error } = await supabase.from('etapa_kroky').insert([{
    etapa_id: etapaId,
    poradie: dalsiePoradie,
    nazov: krok.nazov,
    dodavatel_id: krok.dodavatelId || null,
    pocet_ludi: krok.pocetLudi || null,
    planovany_od: krok.planovanyOd || null,
    planovany_do: krok.planovanyDo || null,
    stav: krok.stav || 'planovane',
    poznamka: krok.poznamka || null
  }]);
  if (error) throw error;
  return true;
}

export async function aktualizujKrok(id, polia) {
  const { error } = await supabase.from('etapa_kroky').update(polia).eq('id', id);
  if (error) throw error;
  return true;
}

export async function vymazKrok(id) {
  const { error } = await supabase.from('etapa_kroky').delete().eq('id', id);
  if (error) throw error;
  return true;
}
