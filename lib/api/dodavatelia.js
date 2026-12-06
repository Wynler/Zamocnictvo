import { supabase } from '../supabase';

export async function nacitajDodavatelov() {
  const { data, error } = await supabase
    .from('dodavatelia')
    .select('*')
    .order('nazov', { ascending: true });
  if (error) throw error;
  return data || [];
}

export async function pridajDodavatela(d) {
  const { error } = await supabase.from('dodavatelia').insert([{
    nazov: d.nazov,
    kategoria: d.kategoria || null,
    kontaktna_osoba: d.kontaktnaOsoba || null,
    telefon: d.telefon || null,
    email: d.email || null,
    adresa: d.adresa || null,
    poznamka: d.poznamka || null
  }]);
  if (error) throw error;
  return true;
}

export async function aktualizujDodavatela(id, d) {
  const { error } = await supabase.from('dodavatelia').update({
    nazov: d.nazov,
    kategoria: d.kategoria || null,
    kontaktna_osoba: d.kontaktnaOsoba || null,
    telefon: d.telefon || null,
    email: d.email || null,
    adresa: d.adresa || null,
    poznamka: d.poznamka || null
  }).eq('id', id);
  if (error) throw error;
  return true;
}

export async function vymazDodavatela(id) {
  const { error } = await supabase.from('dodavatelia').delete().eq('id', id);
  if (error) throw error;
  return true;
}
