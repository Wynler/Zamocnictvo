'use client'
import { useState, useEffect } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { nacitajNaklady, nastavStavNakladu, STAVY_NAKLADU, STAV_NAKLADU_INFO } from '../../lib/api/naklady';

function formatDatum(d) {
  if (!d) return '—';
  return new Date(d).toLocaleDateString('sk-SK');
}

export default function NakladyEtapy({ etapaId }) {
  const [naklady, setNaklady] = useState([]);
  const [loading, setLoading] = useState(true);
  const [rozbalene, setRozbalene] = useState(false);

  useEffect(() => { nacitaj(); }, [etapaId]);

  async function nacitaj() {
    setLoading(true);
    try {
      setNaklady(await nacitajNaklady(etapaId));
    } catch (err) {
      alert('Chyba: ' + err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleZmenaStavu(n) {
    const dalsi = STAVY_NAKLADU[(STAVY_NAKLADU.indexOf(n.stav) + 1) % STAVY_NAKLADU.length];
    try {
      await nastavStavNakladu(n.id, dalsi);
      await nacitaj();
    } catch (err) {
      alert('Chyba: ' + err.message);
    }
  }

  if (loading || naklady.length === 0) return null;

  const pocty = naklady.reduce((acc, n) => { acc[n.stav] = (acc[n.stav] || 0) + 1; return acc; }, {});

  return (
    <div className="mt-4 pt-4 border-t">
      <button onClick={() => setRozbalene(v => !v)} className="flex items-center gap-2 mb-2 text-left">
        {rozbalene ? <ChevronDown size={16} className="text-gray-400" /> : <ChevronRight size={16} className="text-gray-400" />}
        <h3 className="text-sm font-semibold text-gray-400 uppercase">Náklady</h3>
        <div className="flex flex-wrap gap-1.5 ml-2">
          {STAVY_NAKLADU.filter(s => pocty[s]).map(s => (
            <span key={s} className={`text-xs px-1.5 py-0.5 rounded ${STAV_NAKLADU_INFO[s].farba}`}>
              {STAV_NAKLADU_INFO[s].label}: {pocty[s]}
            </span>
          ))}
        </div>
      </button>

      {rozbalene && (
        <div className="space-y-3">
          {naklady.map(n => (
            <div key={n.id} className="bg-gray-900 rounded-lg p-3">
              <div className="flex flex-wrap items-center gap-3 mb-2">
                <span className="font-medium text-gray-100">{n.odkial} → {n.kam}</span>
                <button onClick={() => handleZmenaStavu(n)}
                  className={`text-xs font-medium px-2 py-0.5 rounded ${STAV_NAKLADU_INFO[n.stav].farba}`}>
                  {STAV_NAKLADU_INFO[n.stav].label}
                </button>
                {n.dodavatelNazov && <span className="text-xs text-gray-400">Dopravca: {n.dodavatelNazov}</span>}
                {n.datum_planovany && <span className="text-xs text-gray-400">Plán: {formatDatum(n.datum_planovany)}</span>}
                {n.datum_realny && <span className="text-xs text-gray-400">Realita: {formatDatum(n.datum_realny)}</span>}
              </div>
              {n.poznamka && <p className="text-xs text-gray-500 mb-2">{n.poznamka}</p>}
              <div className="space-y-1">
                {n.polozky.map(p => (
                  <div key={p.id} className="flex items-center gap-2 text-xs text-gray-300">
                    <span className="font-mono text-gray-500">{p.cisloDielca || '—'}</span>
                    <span>{p.nazovDielca || '—'}</span>
                    <span className="ml-auto text-gray-400">
                      plán: <span className="text-gray-200">{p.mnozstvo_planovane}</span>
                      {p.mnozstvo_realne !== null && (
                        <> · realita: <span className={p.mnozstvo_realne < p.mnozstvo_planovane ? 'text-orange-400' : 'text-green-400'}>{p.mnozstvo_realne}</span></>
                      )}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
