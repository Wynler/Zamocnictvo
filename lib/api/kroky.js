import { supabase } from '../supabase';

export function kategoriaKroku(nazov) {
  if (/doprava/i.test(nazov)) return 'doprava';
  if (/lakov|zinkov/i.test(nazov)) return 'dodavatel';
  if (/mont[áa][žz]/i.test(nazov)) return 'montaz';
  return 'vyroba';
}

export const STAVY_PODLA_KATEGORIE = {
  vyroba: [
    { key: 'planovane', label: 'Plán' },
    { key: 'v_procese', label: 'V procese' },
    { key: 'hotovo', label: 'Ukončené' }
  ],
  doprava: [
    { key: 'nezadane', label: 'Nezadané' },
    { key: 'objednane', label: 'Objednané' },
    { key: 'hotovo', label: 'Hotovo' }
  ],
  dodavatel: [
    { key: 'nezadane', label: 'Nezadané' },
    { key: 'objednane', label: 'Objednané' },
    { key: 'v_procese', label: 'V procese' },
    { key: 'pripravene', label: 'Pripravené na odber' }
  ],
  montaz: [
    { key: 'nezadane', label: 'Nezadané' },
    { key: 'pripravene', label: 'Pripravené' },
    { key: 'v_procese', label: 'V procese' },
    { key: 'hotovo', label: 'Ukončené' }
  ]
};

const TERMINALNE_STAVY = ['hotovo', 'pripravene'];

export function labelStavuKroku(krok) {
  const zoznam = STAVY_PODLA_KATEGORIE[kategoriaKroku(krok.nazov)];
  return zoznam.find(s => s.key === krok.stav)?.label || krok.stav;
}

/**
 * Nájde prvý nedokončený krok etapy (podľa poradia) — to, na čom sa
 * momentálne pracuje alebo čaká. Vráti null, ak sú všetky kroky hotové
 * alebo etapa nemá žiadne kroky.
 */
export function aktualnyKrokEtapy(kroky) {
  if (!kroky || kroky.length === 0) return null;
  const zoradene = [...kroky].sort((a, b) => a.poradie - b.poradie);
  const nedokonceny = zoradene.find(k => !TERMINALNE_STAVY.includes(k.stav));
  if (!nedokonceny) return null;
  return { nazov: nedokonceny.nazov, label: labelStavuKroku(nedokonceny) };
}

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
