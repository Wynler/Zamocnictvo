'use client'
import { useState, useEffect } from 'react';
import { ArrowLeft, RefreshCw, Plus, Check, Trash2 } from 'lucide-react';
import { nacitajPrehladVyroby } from '../../lib/api/timeline';
import { nacitajMontaze, pridajMontaz, prepniStavMontaze, vymazMontaz } from '../../lib/api/montaze';
import PrehladKapacity from './PrehladKapacity';

function formatDatum(d) {
  if (!d) return '—';
  return new Date(d).toLocaleDateString('sk-SK');
}

function StavBrany({ etapa }) {
  if (etapa.aktualnyKrok) {
    return (
      <span className="text-xs font-medium bg-blue-900 text-blue-300 px-2 py-0.5 rounded whitespace-nowrap">
        {etapa.aktualnyKrok.nazov}: {etapa.aktualnyKrok.label}
      </span>
    );
  }
  if (etapa.etapa_kroky?.length > 0) {
    return (
      <span className="text-xs font-medium bg-green-900 text-green-300 px-2 py-0.5 rounded whitespace-nowrap">
        Všetky kroky hotové
      </span>
    );
  }
  return null;
}

function SekciaVyroba({ zakazky }) {
  if (zakazky.length === 0) {
    return <p className="text-center text-gray-500 py-8">Žiadne aktívne zákazky.</p>;
  }

  return (
    <div className="space-y-6">
      {zakazky.map(z => {
        if (!z.etapy || z.etapy.length === 0) return null;

        // Zoskup etapy podľa tagu (budova / typ práce)
        const poTagu = {};
        for (const e of z.etapy) {
          const key = e.tag || 'Bez štítku';
          if (!poTagu[key]) poTagu[key] = [];
          poTagu[key].push(e);
        }

        return (
          <div key={z.id} className="bg-gray-800 rounded-lg shadow overflow-hidden">
            <div className="bg-gray-800 text-white px-4 py-2.5">
              <h3 className="font-bold">{z.nazov}</h3>
            </div>
            <div className="divide-y divide-gray-800">
              {Object.entries(poTagu).map(([tag, etapy]) => (
                <div key={tag} className="p-3">
                  <p className="text-xs font-semibold text-gray-500 uppercase mb-2">{tag}</p>
                  <div className="space-y-2">
                    {etapy.map(e => (
                      <div key={e.id} className="flex items-center justify-between gap-3 bg-gray-900 rounded-lg px-3 py-2">
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium text-gray-100 truncate">{e.nazov}</p>
                          <p className="text-xs text-gray-400 mt-0.5">
                            Výroba: {formatDatum(e.datum_vyroby_od)} – {formatDatum(e.datum_vyroby_do)}
                            {e.datum_povrchovej_upravy_od && ` · Povrch do ${formatDatum(e.datum_povrchovej_upravy_do)}`}
                            {' · '}Montáž:{' '}
                            {e.montaz_pevny_od
                              ? `${formatDatum(e.montaz_pevny_od)} – ${formatDatum(e.montaz_pevny_do)} (pevný termín)`
                              : `${formatDatum(e.datum_montaze_od)} – ${formatDatum(e.datum_montaze_do)}`}
                          </p>
                        </div>
                        <StavBrany etapa={e} />
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function SekciaMontaze({ montaze, zakazky, onZmenaStavu, onVymazat, onPridat }) {
  const [novaMontaz, setNovaMontaz] = useState({ nazov: '', zakazkaId: '', tag: '', termin: '', zavisiNaInom: false, zavislostPopis: '' });
  const [ukladam, setUkladam] = useState(false);
  const [rozkliknute, setRozkliknute] = useState({});

  function prepniRozkliknute(id) {
    setRozkliknute(prev => ({ ...prev, [id]: !prev[id] }));
  }

  async function handlePridat() {
    if (!novaMontaz.nazov.trim() || !novaMontaz.zakazkaId) {
      alert('Vyplň názov a zákazku');
      return;
    }
    setUkladam(true);
    try {
      await onPridat(novaMontaz);
      setNovaMontaz({ nazov: '', zakazkaId: '', tag: '', termin: '', zavisiNaInom: false, zavislostPopis: '' });
    } finally {
      setUkladam(false);
    }
  }

  const stavFarba = {
    planovane: 'bg-gray-700 text-gray-300',
    prebieha: 'bg-blue-900 text-blue-300',
    hotovo: 'bg-green-900 text-green-300'
  };

  return (
    <div>
      <div className="bg-gray-800 rounded-lg shadow p-4 mb-4">
        <p className="text-sm font-semibold text-gray-300 mb-2">Nová montáž</p>
        <div className="grid md:grid-cols-6 gap-2">
          <input type="text" placeholder="Názov (napr. Zábradlia pavlač - dlhšia strana)" value={novaMontaz.nazov}
            onChange={e => setNovaMontaz({ ...novaMontaz, nazov: e.target.value })}
            className="md:col-span-2 px-3 py-2 border border-gray-600 rounded-lg text-sm" />
          <select value={novaMontaz.zakazkaId} onChange={e => setNovaMontaz({ ...novaMontaz, zakazkaId: e.target.value })}
            className="px-3 py-2 border border-gray-600 rounded-lg text-sm">
            <option value="">Zákazka...</option>
            {zakazky.map(z => <option key={z.id} value={z.id}>{z.nazov}</option>)}
          </select>
          <input type="text" placeholder="Štítok/budova" value={novaMontaz.tag}
            onChange={e => setNovaMontaz({ ...novaMontaz, tag: e.target.value })}
            className="px-3 py-2 border border-gray-600 rounded-lg text-sm" />
          <input type="date" value={novaMontaz.termin}
            onChange={e => setNovaMontaz({ ...novaMontaz, termin: e.target.value })}
            className="px-3 py-2 border border-gray-600 rounded-lg text-sm" />
          <button onClick={handlePridat} disabled={ukladam}
            className="flex items-center justify-center gap-1 bg-blue-600 text-white px-3 py-2 rounded-lg hover:bg-blue-700 text-sm disabled:opacity-50">
            <Plus size={16} /> Pridať
          </button>
        </div>
        <label className="flex items-center gap-2 text-xs text-gray-400 mt-2">
          <input type="checkbox" checked={novaMontaz.zavisiNaInom}
            onChange={e => setNovaMontaz({ ...novaMontaz, zavisiNaInom: e.target.checked })} />
          Závisí na inom (napr. iná firma)
        </label>
        {novaMontaz.zavisiNaInom && (
          <input type="text" placeholder="Na čom závisí (napr. dlažba - iná firma)"
            value={novaMontaz.zavislostPopis}
            onChange={e => setNovaMontaz({ ...novaMontaz, zavislostPopis: e.target.value })}
            className="mt-1 w-full px-3 py-1.5 border border-gray-600 rounded-lg text-xs" />
        )}
      </div>

      {montaze.length === 0 ? (
        <p className="text-center text-gray-500 py-8">Žiadne montáže zatiaľ naplánované.</p>
      ) : (
        <div className="space-y-2">
          {montaze.map(m => {
            const otvorene = !!rozkliknute[m.id];
            return (
              <div key={m.id} className={`bg-gray-800 rounded-lg shadow-sm border ${m.stav === 'hotovo' ? 'opacity-50' : ''}`}>
                <div className="p-3 flex items-start gap-3 cursor-pointer" onClick={() => prepniRozkliknute(m.id)}>
                  <button onClick={(e) => { e.stopPropagation(); onZmenaStavu(m); }}
                    className={`mt-0.5 flex-shrink-0 w-5 h-5 rounded border flex items-center justify-center ${m.stav === 'hotovo' ? 'bg-green-500 border-green-600 text-white' : 'border-gray-600'}`}>
                    {m.stav === 'hotovo' && <Check size={14} />}
                  </button>
                  <div className="flex-1 min-w-0">
                    <p className={`text-sm font-medium text-gray-100 ${m.stav === 'hotovo' ? 'line-through' : ''}`}>{m.nazov}</p>
                    <div className="flex flex-wrap items-center gap-1.5 mt-1">
                      {m.zakazkaNazov && <span className="text-xs bg-gray-700 text-gray-300 px-2 py-0.5 rounded">{m.zakazkaNazov}</span>}
                      {m.tag && <span className="text-xs bg-gray-700 text-gray-300 px-2 py-0.5 rounded">{m.tag}</span>}
                      <span className={`text-xs px-2 py-0.5 rounded ${stavFarba[m.stav] || stavFarba.planovane}`}>{m.stav}</span>
                      {m.termin && <span className="text-xs text-gray-400">termín: {formatDatum(m.termin)}</span>}
                      {m.zavisi_na_inom && (
                        <span className="text-xs bg-orange-950 text-orange-300 px-2 py-0.5 rounded">
                          čaká na: {m.zavislost_popis || 'niekoho iného'}
                        </span>
                      )}
                      {m.etapyNazvy?.length > 0 && (
                        <span className="text-xs text-gray-500">z: {m.etapyNazvy.join(', ')}</span>
                      )}
                      {m.poznamka && (
                        <span className="text-xs text-blue-400">{otvorene ? '▲ skryť detail' : '▼ detail'}</span>
                      )}
                    </div>
                  </div>
                  <button onClick={(e) => { e.stopPropagation(); onVymazat(m.id); }} className="text-gray-600 hover:text-red-500 flex-shrink-0">
                    <Trash2 size={16} />
                  </button>
                </div>
                {otvorene && m.poznamka && (
                  <div className="px-3 pb-3 -mt-1">
                    <p className="text-xs text-gray-300 bg-gray-900 rounded-lg p-2 whitespace-pre-wrap">{m.poznamka}</p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function Timeline({ onSpat }) {
  const [tab, setTab] = useState('vyroba');
  const [zakazky, setZakazky] = useState([]);
  const [montaze, setMontaze] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { nacitaj(); }, []);

  async function nacitaj() {
    setLoading(true);
    try {
      const [vyroba, m] = await Promise.all([nacitajPrehladVyroby(), nacitajMontaze()]);
      setZakazky(vyroba);
      setMontaze(m);
    } catch (err) {
      alert('Chyba: ' + err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handlePridatMontaz(novaMontaz) {
    try {
      await pridajMontaz(novaMontaz);
      await nacitaj();
    } catch (err) {
      alert('Chyba: ' + err.message);
    }
  }

  async function handleZmenaStavuMontaze(m) {
    try {
      await prepniStavMontaze(m.id, m.stav === 'hotovo' ? 'planovane' : 'hotovo');
      await nacitaj();
    } catch (err) {
      alert('Chyba: ' + err.message);
    }
  }

  async function handleVymazatMontaz(id) {
    if (!confirm('Vymazať montáž?')) return;
    try {
      await vymazMontaz(id);
      await nacitaj();
    } catch (err) {
      alert('Chyba: ' + err.message);
    }
  }

  return (
    <div className="min-h-screen bg-gray-900 p-6">
      <div className="max-w-5xl mx-auto">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-4">
            <button onClick={onSpat} className="flex items-center gap-2 text-blue-400 hover:text-blue-300">
              <ArrowLeft size={20} /> Späť
            </button>
            <h1 className="text-2xl font-bold text-gray-100">Timeline</h1>
          </div>
          <button onClick={nacitaj} className="flex items-center gap-2 px-3 py-2 border border-gray-600 rounded-lg text-gray-300 hover:bg-gray-900 text-sm">
            <RefreshCw size={14} /> Obnoviť
          </button>
        </div>

        <div className="flex gap-2 mb-4">
          {[
            { k: 'vyroba', l: 'Výroba' },
            { k: 'montaze', l: 'Montáže' },
            { k: 'kapacita', l: 'Kapacita (detail)' }
          ].map(({ k, l }) => (
            <button key={k} onClick={() => setTab(k)}
              className={`px-4 py-2 rounded-lg text-sm font-medium ${tab === k ? 'bg-gray-100 text-gray-900' : 'bg-gray-800 border border-gray-600 text-gray-300 hover:bg-gray-700'}`}>
              {l}
            </button>
          ))}
        </div>

        {loading ? (
          <p className="text-center text-gray-500 py-12">Načítavam...</p>
        ) : tab === 'vyroba' ? (
          <SekciaVyroba zakazky={zakazky} />
        ) : tab === 'montaze' ? (
          <SekciaMontaze
            montaze={montaze}
            zakazky={zakazky}
            onPridat={handlePridatMontaz}
            onZmenaStavu={handleZmenaStavuMontaze}
            onVymazat={handleVymazatMontaz}
          />
        ) : (
          <PrehladKapacity />
        )}
      </div>
    </div>
  );
}
