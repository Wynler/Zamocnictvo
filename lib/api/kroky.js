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

/**
 * Celkový stav etapy odvodený z reálneho priebehu (etapa_kroky), nie
 * manuálne nastavovaný: planovane → vyroba → povrchovaUprava → montaz
 * → dokoncene. Keď etapa nemá žiadne kroky, je to ešte v pláne.
 * Prebiehajúca doprava sa počíta ako fáza, do ktorej smeruje (ďalší
 * nedopravný krok), nie ako vlastná fáza.
 */
export function vypocitajStavEtapy(kroky) {
  if (!kroky || kroky.length === 0) return 'planovane';
  const zoradene = [...kroky].sort((a, b) => a.poradie - b.poradie);
  const nedokonceny = zoradene.find(k => !TERMINALNE_STAVY.includes(k.stav));
  if (!nedokonceny) return 'dokoncene';

  let aktualny = nedokonceny;
  if (kategoriaKroku(aktualny.nazov) === 'doprava') {
    const idx = zoradene.findIndex(k => k.id === aktualny.id);
    aktualny = zoradene.slice(idx + 1).find(k => kategoriaKroku(k.nazov) !== 'doprava') || aktualny;
  }

  const kategoria = kategoriaKroku(aktualny.nazov);
  if (kategoria === 'dodavatel') return 'povrchovaUprava';
  if (kategoria === 'montaz') return 'montaz';
  return 'vyroba';
}

function predchadzajuciNieDoprava(krok, zoradene) {
  const idx = zoradene.findIndex(k => k.id === krok.id);
  for (let i = idx - 1; i >= 0; i--) {
    if (kategoriaKroku(zoradene[i].nazov) !== 'doprava') return zoradene[i];
  }
  return null;
}

function predchadzajucaDoprava(krok, zoradene) {
  const idx = zoradene.findIndex(k => k.id === krok.id);
  const predosly = zoradene[idx - 1];
  return predosly && kategoriaKroku(predosly.nazov) === 'doprava' ? predosly : null;
}

/**
 * Overí, či sa krok smie posunúť na ďalší stav (dalsiKey). Vráti null,
 * ak je to v poriadku, inak text dôvodu, prečo to (zatiaľ) nejde.
 * Brány (VTD, materiál, platne, montážne výkresy, sklad spojováku,
 * dokončenie predchádzajúceho kroku) odrážajú reálny chronologický
 * postup výroby, nie len ľubovoľné preklikávanie.
 */
export function dovodBlokovania(krok, dalsiKey, kroky, etapa, material, platne) {
  const zoradene = [...kroky].sort((a, b) => a.poradie - b.poradie);
  const kategoria = kategoriaKroku(krok.nazov);

  if (kategoria === 'vyroba' && /^v[ýy]roba$/i.test(krok.nazov)) {
    const materialOk = !material.some(m => m.stav !== 'dodany');
    const platneZadaneOk = !platne.some(p => !p.zadane_datum);
    const platnePripraveneOk = !platne.some(p => !p.spravene);
    if (dalsiKey === 'v_procese') {
      if (!etapa?.vtd_schvalena) return 'VTD neschválená';
      if (!materialOk) return 'materiál nie je celý dodaný';
      if (!platneZadaneOk) return 'platne nie sú zadané';
    }
    if (dalsiKey === 'hotovo') {
      if (!etapa?.vtd_schvalena) return 'VTD neschválená';
      if (!materialOk) return 'materiál nie je celý dodaný';
      if (!platnePripraveneOk) return 'platne nie sú všetky pripravené';
    }
  }

  if (kategoria === 'dodavatel' && dalsiKey === 'v_procese') {
    const predosly = predchadzajuciNieDoprava(krok, zoradene);
    if (predosly && predosly.stav !== 'hotovo') return `${predosly.nazov} nie je ukončená`;
  }

  if (kategoria === 'montaz') {
    if (dalsiKey === 'pripravene') {
      if (!etapa?.montazne_vykresy_pripravene) return 'montážne výkresy nepripravené';
      if (!etapa?.spojovaci_sklad) return 'spojovací materiál nie je na sklade';
      const predoslaDoprava = predchadzajucaDoprava(krok, zoradene);
      if (predoslaDoprava && predoslaDoprava.stav === 'nezadane') return 'doprava nie je ani objednaná';
    }
    if (dalsiKey === 'v_procese') {
      const predoslyDodavatel = predchadzajuciNieDoprava(krok, zoradene);
      if (predoslyDodavatel && predoslyDodavatel.stav !== 'pripravene') return `${predoslyDodavatel.nazov} nie je pripravená na odber`;
    }
  }

  return null;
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
  const { data: existujuce } = await supabase.from('etapa_kroky').select('nazov, poradie').eq('etapa_id', etapaId).order('poradie', { ascending: false }).limit(1);
  let dalsiePoradie = existujuce && existujuce.length > 0 ? existujuce[0].poradie + 1 : 0;

  // Pred krokom u dodávateľa (lakovňa/zinkovňa) musí byť vždy doprava —
  // aj prázdna, aby bolo vidno, že sa o nej ešte len treba rozhodnúť.
  const posledny = existujuce?.[0];
  if (kategoriaKroku(krok.nazov) === 'dodavatel' && (!posledny || kategoriaKroku(posledny.nazov) !== 'doprava')) {
    const { error: eDoprava } = await supabase.from('etapa_kroky').insert([{
      etapa_id: etapaId,
      poradie: dalsiePoradie,
      nazov: 'Doprava',
      stav: 'nezadane'
    }]);
    if (eDoprava) throw eDoprava;
    dalsiePoradie += 1;
  }

  const { error } = await supabase.from('etapa_kroky').insert([{
    etapa_id: etapaId,
    poradie: dalsiePoradie,
    nazov: krok.nazov,
    dodavatel_id: krok.dodavatelId || null,
    pocet_ludi: krok.pocetLudi || null,
    planovany_od: krok.planovanyOd || null,
    planovany_do: krok.planovanyDo || null,
    stav: krok.stav || STAVY_PODLA_KATEGORIE[kategoriaKroku(krok.nazov)][0].key,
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
