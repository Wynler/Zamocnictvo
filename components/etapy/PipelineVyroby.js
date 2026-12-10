'use client'
import { useState, useEffect } from 'react';
import { Check, ChevronDown, ChevronRight } from 'lucide-react';
import { nacitajKrokyEtapy, aktualizujPolia } from '../../lib/api/etapyKroky';
import { nacitajDodavatelovNaVyber } from '../../lib/api/materialObjednavky';

function formatDatum(d) {
  if (!d) return '—';
  return new Date(d).toLocaleDateString('sk-SK');
}

function StepnKrok({ label, aktivny, hotovo, preskocene, onClick }) {
  return (
    <button onClick={onClick} className="flex flex-col items-center gap-1 flex-1" disabled={preskocene}>
      <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold border-2 ${
        preskocene ? 'border-gray-700 bg-gray-800 text-gray-600'
        : hotovo ? 'border-green-500 bg-green-900 text-green-300'
        : aktivny ? 'border-blue-500 bg-blue-900 text-blue-300'
        : 'border-gray-600 bg-gray-800 text-gray-400'
      }`}>
        {hotovo ? <Check size={16} /> : ''}
      </div>
      <span className={`text-xs ${preskocene ? 'text-gray-600' : 'text-gray-300'}`}>{label}</span>
    </button>
  );
}

export default function PipelineVyroby({ etapaId }) {
  const [data, setData] = useState(null);
  const [dodavatelia, setDodavatelia] = useState([]);
  const [rozbalene, setRozbalene] = useState(null); // 'vyroba' | 'zinkovna' | 'lakovna' | 'montaz' | null
  const [loading, setLoading] = useState(true);

  useEffect(() => { nacitaj(); }, [etapaId]);

  async function nacitaj() {
    setLoading(true);
    try {
      const [k, d] = await Promise.all([nacitajKrokyEtapy(etapaId), nacitajDodavatelovNaVyber()]);
      setData(k);
      setDodavatelia(d);
    } catch (err) {
      alert('Chyba: ' + err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleZmena(pole, hodnota) {
    try {
      await aktualizujPolia(etapaId, { [pole]: hodnota });
      await nacitaj();
    } catch (err) {
      alert('Chyba: ' + err.message);
    }
  }

  if (loading || !data) return null;

  const dnesIso = new Date().toISOString().slice(0, 10);
  const vyrobaHotovo = !!(data.datum_vyroby_do && data.datum_vyroby_do < dnesIso);
  const zinkovnaPotrebna = data.zinkovanie && data.zinkovanie !== 'nic';
  const zinkovnaHotovo = !!data.zinkovna_hotove;
  const lakovnaPotrebna = data.farba && data.farba !== 'nic';
  const lakovnaHotovo = !!data.lakovna_hotove;
  const montazHotovo = data.stav === 'dokoncene' || !!(data.montaz_pevny_do && data.montaz_pevny_do < dnesIso);

  return (
    <div className="mt-4 pt-4 border-t">
      <h3 className="text-sm font-semibold text-gray-400 uppercase mb-3">Priebeh zákazky</h3>
      <div className="flex items-start gap-1">
        <StepnKrok label="Výroba" hotovo={vyrobaHotovo} aktivny={!vyrobaHotovo}
          onClick={() => setRozbalene(v => v === 'vyroba' ? null : 'vyroba')} />
        <StepnKrok label="Zinkovňa" hotovo={zinkovnaHotovo} aktivny={vyrobaHotovo && !zinkovnaHotovo} preskocene={!zinkovnaPotrebna}
          onClick={() => zinkovnaPotrebna && setRozbalene(v => v === 'zinkovna' ? null : 'zinkovna')} />
        <StepnKrok label="Lakovňa" hotovo={lakovnaHotovo} aktivny={zinkovnaHotovo && !lakovnaHotovo} preskocene={!lakovnaPotrebna}
          onClick={() => lakovnaPotrebna && setRozbalene(v => v === 'lakovna' ? null : 'lakovna')} />
        <StepnKrok label="Montáž" hotovo={montazHotovo} aktivny={lakovnaHotovo && !montazHotovo}
          onClick={() => setRozbalene(v => v === 'montaz' ? null : 'montaz')} />
      </div>

      {rozbalene === 'zinkovna' && (
        <div className="mt-3 bg-gray-900 rounded-lg p-3 grid md:grid-cols-4 gap-2">
          <select value={data.zinkovna_dodavatel_id || ''} onChange={e => handleZmena('zinkovna_dodavatel_id', e.target.value || null)}
            className="px-2 py-1.5 border border-gray-600 rounded text-sm md:col-span-2">
            <option value="">Dodávateľ (zinkovňa)...</option>
            {dodavatelia.map(d => <option key={d.id} value={d.id}>{d.nazov}</option>)}
          </select>
          <div>
            <label className="text-xs text-gray-500">Odoslané</label>
            <input type="date" value={data.zinkovna_odoslane || ''} onChange={e => handleZmena('zinkovna_odoslane', e.target.value || null)}
              className="w-full px-2 py-1.5 border border-gray-600 rounded text-sm" />
          </div>
          <div>
            <label className="text-xs text-gray-500">Hotové</label>
            <input type="date" value={data.zinkovna_hotove || ''} onChange={e => handleZmena('zinkovna_hotove', e.target.value || null)}
              className="w-full px-2 py-1.5 border border-gray-600 rounded text-sm" />
          </div>
          <textarea placeholder="Poznámka" value={data.zinkovna_poznamka || ''} onChange={e => handleZmena('zinkovna_poznamka', e.target.value)}
            rows={2} className="px-2 py-1.5 border border-gray-600 rounded text-sm md:col-span-4" />
        </div>
      )}

      {rozbalene === 'lakovna' && (
        <div className="mt-3 bg-gray-900 rounded-lg p-3 grid md:grid-cols-4 gap-2">
          <select value={data.lakovna_dodavatel_id || ''} onChange={e => handleZmena('lakovna_dodavatel_id', e.target.value || null)}
            className="px-2 py-1.5 border border-gray-600 rounded text-sm md:col-span-2">
            <option value="">Dodávateľ (lakovňa)...</option>
            {dodavatelia.map(d => <option key={d.id} value={d.id}>{d.nazov}</option>)}
          </select>
          <div>
            <label className="text-xs text-gray-500">Odoslané</label>
            <input type="date" value={data.lakovna_odoslane || ''} onChange={e => handleZmena('lakovna_odoslane', e.target.value || null)}
              className="w-full px-2 py-1.5 border border-gray-600 rounded text-sm" />
          </div>
          <div>
            <label className="text-xs text-gray-500">Hotové</label>
            <input type="date" value={data.lakovna_hotove || ''} onChange={e => handleZmena('lakovna_hotove', e.target.value || null)}
              className="w-full px-2 py-1.5 border border-gray-600 rounded text-sm" />
          </div>
          <textarea placeholder="Poznámka" value={data.lakovna_poznamka || ''} onChange={e => handleZmena('lakovna_poznamka', e.target.value)}
            rows={2} className="px-2 py-1.5 border border-gray-600 rounded text-sm md:col-span-4" />
        </div>
      )}

      {rozbalene === 'vyroba' && (
        <div className="mt-3 bg-gray-900 rounded-lg p-3 text-sm text-gray-400">
          Výroba: {formatDatum(data.datum_vyroby_od)} – {formatDatum(data.datum_vyroby_do)}
          {' '}(uprav v "Materiál a výroba" vyššie)
        </div>
      )}

      {rozbalene === 'montaz' && (
        <div className="mt-3 bg-gray-900 rounded-lg p-3 text-sm text-gray-400">
          Pevný termín montáže: {formatDatum(data.montaz_pevny_od)} – {formatDatum(data.montaz_pevny_do)}
          {' '}(uprav v sekcii "Montáž" vyššie)
        </div>
      )}
    </div>
  );
}
