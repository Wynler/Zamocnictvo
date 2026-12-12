'use client'
import { useState, useEffect } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { nacitajKroky, pridajKrok, aktualizujKrok, vymazKrok } from '../../lib/api/kroky';
import { nacitajDodavatelovNaVyber } from '../../lib/api/materialObjednavky';

const STAVY = {
  planovane: { label: 'Plánované', farba: 'bg-gray-700 text-gray-300' },
  prebieha: { label: 'Prebieha', farba: 'bg-blue-900 text-blue-300' },
  hotovo: { label: 'Hotovo', farba: 'bg-green-900 text-green-300' }
};

const PREDVOLENE_NAZVY = ['Výroba', 'Zinkovňa', 'Lakovňa', 'Montáž', 'Doprava', 'Iné'];

const PRAZDNY = { nazov: 'Výroba', dodavatelId: '', pocetLudi: '', planovanyOd: '', planovanyDo: '', stav: 'planovane' };

function formatDatum(d) {
  if (!d) return '—';
  return new Date(d).toLocaleDateString('sk-SK');
}

export default function KrokyZakazky({ etapaId }) {
  const [kroky, setKroky] = useState([]);
  const [dodavatelia, setDodavatelia] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [novy, setNovy] = useState(PRAZDNY);

  useEffect(() => { nacitaj(); }, [etapaId]);

  async function nacitaj() {
    setLoading(true);
    try {
      const [k, d] = await Promise.all([nacitajKroky(etapaId), nacitajDodavatelovNaVyber()]);
      setKroky(k);
      setDodavatelia(d);
    } catch (err) {
      alert('Chyba: ' + err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handlePridat() {
    if (!novy.nazov.trim()) { alert('Vyplň názov kroku'); return; }
    try {
      await pridajKrok(etapaId, novy);
      setNovy(PRAZDNY);
      setShowForm(false);
      await nacitaj();
    } catch (err) {
      alert('Chyba: ' + err.message);
    }
  }

  async function handleZmena(id, pole, hodnota) {
    try {
      await aktualizujKrok(id, { [pole]: hodnota });
      await nacitaj();
    } catch (err) {
      alert('Chyba: ' + err.message);
    }
  }

  async function handleVymazat(id) {
    if (!confirm('Vymazať krok?')) return;
    try {
      await vymazKrok(id);
      await nacitaj();
    } catch (err) {
      alert('Chyba: ' + err.message);
    }
  }

  if (loading) return null;

  return (
    <div className="mt-4 pt-4 border-t">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-semibold text-gray-400 uppercase">Priebeh zákazky</h3>
        <button onClick={() => setShowForm(v => !v)} className="flex items-center gap-1 text-xs text-blue-400 hover:text-blue-300">
          <Plus size={14} /> Pridať krok
        </button>
      </div>

      {showForm && (
        <div className="bg-gray-900 rounded-lg p-3 mb-3 grid md:grid-cols-7 gap-2">
          <select value={novy.nazov} onChange={e => setNovy({ ...novy, nazov: e.target.value })}
            className="px-2 py-1.5 border border-gray-600 rounded text-sm">
            {PREDVOLENE_NAZVY.map(n => <option key={n} value={n}>{n}</option>)}
          </select>
          <select value={novy.dodavatelId} onChange={e => setNovy({ ...novy, dodavatelId: e.target.value })}
            className="px-2 py-1.5 border border-gray-600 rounded text-sm md:col-span-2">
            <option value="">My (vlastná práca)</option>
            {dodavatelia.map(d => <option key={d.id} value={d.id}>{d.nazov}</option>)}
          </select>
          <input type="number" placeholder="Počet ľudí" value={novy.pocetLudi}
            onChange={e => setNovy({ ...novy, pocetLudi: e.target.value })}
            className="px-2 py-1.5 border border-gray-600 rounded text-sm" />
          <input type="date" value={novy.planovanyOd} title="Plán od"
            onChange={e => setNovy({ ...novy, planovanyOd: e.target.value })}
            className="px-2 py-1.5 border border-gray-600 rounded text-sm" />
          <input type="date" value={novy.planovanyDo} title="Plán do"
            onChange={e => setNovy({ ...novy, planovanyDo: e.target.value })}
            className="px-2 py-1.5 border border-gray-600 rounded text-sm" />
          <button onClick={handlePridat} className="bg-blue-600 text-white px-3 py-1.5 rounded text-sm hover:bg-blue-700">Pridať</button>
        </div>
      )}

      {kroky.length === 0 ? (
        <p className="text-sm text-gray-500">Zatiaľ žiadne kroky — pridaj, čo sa tejto zákazky týka (výroba, zinkovňa, lakovňa, montáž...).</p>
      ) : (
        <div className="space-y-2">
          {kroky.map(k => (
            <div key={k.id} className="bg-gray-900 rounded-lg p-3 flex flex-wrap items-center gap-3">
              <span className="font-medium text-gray-100 w-28 flex-shrink-0">{k.nazov}</span>

              <select value={k.dodavatel_id || ''} onChange={e => handleZmena(k.id, 'dodavatel_id', e.target.value || null)}
                className="px-2 py-1 border border-gray-600 rounded text-xs bg-gray-800">
                <option value="">My</option>
                {dodavatelia.map(d => <option key={d.id} value={d.id}>{d.nazov}</option>)}
              </select>

              <div className="flex items-center gap-1 text-xs text-gray-400">
                <span>Ľudia:</span>
                <input type="number" value={k.pocet_ludi || ''} onChange={e => handleZmena(k.id, 'pocet_ludi', e.target.value || null)}
                  className="w-14 px-1.5 py-1 border border-gray-600 rounded bg-gray-800" />
              </div>

              <div className="flex items-center gap-1 text-xs text-gray-400">
                <span>Plán:</span>
                <input type="date" value={k.planovany_od || ''} onChange={e => handleZmena(k.id, 'planovany_od', e.target.value || null)}
                  className="px-1.5 py-1 border border-gray-600 rounded bg-gray-800" />
                <span>–</span>
                <input type="date" value={k.planovany_do || ''} onChange={e => handleZmena(k.id, 'planovany_do', e.target.value || null)}
                  className="px-1.5 py-1 border border-gray-600 rounded bg-gray-800" />
              </div>

              <div className="flex items-center gap-1 text-xs text-gray-400">
                <span>Hotovo:</span>
                <input type="date" value={k.skutocny_datum || ''} onChange={e => handleZmena(k.id, 'skutocny_datum', e.target.value || null)}
                  className="px-1.5 py-1 border border-gray-600 rounded bg-gray-800" />
              </div>

              <select value={k.stav} onChange={e => handleZmena(k.id, 'stav', e.target.value)}
                className={`text-xs font-medium px-2 py-1 rounded border-0 ml-auto ${STAVY[k.stav]?.farba || ''}`}>
                {Object.entries(STAVY).map(([v, { label }]) => <option key={v} value={v}>{label}</option>)}
              </select>

              <button onClick={() => handleVymazat(k.id)} className="text-gray-600 hover:text-red-500">
                <Trash2 size={14} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
