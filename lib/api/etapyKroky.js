import { supabase } from '../supabase';

const POLIA = `
  stav, datum_vyroby_od, datum_vyroby_do,
  zinkovanie, zinkovna_dodavatel_id, zinkovna_odoslane, zinkovna_hotove, zinkovna_poznamka,
  farba, farba_ton, lakovna_dodavatel_id, lakovna_odoslane, lakovna_hotove, lakovna_poznamka,
  montaz_pevny_od, montaz_pevny_do,
  spojovaci_material, spojovaci_definovany, spojovaci_dopyt, spojovaci_objednany,
  spojovaci_lakovanie_potrebne, spojovaci_lakovanie_hotovo, spojovaci_sklad,
  vtd_schvalena, vtd_datum, montazne_vykresy_pripravene,
  zinkovna:zinkovna_dodavatel_id(id, nazov),
  lakovna:lakovna_dodavatel_id(id, nazov)
`;

export async function nacitajKrokyEtapy(etapaId) {
  const { data, error } = await supabase
    .from('etapy')
    .select(POLIA)
    .eq('id', etapaId)
    .single();
  if (error) throw error;
  return data;
}

export async function aktualizujPolia(etapaId, polia) {
  const { error } = await supabase.from('etapy').update(polia).eq('id', etapaId);
  if (error) throw error;
  return true;
}
