import { supabase } from '../supabase';
import { vypocitajVyrobnyPlan } from '../planovanie/vyrobnyPlan';

function zostavPayload(etapa) {
  const plan = vypocitajVyrobnyPlan(etapa);

  return {
    nazov: etapa.nazov,
    kontaktna_osoba: etapa.kontaktnaOsoba,
    telefon: etapa.telefon,
    email: etapa.email,
    hmotnost_podla_vykazu: etapa.hmotnostPodlaVykazu || null,
    popis: etapa.popis,
    stav: etapa.stav,

    // Vstupy výrobného plánu
    datum_materialu: etapa.datumMaterialu || null,
    datum_zaciatku: etapa.zelanyStartVyroby || null,
    deadline: etapa.deadline || null,
    clovekohod: etapa.clovekohod ? parseFloat(etapa.clovekohod) : null,
    pocet_ludi: etapa.pocetLudi ? parseInt(etapa.pocetLudi) : null,
    zinkovanie: etapa.zinkovanie,
    zinkovanie_dni: plan.zinkovanieDni,
    farba: etapa.farba,
    farba_dni: plan.farbaDni,
    farba_ton: etapa.farbaTon,
    spojovaci_material: etapa.spojovaciMaterial || null,
    material_na_objednanie: etapa.materialNaObjednanie || null,
    pieskovanie: !!etapa.pieskovanie,
    pieskovanie_dni: plan.pieskovanieDni,
    montaz_dni: plan.montazDni,

    // Vypočítané dátumy (uložené, aby s nimi vedeli pracovať aj Harmonogram/Timeline)
    datum_vyroby_od: plan.startVyroby,
    datum_vyroby_do: plan.koniecVyroby,
    datum_povrchovej_upravy_od: plan.zaciatokPovrchu,
    datum_povrchovej_upravy_do: plan.koniecPovrchu,
    datum_montaze_od: plan.zaciatokMontaze,
    datum_montaze_do: plan.koniecMontaze,
    datum_ukoncenia: plan.koniecMontaze,

    // Štítok (budova / typ práce) a brány pripravenosti
    tag: etapa.tag || null,
    vtd_schvalena: !!etapa.vtd_schvalena,
    vtd_datum: etapa.vtd_datum || null,
    material_vyroby_objednany: !!etapa.material_vyroby_objednany,
    material_vyroby_termin: etapa.material_vyroby_termin || null,
    material_montaze_objednany: !!etapa.material_montaze_objednany,
    material_montaze_termin: etapa.material_montaze_termin || null,
    doprava_zabezpecena: !!etapa.doprava_zabezpecena,
    montaz_pevny_od: etapa.montaz_pevny_od || null,
    montaz_pevny_do: etapa.montaz_pevny_do || null,
  };
}

export async function pridajEtapu(zakazkaId, etapa) {
  try {
    const { error } = await supabase.from('etapy').insert([{
      zakazka_id: zakazkaId,
      ...zostavPayload(etapa)
    }]);
    if (error) throw error;
    return true;
  } catch (error) {
    console.error('❌ API: Chyba pri pridávaní etapy:', error);
    throw error;
  }
}

export async function aktualizujEtapu(etapaId, etapa) {
  try {
    const { error } = await supabase.from('etapy').update(
      zostavPayload(etapa)
    ).eq('id', etapaId);
    if (error) throw error;
    return true;
  } catch (error) {
    console.error('❌ API: Chyba pri aktualizácii etapy:', error);
    throw error;
  }
}
