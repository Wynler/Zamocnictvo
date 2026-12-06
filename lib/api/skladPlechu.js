import { supabase } from '../supabase';

// Vráti najnovší nahlásený stav pre každú hrúbku (posledný záznam podľa dátumu)
export async function nacitajNajnovsieStavy() {
  const { data, error } = await supabase
    .from('sklad_plechu_stav')
    .select('*')
    .order('datum', { ascending: false });
  if (error) throw error;

  const najnovsie = {};
  for (const row of data || []) {
    if (!najnovsie[row.hrubka]) najnovsie[row.hrubka] = row;
  }
  return Object.values(najnovsie);
}
