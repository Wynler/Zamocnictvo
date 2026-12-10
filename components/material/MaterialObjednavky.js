'use client'
import { useState, useEffect, useMemo } from 'react';
import { ArrowLeft, RefreshCw, Copy } from 'lucide-react';
import { nacitajVsetokMaterial, vytvorTextDopytu } from '../../lib/api/materialObjednavky';

const STAVY = {
  chyba: { label: 'Chýba', farba: 'bg-red-900 text-red-300' },
  dopyt: { label: 'Dopyt', farba: 'bg-yellow-900 text-yellow-300' },
  objednany: { label: 'Objednaný', farba: 'bg-blue-900 text-blue-300' },
  dodany: { label: 'Dodaný', farba: 'bg-green-900 text-green-300' }
};

function formatDatum(d) {
  if (!d) return '—';
  return new Date(d).toLocaleDateString('sk-SK');
}

export default function MaterialObjednavky({ onSpat }) {
  const [material, setMaterial] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterStav, setFilterStav] = useState('otvorene'); // 'otvorene' | 'vsetky'

  useEffect(() => { nacitaj(); }, []);

  async function nacitaj() {
    setLoading(true);
    try {
      setMaterial(await nacitajVsetokMaterial());
    } catch (err) {
      alert('Chyba: ' + err.message);
    } finally {
      setLoading(false);
    }
  }

  const zobrazene = filterStav === 'otvorene' ? material.filter(m => m.stav !== 'dodany') : material;

  async function handleKopirovatDopyt() {
    const otvorene = material.filter(m => m.stav !== 'dodany');
    if (otvorene.length === 0) { alert('Žiadne otvorené položky na dopyt.'); return; }
    try {
      await navigator.clipboard.writeText(vytvorTextDopytu(otvorene));
      alert('Skopírované do schránky.');
    } catch (err) {
      alert('Chyba pri kopírovaní: ' + err.message);
    }
  }

  // Súhrn podľa profilu (len otvorené, nedodané položky — to je to, čo treba dopytovať/objednať)
  const sucetPodlaProfilu = useMemo(() => {
    const mapa = {};
    for (const m of material) {
      if (m.stav === 'dodany') continue;
      const key = m.profil;
      if (!mapa[key]) mapa[key] = { profil: key, pocetPoziadaviek: 0, hmotnost: 0 };
      mapa[key].pocetPoziadaviek += 1;
      mapa[key].hmotnost += parseFloat(m.hmotnost) || 0;
    }
    return Object.values(mapa).sort((a, b) => b.hmotnost - a.hmotnost);
  }, [material]);

  // Zoskupenie podľa zákazky -> etapy
  const zoskupene = useMemo(() => {
    const mapa = {};
    for (const m of zobrazene) {
      const zKey = m.zakazkaNazov || 'Bez zákazky';
      const eKey = m.etapaNazov || 'Bez etapy';
      if (!mapa[zKey]) mapa[zKey] = {};
      if (!mapa[zKey][eKey]) mapa[zKey][eKey] = { tag: m.etapaTag, polozky: [] };
      mapa[zKey][eKey].polozky.push(m);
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
            <h1 className="text-2xl font-bold text-gray-100">Materiál (profily/plechy)</h1>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={handleKopirovatDopyt} className="flex items-center gap-2 px-3 py-2 border border-gray-600 rounded-lg text-gray-300 hover:bg-gray-900 text-sm">
              <Copy size={14} /> Kopírovať dopyt (otvorené)
            </button>
            <button onClick={nacitaj} className="flex items-center gap-2 px-3 py-2 border border-gray-600 rounded-lg text-gray-300 hover:bg-gray-900 text-sm">
              <RefreshCw size={14} /> Obnoviť
            </button>
          </div>
        </div>

        {loading ? (
          <p className="text-center text-gray-500 py-12">Načítavam...</p>
        ) : (
          <>
            {/* SÚHRN PODĽA PROFILU — na spoločný dopyt */}
            {sucetPodlaProfilu.length > 0 && (
              <div className="bg-gray-800 rounded-lg shadow p-4 mb-6">
                <p className="text-sm font-semibold text-gray-300 mb-3">Súhrn podľa profilu (nedodané — na spoločný dopyt)</p>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-left text-xs text-gray-400 uppercase">
                        <th className="px-2 py-1.5">Profil</th>
                        <th className="px-2 py-1.5">Počet požiadaviek</th>
                        <th className="px-2 py-1.5">Hmotnosť spolu kg</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-800">
                      {sucetPodlaProfilu.map(p => (
                        <tr key={p.profil}>
                          <td className="px-2 py-2 font-medium text-gray-100">{p.profil}</td>
                          <td className="px-2 py-2 text-gray-300">{p.pocetPoziadaviek}</td>
                          <td className="px-2 py-2 text-gray-300">{Math.round(p.hmotnost * 100) / 100}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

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
                          <div className="overflow-x-auto">
                            <table className="w-full text-sm">
                              <thead>
                                <tr className="text-left text-xs text-gray-400 uppercase">
                                  <th className="px-2 py-1">Profil</th>
                                  <th className="px-2 py-1">Akosť</th>
                                  <th className="px-2 py-1">Množstvo</th>
                                  <th className="px-2 py-1">Hmotnosť kg</th>
                                  <th className="px-2 py-1">Dodávateľ</th>
                                  <th className="px-2 py-1">Termín dodania</th>
                                  <th className="px-2 py-1">Stav</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-gray-800">
                                {polozky.map(m => (
                                  <tr key={m.id}>
                                    <td className="px-2 py-1.5 font-medium text-gray-100">{m.profil}</td>
                                    <td className="px-2 py-1.5 text-gray-300">{m.akost || '-'}</td>
                                    <td className="px-2 py-1.5 text-gray-300">{m.mnozstvo || '-'}</td>
                                    <td className="px-2 py-1.5 text-gray-300">{m.hmotnost || '-'}</td>
                                    <td className="px-2 py-1.5 text-gray-300">{m.dodavatelNazov || '-'}</td>
                                    <td className="px-2 py-1.5 text-gray-300">{formatDatum(m.termin_dodania)}</td>
                                    <td className="px-2 py-1.5">
                                      <span className={`text-xs font-medium px-2 py-0.5 rounded ${STAVY[m.stav]?.farba || ''}`}>
                                        {STAVY[m.stav]?.label || m.stav}
                                      </span>
                                    </td>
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
