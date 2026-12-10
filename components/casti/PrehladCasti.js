'use client'
import { useState, useEffect } from 'react';
import { nacitajCastiEtapy } from '../../lib/api/casti';

const FAZY = [
  { pole: 'poskladane',       label: 'Poskladané' },
  { pole: 'zvarene',          label: 'Zvarené' },
  { pole: 'povrchova_uprava', label: 'Povrch' },
  { pole: 'vyvezene',         label: 'Vyvezené' },
  { pole: 'namontovane',      label: 'Montáž' },
];

export default function PrehladCasti({ etapa }) {
  const [casti, setCasti] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    nacitaj();
  }, [etapa.id]);

  async function nacitaj() {
    setLoading(true);
    try {
      const data = await nacitajCastiEtapy(etapa.id);
      setCasti(data);
    } finally {
      setLoading(false);
    }
  }

  if (loading) return <p className="text-sm text-gray-500 py-2">Načítavam časti...</p>;
  if (casti.length === 0) return null;

  const dielce = etapa.dielce || [];

  function mnozstvoVCasti(dielecId, cast) {
    const p = cast.dielce?.find(dc => dc.dielec_id === dielecId);
    return p ? p.mnozstvo : null;
  }

  function celkomZaradene(dielecId) {
    return casti.reduce((sum, cast) => {
      const p = cast.dielce?.find(dc => dc.dielec_id === dielecId);
      return sum + (p ? Number(p.mnozstvo) : 0);
    }, 0);
  }

  function stavCasti(cast) {
    const total = cast.dielce.length * FAZY.length;
    if (total === 0) return 0;
    const hotove = cast.dielce.reduce((sum, dc) =>
      sum + FAZY.filter(f => dc[f.pole]).length, 0
    );
    return Math.round((hotove / total) * 100);
  }

  return (
    <div className="mb-6 bg-gray-900 rounded-lg p-4">
      <h3 className="text-sm font-medium text-gray-300 mb-3">
        Prehľad rozdelenia ({casti.length} {casti.length === 1 ? 'časť' : 'časti'})
      </h3>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-700">
              <th className="text-left py-2 px-2 text-gray-400 font-medium text-xs">Č. dielca</th>
              <th className="text-left py-2 px-2 text-gray-400 font-medium text-xs">Názov</th>
              <th className="text-right py-2 px-2 text-gray-400 font-medium text-xs bg-gray-700 rounded">Celkom</th>
              {casti.map(cast => (
                <th key={cast.id} className="text-right py-2 px-2 text-xs whitespace-nowrap">
                  <span className="text-purple-400 font-medium">{cast.nazov}</span>
                  <div className="flex items-center justify-end gap-1 mt-0.5">
                    <div className="w-12 h-1 bg-gray-700 rounded-full overflow-hidden">
                      <div className="h-full bg-green-500 rounded-full" style={{ width: `${stavCasti(cast)}%` }} />
                    </div>
                    <span className="text-gray-500 text-xs">{stavCasti(cast)}%</span>
                  </div>
                </th>
              ))}
              <th className="text-right py-2 px-2 text-orange-400 font-medium text-xs">Nezaradené</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-800">
            {dielce.map(d => {
              const zaradene = celkomZaradene(d.id);
              const nezaradene = Number(d.mnozstvo) - zaradene;

              return (
                <tr key={d.id} className="hover:bg-gray-800">
                  <td className="py-2 px-2 font-mono text-xs text-gray-500">{d.cislo_dielca || '—'}</td>
                  <td className="py-2 px-2 text-gray-200 text-xs">{d.nazov || '—'}</td>
                  <td className="py-2 px-2 text-right font-medium text-gray-300 bg-gray-700 text-xs">{d.mnozstvo}</td>
                  {casti.map(cast => {
                    const hodnota = mnozstvoVCasti(d.id, cast);
                    const dc = cast.dielce?.find(dc => dc.dielec_id === d.id);
                    const vsetkyHotove = dc && FAZY.every(f => dc[f.pole]);
                    return (
                      <td key={cast.id} className="py-2 px-2 text-right text-xs">
                        {hodnota !== null ? (
                          <span className={`font-medium ${vsetkyHotove ? 'text-green-400' : 'text-purple-300'}`}>
                            {hodnota} {vsetkyHotove ? '✓' : ''}
                          </span>
                        ) : (
                          <span className="text-gray-700">—</span>
                        )}
                      </td>
                    );
                  })}
                  <td className="py-2 px-2 text-right text-xs">
                    {nezaradene > 0 ? (
                      <span className="font-medium text-orange-400">{nezaradene}</span>
                    ) : (
                      <span className="text-green-400">✓</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
          <tfoot>
            <tr className="border-t-2 border-gray-700">
              <td colSpan={2} className="py-2 px-2 text-xs font-medium text-gray-500">Spolu</td>
              <td className="py-2 px-2 text-right font-bold text-gray-300 text-xs bg-gray-700">
                {dielce.reduce((s, d) => s + Number(d.mnozstvo), 0)}
              </td>
              {casti.map(cast => (
                <td key={cast.id} className="py-2 px-2 text-right font-bold text-purple-300 text-xs">
                  {cast.dielce?.reduce((s, dc) => s + Number(dc.mnozstvo), 0) || 0}
                </td>
              ))}
              <td className="py-2 px-2 text-right font-bold text-orange-400 text-xs">
                {dielce.reduce((s, d) => s + Math.max(0, Number(d.mnozstvo) - celkomZaradene(d.id)), 0)}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}
