'use client'
import { useState, useEffect } from 'react';
import { Check, ChevronDown, ChevronRight } from 'lucide-react';
import { nacitajPlatneEtapy, prepniSpravene } from '../../lib/api/platne';

function formatDatum(d) {
  if (!d) return '—';
  return new Date(d).toLocaleDateString('sk-SK');
}

function stavPlatne(p) {
  if (!p.zadane_datum) return 'nezadane';
  if (!p.spravene) return 'zadane';
  return 'pripravene';
}

const STAVY_PLATNE = {
  nezadane: { label: 'Nezadané', farba: 'bg-red-900 text-red-300' },
  zadane: { label: 'Zadané', farba: 'bg-blue-900 text-blue-300' },
  pripravene: { label: 'Pripravené', farba: 'bg-green-900 text-green-300' }
};

function SuhrnStavov({ platne }) {
  const pocty = platne.reduce((acc, p) => {
    const s = stavPlatne(p);
    acc[s] = (acc[s] || 0) + 1;
    return acc;
  }, {});
  return (
    <span className="flex items-center gap-1.5 flex-wrap">
      {Object.entries(pocty).map(([s, n]) => (
        <span key={s} className={`text-xs px-1.5 py-0.5 rounded ${STAVY_PLATNE[s].farba}`}>
          {STAVY_PLATNE[s].label}: {n}
        </span>
      ))}
    </span>
  );
}

export default function PlatneEtapy({ etapaId }) {
  const [platne, setPlatne] = useState([]);
  const [loading, setLoading] = useState(true);
  const [rozbalene, setRozbalene] = useState(false);

  useEffect(() => { nacitaj(); }, [etapaId]);

  async function nacitaj() {
    setLoading(true);
    try {
      setPlatne(await nacitajPlatneEtapy(etapaId));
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

  if (loading || platne.length === 0) return null;

  return (
    <div className="mt-4 pt-4 border-t">
      <button onClick={() => setRozbalene(v => !v)} className="flex items-center gap-2 mb-2 flex-wrap text-left">
        {rozbalene ? <ChevronDown size={16} className="text-gray-400" /> : <ChevronRight size={16} className="text-gray-400" />}
        <h3 className="text-sm font-semibold text-gray-400 uppercase">Platne</h3>
        <div className="flex flex-wrap gap-1.5 ml-2">
          <SuhrnStavov platne={platne} />
        </div>
      </button>

      {rozbalene && (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-gray-400 uppercase">
                <th className="px-2 py-1.5"></th>
                <th className="px-2 py-1.5">Popis</th>
                <th className="px-2 py-1.5">Hrúbka</th>
                <th className="px-2 py-1.5">Akosť</th>
                <th className="px-2 py-1.5">Ks</th>
                <th className="px-2 py-1.5">Hmotnosť kg</th>
                <th className="px-2 py-1.5">Zadané</th>
                <th className="px-2 py-1.5">Spravené</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-800">
              {platne.map(p => (
                <tr key={p.id} className={p.spravene ? 'opacity-50' : ''}>
                  <td className="px-2 py-2">
                    <button onClick={() => handlePrepnut(p)}
                      className={`w-5 h-5 rounded border flex items-center justify-center ${p.spravene ? 'bg-green-500 border-green-600 text-white' : 'border-gray-600'}`}>
                      {p.spravene && <Check size={14} />}
                    </button>
                  </td>
                  <td className={`px-2 py-2 font-medium text-gray-100 ${p.spravene ? 'line-through' : ''}`}>{p.popis}</td>
                  <td className="px-2 py-2 text-gray-300">{p.hrubka || '-'}</td>
                  <td className="px-2 py-2 text-gray-300">{p.akost || '-'}</td>
                  <td className="px-2 py-2 text-gray-300">{p.pocet_ks || '-'}</td>
                  <td className="px-2 py-2 text-gray-300">{p.hmotnost || '-'}</td>
                  <td className="px-2 py-2 text-gray-400">{formatDatum(p.zadane_datum)}</td>
                  <td className="px-2 py-2 text-gray-400">{p.spravene ? formatDatum(p.spravene_datum) : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
