import { supabase } from '../supabase';

export async function nacitajPolozkyEtapy(etapaId) {
  const { data, error } = await supabase
    .from('spojovaci_polozky')
    .select('*')
    .eq('etapa_id', etapaId)
    .order('created_at', { ascending: true });
  if (error) throw error;
  return data || [];
}

export async function pridajPolozku(etapaId, p) {
  const { error } = await supabase.from('spojovaci_polozky').insert([{
    etapa_id: etapaId,
    typ: p.typ || 'standard',
    din: p.din || null,
    popis: p.popis || null,
    pevnost: p.pevnost || null,
    povrchova_uprava: p.povrchovaUprava || null,
    priemer: p.priemer || null,
    dlzka_mm: p.dlzkaMm || null,
    chemia: p.chemia || null,
    pocet_ks: p.pocetKs || 0,
    poznamka: p.poznamka || null
  }]);
  if (error) throw error;
  return true;
}

export async function vymazPolozku(id) {
  const { error } = await supabase.from('spojovaci_polozky').delete().eq('id', id);
  if (error) throw error;
  return true;
}

export function vytvorTextZoznamu(polozky, navysenie = 0) {
  const faktor = 1 + (parseFloat(navysenie) || 0) / 100;
  return polozky
    .filter(p => p.typ === 'standard')
    .map(p => {
      const ks = Math.ceil((parseFloat(p.pocet_ks) || 0) * faktor);
      const cast = [p.din ? `DIN ${p.din}` : null, p.popis, p.pevnost, p.povrchova_uprava, p.priemer]
        .filter(Boolean)
        .join(' ');
      return `${cast} - ${ks}ks`;
    })
    .join('\n');
}

export function vypocitajChemickeKotvy(polozky) {
  const kotvy = polozky.filter(p => p.typ === 'chemicka_kotva');
  const skupiny = {};
  for (const k of kotvy) {
    const key = `${k.priemer}__${k.dlzka_mm}`;
    if (!skupiny[key]) {
      skupiny[key] = {
        priemer: k.priemer,
        dlzkaMm: k.dlzka_mm,
        pocetKotiev: 0,
        chemie: new Set()
      };
    }
    skupiny[key].pocetKotiev += parseFloat(k.pocet_ks) || 0;
    if (k.chemia) skupiny[key].chemie.add(k.chemia);
  }
  return Object.values(skupiny).map(s => {
    const ksNaTyc = Math.floor(1000 / s.dlzkaMm) || 1;
    const pocetTyci = Math.ceil(s.pocetKotiev / ksNaTyc);
    return { ...s, ksNaTyc, pocetTyci, chemie: Array.from(s.chemie) };
  });
}
