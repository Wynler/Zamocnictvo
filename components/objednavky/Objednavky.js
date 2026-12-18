'use client'
import { useState, useEffect, useMemo } from 'react';
import { ArrowLeft, RefreshCw } from 'lucide-react';
import { nacitajVsetkyObjednavky, nastavStavObjednavky, STAVY_OBJEDNAVKY, STAV_INFO } from '../../lib/api/objednavky';

function formatDatum(d) {
  if (!d) return '—';
  return new Date(d).toLocaleDateString('sk-SK');
}

export default function Objednavky({ onSpat }) {
  const [objednavky, setObjednavky] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterStav, setFilterStav] = useState('otvorene');

  useEffect(() => { nacitaj(); }, []);

  async function nacitaj() {
    setLoading(true);
    try {
      setObjednavky(await nacitajVsetkyObjednavky());
    } catch (err) {
      alert('Chyba: ' + err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleZmenaStavu(o) {
    const dalsi = STAVY_OBJEDNAVKY[(STAVY_OBJEDNAVKY.indexOf(o.stav) + 1) % STAVY_OBJEDNAVKY.length];
    try {
      await nastavStavObjednavky(o.id, dalsi);
      await nacitaj();
    } catch (err) {
      alert('Chyba: ' + err.message);
    }
  }

  const zobrazene = filterStav === 'otvorene' ? objednavky.filter(o => o.stav !== 'dodane') : objednavky;

  const zoskupene = useMemo(() => {
    const mapa = {};
    for (const o of zobrazene) {
      const zKey = o.zakazkaNazov || 'Bez zákazky';
      const eKey = o.etapaNazov || 'Bez projektu';
      if (!mapa[zKey]) mapa[zKey] = {};
      if (!mapa[zKey][eKey]) mapa[zKey][eKey] = { tag: o.etapaTag, polozky: [] };
      mapa[zKey][eKey].polozky.push(o);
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
            <h1 className="text-2xl font-bold text-gray-100">Objednávky (sklo, HPL, farba, spotrebný...)</h1>
          </div>
          <button onClick={nacitaj} className="flex items-center gap-2 px-3 py-2 border border-gray-600 rounded-lg text-gray-300 hover:bg-gray-900 text-sm">
            <RefreshCw size={14} /> Obnoviť
          </button>
        </div>

        {loading ? (
          <p className="text-center text-gray-500 py-12">Načítavam...</p>
        ) : (
          <>
            <div className="flex gap-2 mb-4">
              <button onClick={() => setFilterStav('otvorene')}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium ${filterStav === 'otvorene' ? 'bg-gray-100 text-gray-900' : 'bg-gray-800 border border-gray-600 text-gray-300'}`}>
                Len otvorené
              </button>
              <button onClick={() => setFilterStav('vsetky')}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium ${filterStav === 'vsetky' ? 'bg-gray-100 text-gray-900' : 'bg-gray-800 border border-gray-600 text-gray-300'}`}>
                Všetko (vrát. dodaných)
              </button>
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
                          <div className="space-y-2">
                            {polozky.map(o => (
                              <div key={o.id} className="flex flex-wrap items-center gap-3 bg-gray-900 rounded-lg p-2.5">
                                <span className="font-medium text-gray-100 text-sm">{o.popis}</span>
                                <button onClick={() => handleZmenaStavu(o)}
                                  className={`text-xs font-medium px-2 py-0.5 rounded ${STAV_INFO[o.stav].farba}`}>
                                  {STAV_INFO[o.stav].label}
                                </button>
                                {o.dodavatelNazov && <span className="text-xs text-gray-400">Dodávateľ: {o.dodavatelNazov}</span>}
                                {o.termin_dodania && <span className="text-xs text-gray-400">Termín: {formatDatum(o.termin_dodania)}</span>}
                              </div>
                            ))}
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
