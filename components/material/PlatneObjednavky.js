'use client'
import { useState, useEffect, useMemo } from 'react';
import { ArrowLeft, RefreshCw, Check } from 'lucide-react';
import { nacitajVsetkyPlatne, prepniSpravene } from '../../lib/api/platne';

function formatDatum(d) {
  if (!d) return '—';
  return new Date(d).toLocaleDateString('sk-SK');
}

export default function PlatneObjednavky({ onSpat }) {
  const [platne, setPlatne] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('otvorene'); // 'otvorene' | 'vsetky'

  useEffect(() => { nacitaj(); }, []);

  async function nacitaj() {
    setLoading(true);
    try {
      setPlatne(await nacitajVsetkyPlatne());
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

  // Základná predikcia — súčet kg podľa hrúbky, čo ešte čaká na rez
  const predikcia = useMemo(() => {
    const mapa = {};
    for (const p of platne) {
      if (p.spravene) continue;
      const key = p.hrubka || 'neznáma';
      if (!mapa[key]) mapa[key] = { hrubka: key, pocetPoloziek: 0, hmotnost: 0 };
      mapa[key].pocetPoloziek += 1;
      mapa[key].hmotnost += parseFloat(p.hmotnost) || 0;
    }
    return Object.values(mapa).sort((a, b) => (parseFloat(b.hrubka) || 0) - (parseFloat(a.hrubka) || 0));
  }, [platne]);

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
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-5xl mx-auto">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-4">
            <button onClick={onSpat} className="flex items-center gap-2 text-blue-600 hover:text-blue-700">
              <ArrowLeft size={20} /> Späť
            </button>
            <h1 className="text-2xl font-bold text-gray-800">Platne</h1>
          </div>
          <button onClick={nacitaj} className="flex items-center gap-2 px-3 py-2 border border-gray-300 rounded-lg text-gray-600 hover:bg-gray-50 text-sm">
            <RefreshCw size={14} /> Obnoviť
          </button>
        </div>

        {loading ? (
          <p className="text-center text-gray-400 py-12">Načítavam...</p>
        ) : (
          <>
            {predikcia.length > 0 && (
              <div className="bg-white rounded-lg shadow p-4 mb-6">
                <p className="text-sm font-semibold text-gray-600 mb-3">Predikcia — čo ešte čaká na rez (podľa hrúbky)</p>
                <div className="flex flex-wrap gap-2">
                  {predikcia.map(p => (
                    <span key={p.hrubka} className="text-xs font-medium bg-orange-50 text-orange-700 px-3 py-1.5 rounded">
                      {p.hrubka}mm: {p.pocetPoloziek}x, {Math.round(p.hmotnost * 100) / 100}kg
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="flex gap-2 mb-4">
              <button onClick={() => setFilter('otvorene')}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium ${filter === 'otvorene' ? 'bg-gray-800 text-white' : 'bg-white border border-gray-300 text-gray-600'}`}>
                Len otvorené
              </button>
              <button onClick={() => setFilter('vsetky')}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium ${filter === 'vsetky' ? 'bg-gray-800 text-white' : 'bg-white border border-gray-300 text-gray-600'}`}>
                Všetko (vrát. hotových)
              </button>
            </div>

            {Object.keys(zoskupene).length === 0 ? (
              <p className="text-center text-gray-400 py-12">Žiadne položky.</p>
            ) : (
              <div className="space-y-4">
                {Object.entries(zoskupene).map(([zakazka, etapy]) => (
                  <div key={zakazka} className="bg-white rounded-lg shadow overflow-hidden">
                    <div className="bg-gray-800 text-white px-4 py-2.5">
                      <h3 className="font-bold">{zakazka}</h3>
                    </div>
                    <div className="divide-y divide-gray-100">
                      {Object.entries(etapy).map(([etapa, { tag, polozky }]) => (
                        <div key={etapa} className="p-3">
                          <p className="text-xs font-semibold text-gray-400 uppercase mb-2">
                            {etapa} {tag && <span className="ml-1 normal-case bg-gray-100 text-gray-600 px-1.5 py-0.5 rounded">{tag}</span>}
                          </p>
                          <div className="overflow-x-auto">
                            <table className="w-full text-sm">
                              <thead>
                                <tr className="text-left text-xs text-gray-500 uppercase">
                                  <th className="px-2 py-1"></th>
                                  <th className="px-2 py-1">Popis</th>
                                  <th className="px-2 py-1">Hrúbka</th>
                                  <th className="px-2 py-1">Ks</th>
                                  <th className="px-2 py-1">Hmotnosť kg</th>
                                  <th className="px-2 py-1">Zadané</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-gray-50">
                                {polozky.map(p => (
                                  <tr key={p.id} className={p.spravene ? 'opacity-50' : ''}>
                                    <td className="px-2 py-1.5">
                                      <button onClick={() => handlePrepnut(p)}
                                        className={`w-5 h-5 rounded border flex items-center justify-center ${p.spravene ? 'bg-green-500 border-green-500 text-white' : 'border-gray-300'}`}>
                                        {p.spravene && <Check size={12} />}
                                      </button>
                                    </td>
                                    <td className={`px-2 py-1.5 font-medium text-gray-800 ${p.spravene ? 'line-through' : ''}`}>{p.popis}</td>
                                    <td className="px-2 py-1.5 text-gray-600">{p.hrubka || '-'}</td>
                                    <td className="px-2 py-1.5 text-gray-600">{p.pocet_ks || '-'}</td>
                                    <td className="px-2 py-1.5 text-gray-600">{p.hmotnost || '-'}</td>
                                    <td className="px-2 py-1.5 text-gray-500">{formatDatum(p.zadane_datum)}</td>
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
