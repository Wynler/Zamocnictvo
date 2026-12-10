'use client'
import { useState, useEffect, useMemo } from 'react';
import { ArrowLeft, RefreshCw, Check } from 'lucide-react';
import { nacitajVsetkyPlatne, prepniSpravene } from '../../lib/api/platne';
import { nacitajNajnovsieStavy } from '../../lib/api/skladPlechu';

const HUSTOTA_OCELE = 7850; // kg/m3
const STANDARD_TABULA_M2 = 1.5 * 3.0; // 1500x3000mm

function hmotnostTabule(hrubkaMm) {
  return STANDARD_TABULA_M2 * (hrubkaMm / 1000) * HUSTOTA_OCELE;
}

function formatDatum(d) {
  if (!d) return '—';
  return new Date(d).toLocaleDateString('sk-SK');
}

export default function PlatneObjednavky({ onSpat }) {
  const [platne, setPlatne] = useState([]);
  const [stavySkladu, setStavySkladu] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('vsetky'); // 'otvorene' | 'vsetky'

  useEffect(() => { nacitaj(); }, []);

  async function nacitaj() {
    setLoading(true);
    try {
      const [p, s] = await Promise.all([nacitajVsetkyPlatne(), nacitajNajnovsieStavy()]);
      setPlatne(p);
      setStavySkladu(s);
    } catch (err) {
      alert('Chyba: ' + err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handlePrepnut(p) {
    try {
      await prepniSpravene(p.id, !p.spravene);
      await nacitaj();
    } catch (err) {
      alert('Chyba: ' + err.message);
    }
  }

  const zobrazene = filter === 'otvorene' ? platne.filter(p => !p.spravene) : platne;

  // Predikcia podľa hrúbky: čo ešte treba vyrezať vs. odhadovaný stav skladu
  // (posledný nahlásený stav mínus to, čo sa odvtedy reálne vyrezalo)
  const predikcia = useMemo(() => {
    const potrebne = {};
    for (const p of platne) {
      if (!p.hrubka) continue;
      const key = p.hrubka;
      if (!potrebne[key]) potrebne[key] = { pocetPoloziek: 0, hmotnost: 0 };
      if (!p.spravene) {
        potrebne[key].pocetPoloziek += 1;
        potrebne[key].hmotnost += parseFloat(p.hmotnost) || 0;
      }
    }

    const vsetkyHrubky = new Set([...Object.keys(potrebne), ...stavySkladu.map(s => String(s.hrubka))]);

    return Array.from(vsetkyHrubky).map(hrubkaKey => {
      const hrubka = parseFloat(hrubkaKey);
      const potreba = potrebne[hrubkaKey] || { pocetPoloziek: 0, hmotnost: 0 };
      const stav = stavySkladu.find(s => String(s.hrubka) === hrubkaKey);
      const hmotnostTab = hmotnostTabule(hrubka);

      let odhadovanyStavKs = null;
      if (stav) {
        const spotrebovaneKg = platne
          .filter(p => String(p.hrubka) === hrubkaKey && p.spravene && p.spravene_datum && p.spravene_datum > stav.datum)
          .reduce((s, p) => s + (parseFloat(p.hmotnost) || 0), 0);
        odhadovanyStavKs = stav.pocet_ks - (spotrebovaneKg / hmotnostTab);
      }

      const potrebneKs = potreba.hmotnost / hmotnostTab;
      const rozdielKs = odhadovanyStavKs !== null ? odhadovanyStavKs - potrebneKs : null;

      return {
        hrubka,
        pocetPoloziek: potreba.pocetPoloziek,
        hmotnost: potreba.hmotnost,
        potrebneKs,
        stavDatum: stav?.datum || null,
        odhadovanyStavKs,
        rozdielKs
      };
    }).sort((a, b) => b.hrubka - a.hrubka);
  }, [platne, stavySkladu]);

  const zoskupene = useMemo(() => {
    const mapa = {};
    for (const p of zobrazene) {
      const zKey = p.zakazkaNazov || 'Bez zákazky';
      const eKey = p.etapaNazov || 'Bez etapy';
      if (!mapa[zKey]) mapa[zKey] = {};
      if (!mapa[zKey][eKey]) mapa[zKey][eKey] = { tag: p.etapaTag, polozky: [] };
      mapa[zKey][eKey].polozky.push(p);
    }
    return mapa;
  }, [zobrazene]);

  return (
    <div className="min-h-screen bg-gray-900 p-6">
      <div className="max-w-5xl mx-auto">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-4">
            <button onClick={onSpat} className="flex items-center gap-2 text-blue-400 hover:text-blue-300">
              <ArrowLeft size={20} /> Späť
            </button>
            <h1 className="text-2xl font-bold text-gray-100">Platne</h1>
          </div>
          <button onClick={nacitaj} className="flex items-center gap-2 px-3 py-2 border border-gray-600 rounded-lg text-gray-300 hover:bg-gray-900 text-sm">
            <RefreshCw size={14} /> Obnoviť
          </button>
        </div>

        {loading ? (
          <p className="text-center text-gray-500 py-12">Načítavam...</p>
        ) : (
          <>
            {predikcia.length > 0 && (
              <div className="bg-gray-800 rounded-lg shadow p-4 mb-6">
                <p className="text-sm font-semibold text-gray-300 mb-1">Predikcia podľa hrúbky</p>
                <p className="text-xs text-gray-500 mb-3">
                  Tabuľa = 1500×3000mm, oceľ 7850 kg/m³ (orientačný prepočet). Odhad = posledný nahlásený stav mínus to, čo sa odvtedy reálne vyrezalo.
                </p>
                <div className="space-y-2">
                  {predikcia.map(p => (
                    <div key={p.hrubka} className="flex flex-wrap items-center gap-2 border-b border-gray-800 pb-2 last:border-0">
                      <span className="text-sm font-semibold text-gray-200 w-16">{p.hrubka}mm</span>
                      <span className="text-xs bg-orange-950 text-orange-300 px-2 py-1 rounded">
                        Treba vyrezať: {p.pocetPoloziek}x, {Math.round(p.hmotnost * 100) / 100}kg (~{Math.round(p.potrebneKs * 10) / 10} tabule)
                      </span>
                      {p.odhadovanyStavKs !== null ? (
                        <>
                          <span className="text-xs bg-gray-700 text-gray-300 px-2 py-1 rounded">
                            Odhad skladom: ~{Math.round(p.odhadovanyStavKs * 10) / 10} tabule (podľa stavu z {formatDatum(p.stavDatum)})
                          </span>
                          <span className={`text-xs font-medium px-2 py-1 rounded ${p.rozdielKs >= 0 ? 'bg-green-950 text-green-300' : 'bg-red-900 text-red-300'}`}>
                            {p.rozdielKs >= 0
                              ? `Dostatok (rezerva ~${Math.round(p.rozdielKs * 10) / 10} tabule)`
                              : `Chýba ~${Math.round(Math.abs(p.rozdielKs) * 10) / 10} tabule`}
                          </span>
                        </>
                      ) : (
                        <span className="text-xs bg-yellow-950 text-yellow-300 px-2 py-1 rounded">Žiadny nahlásený stav skladu</span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex items-center gap-2 mb-4 flex-wrap">
              <button onClick={() => setFilter('vsetky')}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium ${filter === 'vsetky' ? 'bg-gray-100 text-gray-900' : 'bg-gray-800 border border-gray-600 text-gray-300'}`}>
                Všetko
              </button>
              <button onClick={() => setFilter('otvorene')}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium ${filter === 'otvorene' ? 'bg-gray-100 text-gray-900' : 'bg-gray-800 border border-gray-600 text-gray-300'}`}>
                Len otvorené
              </button>
              <span className="text-xs text-gray-400 ml-2">
                <span className="text-green-400 font-medium">✓ {platne.filter(p => p.spravene).length} spravené</span>
                {' · '}
                <span className="text-orange-400 font-medium">{platne.filter(p => !p.spravene).length} čaká</span>
              </span>
            </div>

            {Object.keys(zoskupene).length === 0 ? (
              <p className="text-center text-gray-500 py-12">Žiadne položky.</p>
            ) : (
              <div className="space-y-4">
                {Object.entries(zoskupene).map(([zakazka, etapy]) => (
                  <div key={zakazka} className="bg-gray-800 rounded-lg shadow overflow-hidden">
                    <div className="bg-gray-800 text-white px-4 py-2.5">
                      <h3 className="font-bold">{zakazka}</h3>
                    </div>
                    <div className="divide-y divide-gray-800">
                      {Object.entries(etapy).map(([etapa, { tag, polozky }]) => (
                        <div key={etapa} className="p-3">
                          <p className="text-xs font-semibold text-gray-500 uppercase mb-2">
                            {etapa} {tag && <span className="ml-1 normal-case bg-gray-700 text-gray-300 px-1.5 py-0.5 rounded">{tag}</span>}
                          </p>
                          <div className="overflow-x-auto">
                            <table className="w-full text-sm">
                              <thead>
                                <tr className="text-left text-xs text-gray-400 uppercase">
                                  <th className="px-2 py-1"></th>
                                  <th className="px-2 py-1">Popis</th>
                                  <th className="px-2 py-1">Hrúbka</th>
                                  <th className="px-2 py-1">Ks</th>
                                  <th className="px-2 py-1">Hmotnosť kg</th>
                                  <th className="px-2 py-1">Zadané</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-gray-800">
                                {polozky.map(p => (
                                  <tr key={p.id} className={p.spravene ? 'opacity-50' : ''}>
                                    <td className="px-2 py-1.5">
                                      <button onClick={() => handlePrepnut(p)}
                                        className={`w-5 h-5 rounded border flex items-center justify-center ${p.spravene ? 'bg-green-500 border-green-600 text-white' : 'border-gray-600'}`}>
                                        {p.spravene && <Check size={12} />}
                                      </button>
                                    </td>
                                    <td className={`px-2 py-1.5 font-medium text-gray-100 ${p.spravene ? 'line-through' : ''}`}>{p.popis}</td>
                                    <td className="px-2 py-1.5 text-gray-300">{p.hrubka || '-'}</td>
                                    <td className="px-2 py-1.5 text-gray-300">{p.pocet_ks || '-'}</td>
                                    <td className="px-2 py-1.5 text-gray-300">{p.hmotnost || '-'}</td>
                                    <td className="px-2 py-1.5 text-gray-400">{formatDatum(p.zadane_datum)}</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
