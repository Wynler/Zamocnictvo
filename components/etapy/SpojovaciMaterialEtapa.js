'use client'
import { useState, useEffect } from 'react';
import { ChevronDown, ChevronRight, Check } from 'lucide-react';
import { nacitajKrokyEtapy, aktualizujPolia } from '../../lib/api/etapyKroky';

function Odznak({ label, ok }) {
  return (
    <span className={`text-xs font-medium px-2 py-0.5 rounded flex items-center gap-1 ${ok ? 'bg-green-900 text-green-300' : 'bg-gray-700 text-gray-400'}`}>
      {ok && <Check size={11} />} {label}
    </span>
  );
}

export default function SpojovaciMaterialEtapa({ etapaId }) {
  const [data, setData] = useState(null);
  const [rozbalene, setRozbalene] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => { nacitaj(); }, [etapaId]);

  async function nacitaj() {
    setLoading(true);
    try {
      setData(await nacitajKrokyEtapy(etapaId));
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

  return (
    <div className="mt-4 pt-4 border-t">
      <button onClick={() => setRozbalene(v => !v)} className="flex items-center gap-2 w-full text-left">
        {rozbalene ? <ChevronDown size={16} className="text-gray-400" /> : <ChevronRight size={16} className="text-gray-400" />}
        <h3 className="text-sm font-semibold text-gray-400 uppercase">Spojovací materiál</h3>
        <div className="flex flex-wrap gap-1.5 ml-2">
          <Odznak label="Definovaný" ok={data.spojovaci_definovany} />
          <Odznak label="Dopyt" ok={data.spojovaci_dopyt} />
          <Odznak label="Objednaný" ok={data.spojovaci_objednany} />
          {data.spojovaci_lakovanie_potrebne && <Odznak label="Lakovanie" ok={data.spojovaci_lakovanie_hotovo} />}
          <Odznak label="Sklad" ok={data.spojovaci_sklad} />
        </div>
      </button>

      {rozbalene && (
        <div className="mt-3 bg-gray-900 rounded-lg p-3">
          <div className="flex flex-wrap gap-4 mb-3">
            <label className="flex items-center gap-2 text-sm text-gray-200">
              <input type="checkbox" checked={!!data.spojovaci_definovany} onChange={e => handleZmena('spojovaci_definovany', e.target.checked)} />
              Definovaný
            </label>
            <label className="flex items-center gap-2 text-sm text-gray-200">
              <input type="checkbox" checked={!!data.spojovaci_dopyt} onChange={e => handleZmena('spojovaci_dopyt', e.target.checked)} />
              Dopyt
            </label>
            <label className="flex items-center gap-2 text-sm text-gray-200">
              <input type="checkbox" checked={!!data.spojovaci_objednany} onChange={e => handleZmena('spojovaci_objednany', e.target.checked)} />
              Objednaný
            </label>
            <label className="flex items-center gap-2 text-sm text-gray-200">
              <input type="checkbox" checked={!!data.spojovaci_lakovanie_potrebne} onChange={e => handleZmena('spojovaci_lakovanie_potrebne', e.target.checked)} />
              Treba lakovať
            </label>
            {data.spojovaci_lakovanie_potrebne && (
              <label className="flex items-center gap-2 text-sm text-gray-200">
                <input type="checkbox" checked={!!data.spojovaci_lakovanie_hotovo} onChange={e => handleZmena('spojovaci_lakovanie_hotovo', e.target.checked)} />
                Lakovanie hotové
              </label>
            )}
            <label className="flex items-center gap-2 text-sm text-gray-200">
              <input type="checkbox" checked={!!data.spojovaci_sklad} onChange={e => handleZmena('spojovaci_sklad', e.target.checked)} />
              Na sklade u nás
            </label>
          </div>
          <textarea
            placeholder="Zoznam / poznámka (napr. čo presne treba lakovať, typy skrutiek, množstvá...)"
            value={data.spojovaci_material || ''}
            onChange={e => handleZmena('spojovaci_material', e.target.value)}
            rows={3}
            className="w-full px-3 py-2 border border-gray-600 rounded-lg text-sm"
          />
        </div>
      )}
    </div>
  );
}
