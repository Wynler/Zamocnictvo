'use client'
import { useState, useEffect } from 'react';
import { Plus, Trash2, Copy } from 'lucide-react';
import { nacitajMaterialEtapy, pridajMaterial, nastavStavMaterialu, nastavTerminADodavatela, vymazMaterial, nacitajDodavatelovNaVyber, vytvorTextDopytu } from '../../lib/api/materialObjednavky';

const STAVY = {
  chyba: { label: 'Chýba', farba: 'bg-red-900 text-red-300' },
  dopyt: { label: 'Dopyt', farba: 'bg-yellow-900 text-yellow-300' },
  objednany: { label: 'Objednaný', farba: 'bg-blue-900 text-blue-300' },
  dodany: { label: 'Dodaný', farba: 'bg-green-900 text-green-300' }
};

const PRAZDNY = { profil: '', akost: '', mnozstvo: '', hmotnost: '', poznamka: '', stav: 'chyba', terminDodania: '', dodavatelId: '' };

function formatDatum(d) {
  if (!d) return '—';
  return new Date(d).toLocaleDateString('sk-SK');
}

export default function MaterialEtapy({ etapaId }) {
  const [material, setMaterial] = useState([]);
  const [dodavatelia, setDodavatelia] = useState([]);
  const [loading, setLoading] = useState(true);
  const [novy, setNovy] = useState(PRAZDNY);
  const [showForm, setShowForm] = useState(false);

  useEffect(() => { nacitaj(); }, [etapaId]);

  async function nacitaj() {
    setLoading(true);
    try {
      const [m, d] = await Promise.all([nacitajMaterialEtapy(etapaId), nacitajDodavatelovNaVyber()]);
      setMaterial(m);
      setDodavatelia(d);
    } catch (err) {
      alert('Chyba: ' + err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handlePridat() {
    if (!novy.profil.trim()) { alert('Vyplň profil'); return; }
    try {
      await pridajMaterial(etapaId, novy);
      setNovy(PRAZDNY);
      setShowForm(false);
      await nacitaj();
    } catch (err) {
      alert('Chyba: ' + err.message);
    }
  }

  async function handleZmenStav(id, stav) {
    try {
      await nastavStavMaterialu(id, stav);
      await nacitaj();
    } catch (err) {
      alert('Chyba: ' + err.message);
    }
  }

  async function handleZmenTerminDodavatela(m, field, value) {
    const terminDodania = field === 'termin' ? value : (m.termin_dodania || '');
    const dodavatelId = field === 'dodavatel' ? value : (m.dodavatel_id || '');
    try {
      await nastavTerminADodavatela(m.id, terminDodania, dodavatelId);
      await nacitaj();
    } catch (err) {
      alert('Chyba: ' + err.message);
    }
  }

  async function handleVymazat(id) {
    if (!confirm('Vymazať položku?')) return;
    try {
      await vymazMaterial(id);
      await nacitaj();
    } catch (err) {
      alert('Chyba: ' + err.message);
    }
  }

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

  if (loading) return null;
  if (material.length === 0 && !showForm) {
    return (
      <div className="mt-4 pt-4 border-t">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-gray-400 uppercase">Materiál na objednanie</h3>
          <button onClick={() => setShowForm(true)} className="flex items-center gap-1 text-xs text-blue-400 hover:text-blue-300">
            <Plus size={14} /> Pridať položku
          </button>
        </div>
      </div>
    );
  }

  const sucty = material.reduce((acc, m) => {
    acc[m.stav] = (acc[m.stav] || 0) + 1;
    return acc;
  }, {});

  return (
    <div className="mt-4 pt-4 border-t">
      <div className="flex items-center justify-between mb-2">
        <h3 className="text-sm font-semibold text-gray-400 uppercase">Materiál na objednanie</h3>
        <div className="flex items-center gap-3">
          <button onClick={handleKopirovatDopyt} className="flex items-center gap-1 text-xs text-gray-300 hover:text-gray-100">
            <Copy size={14} /> Kopírovať dopyt
          </button>
          <button onClick={() => setShowForm(v => !v)} className="flex items-center gap-1 text-xs text-blue-400 hover:text-blue-300">
            <Plus size={14} /> Pridať položku
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 mb-3">
        {Object.entries(STAVY).map(([k, { label, farba }]) => (
          <span key={k} className={`text-xs font-medium px-2.5 py-1 rounded ${farba}`}>
            {label}: {sucty[k] || 0}
          </span>
        ))}
      </div>

      {showForm && (
        <div className="bg-gray-900 rounded-lg p-3 mb-3 grid md:grid-cols-8 gap-2">
          <input type="text" placeholder="Profil" value={novy.profil}
            onChange={e => setNovy({ ...novy, profil: e.target.value })}
            className="px-2 py-1.5 border border-gray-600 rounded text-sm" />
          <input type="text" placeholder="Akosť (napr. S355)" value={novy.akost}
            onChange={e => setNovy({ ...novy, akost: e.target.value })}
            className="px-2 py-1.5 border border-gray-600 rounded text-sm" />
          <input type="text" placeholder="Množstvo" value={novy.mnozstvo}
            onChange={e => setNovy({ ...novy, mnozstvo: e.target.value })}
            className="px-2 py-1.5 border border-gray-600 rounded text-sm" />
          <input type="number" step="0.01" placeholder="Hmotnosť kg" value={novy.hmotnost}
            onChange={e => setNovy({ ...novy, hmotnost: e.target.value })}
            className="px-2 py-1.5 border border-gray-600 rounded text-sm" />
          <input type="text" placeholder="Poznámka" value={novy.poznamka}
            onChange={e => setNovy({ ...novy, poznamka: e.target.value })}
            className="px-2 py-1.5 border border-gray-600 rounded text-sm" />
          <input type="date" title="Termín dodania" value={novy.terminDodania}
            onChange={e => setNovy({ ...novy, terminDodania: e.target.value })}
            className="px-2 py-1.5 border border-gray-600 rounded text-sm" />
          <select value={novy.dodavatelId} onChange={e => setNovy({ ...novy, dodavatelId: e.target.value })}
            className="px-2 py-1.5 border border-gray-600 rounded text-sm">
            <option value="">Dodávateľ...</option>
            {dodavatelia.map(d => <option key={d.id} value={d.id}>{d.nazov}</option>)}
          </select>
          <button onClick={handlePridat} className="bg-blue-600 text-white px-3 py-1.5 rounded text-sm hover:bg-blue-700">Uložiť</button>
        </div>
      )}

      {material.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-gray-400 uppercase">
                <th className="px-2 py-1.5">Profil</th>
                <th className="px-2 py-1.5">Akosť</th>
                <th className="px-2 py-1.5">Množstvo</th>
                <th className="px-2 py-1.5">Hmotnosť kg</th>
                <th className="px-2 py-1.5">Poznámka</th>
                <th className="px-2 py-1.5">Dodávateľ</th>
                <th className="px-2 py-1.5">Termín dodania</th>
                <th className="px-2 py-1.5">Stav</th>
                <th className="px-2 py-1.5"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-800">
              {material.map(m => (
                <tr key={m.id}>
                  <td className="px-2 py-2 font-medium text-gray-100">{m.profil}</td>
                  <td className="px-2 py-2 text-gray-300">{m.akost || '-'}</td>
                  <td className="px-2 py-2 text-gray-300">{m.mnozstvo || '-'}</td>
                  <td className="px-2 py-2 text-gray-300">{m.hmotnost || '-'}</td>
                  <td className="px-2 py-2 text-gray-400">{m.poznamka || '-'}</td>
                  <td className="px-2 py-2">
                    <select value={m.dodavatel_id || ''} onChange={e => handleZmenTerminDodavatela(m, 'dodavatel', e.target.value)}
                      className="text-xs border border-gray-700 rounded px-1 py-1">
                      <option value="">—</option>
                      {dodavatelia.map(d => <option key={d.id} value={d.id}>{d.nazov}</option>)}
                    </select>
                  </td>
                  <td className="px-2 py-2">
                    <input type="date" value={m.termin_dodania || ''}
                      onChange={e => handleZmenTerminDodavatela(m, 'termin', e.target.value)}
                      className="text-xs border border-gray-700 rounded px-1 py-1" />
                  </td>
                  <td className="px-2 py-2">
                    <select value={m.stav} onChange={e => handleZmenStav(m.id, e.target.value)}
                      className={`text-xs font-medium px-2 py-1 rounded border-0 ${STAVY[m.stav]?.farba || ''}`}>
                      {Object.entries(STAVY).map(([k, { label }]) => <option key={k} value={k}>{label}</option>)}
                    </select>
                  </td>
                  <td className="px-2 py-2">
                    <button onClick={() => handleVymazat(m.id)} className="text-gray-600 hover:text-red-500">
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
