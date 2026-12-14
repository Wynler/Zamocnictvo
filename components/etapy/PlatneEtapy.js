'use client'
import { useState, useEffect } from 'react';
import { Plus, Trash2, Check } from 'lucide-react';
import { nacitajPlatneEtapy, pridajPlatnu, prepniSpravene, vymazPlatnu } from '../../lib/api/platne';

const PRAZDNY = { popis: '', hrubka: '', akost: '', pocetKs: '', hmotnost: '', zadaneDatum: new Date().toISOString().slice(0, 10), poznamka: '' };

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
  const [novy, setNovy] = useState(PRAZDNY);
  const [showForm, setShowForm] = useState(false);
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

  async function handlePridat() {
    if (!novy.popis.trim()) { alert('Vyplň popis'); return; }
    try {
      await pridajPlatnu(etapaId, novy);
      setNovy(PRAZDNY);
      setShowForm(false);
      await nacitaj();
    } catch (err) {
      alert('Chyba: ' + err.message);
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

  async function handleVymazat(id) {
    if (!confirm('Vymazať položku?')) return;
    try {
      await vymazPlatnu(id);
      await nacitaj();
    } catch (err) {
      alert('Chyba: ' + err.message);
    }
  }

  if (loading) return null;
  if (platne.length === 0 && !showForm) {
    return (
      <div className="mt-4 pt-4 border-t">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-gray-400 uppercase">Platne</h3>
          <button onClick={() => setShowForm(true)} className="flex items-center gap-1 text-xs text-blue-400 hover:text-blue-300">
            <Plus size={14} /> Pridať platňu
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mt-4 pt-4 border-t">
      <div className="flex items-center justify-between mb-2 flex-wrap gap-2">
        <button onClick={() => setRozbalene(v => !v)} className="flex items-center gap-2">
          <h3 className="text-sm font-semibold text-gray-400 uppercase">Platne {rozbalene ? '▾' : '▸'}</h3>
          <SuhrnStavov platne={platne} />
        </button>
        <button onClick={() => setShowForm(v => !v)} className="flex items-center gap-1 text-xs text-blue-400 hover:text-blue-300">
          <Plus size={14} /> Pridať platňu
        </button>
      </div>

      {showForm && (
        <div className="bg-gray-900 rounded-lg p-3 mb-3 grid md:grid-cols-7 gap-2">
          <input type="text" placeholder="Popis (napr. PK6 100x100)" value={novy.popis}
            onChange={e => setNovy({ ...novy, popis: e.target.value })}
            className="px-2 py-1.5 border border-gray-600 rounded text-sm md:col-span-2" />
          <input type="number" step="0.1" placeholder="Hrúbka mm" value={novy.hrubka}
            onChange={e => setNovy({ ...novy, hrubka: e.target.value })}
            className="px-2 py-1.5 border border-gray-600 rounded text-sm" />
          <input type="text" placeholder="Akosť" value={novy.akost}
            onChange={e => setNovy({ ...novy, akost: e.target.value })}
            className="px-2 py-1.5 border border-gray-600 rounded text-sm" />
          <input type="number" placeholder="Počet ks" value={novy.pocetKs}
            onChange={e => setNovy({ ...novy, pocetKs: e.target.value })}
            className="px-2 py-1.5 border border-gray-600 rounded text-sm" />
          <input type="number" step="0.01" placeholder="Hmotnosť kg" value={novy.hmotnost}
            onChange={e => setNovy({ ...novy, hmotnost: e.target.value })}
            className="px-2 py-1.5 border border-gray-600 rounded text-sm" />
          <input type="date" value={novy.zadaneDatum}
            onChange={e => setNovy({ ...novy, zadaneDatum: e.target.value })}
            className="px-2 py-1.5 border border-gray-600 rounded text-sm" />
          <button onClick={handlePridat} className="bg-blue-600 text-white px-3 py-1.5 rounded text-sm hover:bg-blue-700 md:col-span-7">Uložiť</button>
        </div>
      )}

      {rozbalene && platne.length > 0 && (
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
                <th className="px-2 py-1.5"></th>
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
                  <td className="px-2 py-2">
                    <button onClick={() => handleVymazat(p.id)} className="text-gray-600 hover:text-red-500">
                      <Trash2 size={14} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
