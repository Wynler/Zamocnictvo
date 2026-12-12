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

export async function ulozOznaceneLakovanie(etapaId, oznaceneRiadky) {
  const { error: e1 } = await supabase.from('spojovaci_zoznamy').upsert(
    { etapa_id: etapaId, typ: 'farba_vyber', obsah: JSON.stringify(oznaceneRiadky) },
    { onConflict: 'etapa_id,typ' }
  );
  if (e1) throw e1;

  const { error: e2 } = await supabase.from('spojovaci_zoznamy').upsert(
    { etapa_id: etapaId, typ: 'farba', obsah: oznaceneRiadky.join('\n') },
    { onConflict: 'etapa_id,typ' }
  );
  if (e2) throw e2;
  return true;
}
