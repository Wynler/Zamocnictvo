'use client'
import { useState, useEffect } from 'react';
import { ChevronDown, ChevronRight, Check, Copy } from 'lucide-react';
import { nacitajKrokyEtapy, aktualizujPolia } from '../../lib/api/etapyKroky';
import { nacitajZoznamyEtapy, ulozOznaceneLakovanie } from '../../lib/api/spojovaciZoznamy';

function Odznak({ label, ok }) {
  return (
    <span className={`text-xs font-medium px-2 py-0.5 rounded flex items-center gap-1 ${ok ? 'bg-green-900 text-green-300' : 'bg-gray-700 text-gray-400'}`}>
      {ok && <Check size={11} />} {label}
    </span>
  );
}

const NAZVY_ZOZNAMOV = {
  potrebne: 'Absolútne množstvo',
  rezerva: 'Absolútne množstvo + rezerva',
  objednanie: 'Objednanie',
  farba: 'Spojovací materiál - farba'
};

function BlokZoznamu({ nazov, farba, obsah }) {
  const [skopirovane, setSkopirovane] = useState(false);

  async function handleKopirovat() {
    try {
      await navigator.clipboard.writeText(obsah);
      setSkopirovane(true);
      setTimeout(() => setSkopirovane(false), 1200);
    } catch (err) {
      alert('Chyba pri kopírovaní: ' + err.message);
    }
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-1.5">
        <p className="text-xs font-semibold text-gray-400 uppercase">{nazov}{farba ? ` (${farba})` : ''}</p>
        <button onClick={handleKopirovat} className="flex items-center gap-1 text-xs text-blue-400 hover:text-blue-300">
          {skopirovane ? <Check size={13} className="text-green-400" /> : <Copy size={13} />} Kopírovať
        </button>
      </div>
      <pre className="bg-gray-800 rounded-lg p-3 text-sm text-gray-200 whitespace-pre-wrap font-sans">{obsah}</pre>
    </div>
  );
}

function BlokPotrebneSVyberom({ etapaId, obsah, pociatocneOznacene, onUlozene }) {
  const riadky = obsah.split('\n').map(r => r.trim()).filter(Boolean);
  const [oznacene, setOznacene] = useState(new Set(pociatocneOznacene));
  const [ukladam, setUkladam] = useState(false);
  const [skopirovane, setSkopirovane] = useState(false);

  function toggle(riadok) {
    setOznacene(prev => {
      const next = new Set(prev);
      if (next.has(riadok)) next.delete(riadok); else next.add(riadok);
      return next;
    });
  }

  async function handleUlozit() {
    setUkladam(true);
    try {
      const vybrane = riadky.filter(r => oznacene.has(r));
      await ulozOznaceneLakovanie(etapaId, vybrane);
      await onUlozene();
    } catch (err) {
      alert('Chyba: ' + err.message);
    } finally {
      setUkladam(false);
    }
  }

  async function handleKopirovat() {
    try {
      await navigator.clipboard.writeText(obsah);
      setSkopirovane(true);
      setTimeout(() => setSkopirovane(false), 1200);
    } catch (err) {
      alert('Chyba pri kopírovaní: ' + err.message);
    }
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-1.5">
        <p className="text-xs font-semibold text-gray-400 uppercase">{NAZVY_ZOZNAMOV.potrebne}</p>
        <button onClick={handleKopirovat} className="flex items-center gap-1 text-xs text-blue-400 hover:text-blue-300">
          {skopirovane ? <Check size={13} className="text-green-400" /> : <Copy size={13} />} Kopírovať
        </button>
      </div>
      <div className="bg-gray-800 rounded-lg p-3 space-y-1.5">
        {riadky.map((riadok, i) => (
          <label key={i} className="flex items-center gap-2 text-sm text-gray-200 cursor-pointer">
            <input type="checkbox" checked={oznacene.has(riadok)} onChange={() => toggle(riadok)} />
            {riadok}
          </label>
        ))}
        <div className="pt-2">
          <button onClick={handleUlozit} disabled={ukladam}
            className="bg-blue-600 text-white px-3 py-1.5 rounded text-xs hover:bg-blue-700 disabled:opacity-50">
            {ukladam ? 'Ukladám...' : 'Uložiť výber (čo treba lakovať)'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function SpojovaciMaterialEtapa({ etapaId }) {
  const [data, setData] = useState(null);
  const [zoznamy, setZoznamy] = useState({});
  const [rozbalene, setRozbalene] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => { nacitaj(); }, [etapaId]);

  async function nacitaj() {
    setLoading(true);
    try {
      const [k, z] = await Promise.all([nacitajKrokyEtapy(etapaId), nacitajZoznamyEtapy(etapaId)]);
      setData(k);
      setZoznamy(z);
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

  const maZoznamy = Object.keys(zoznamy).length > 0;
  let pociatocneOznacene = [];
  try { pociatocneOznacene = zoznamy.farba_vyber ? JSON.parse(zoznamy.farba_vyber) : []; } catch { pociatocneOznacene = []; }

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
        <div className="mt-3 bg-gray-900 rounded-lg p-3 space-y-4">
          <div className="flex flex-wrap gap-4">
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

          {maZoznamy ? (
            <div className="space-y-4">
              {zoznamy.potrebne && (
                <BlokPotrebneSVyberom
                  etapaId={etapaId}
                  obsah={zoznamy.potrebne}
                  pociatocneOznacene={pociatocneOznacene}
                  onUlozene={nacitaj}
                />
              )}
              {['rezerva', 'objednanie'].map(typ => zoznamy[typ] && (
                <BlokZoznamu key={typ} nazov={NAZVY_ZOZNAMOV[typ]} obsah={zoznamy[typ]} />
              ))}
              {zoznamy.farba && (
                <BlokZoznamu nazov={NAZVY_ZOZNAMOV.farba} farba={data.farba_ton} obsah={zoznamy.farba} />
              )}
            </div>
          ) : (
            <p className="text-sm text-gray-500">Zatiaľ žiadne zoznamy — pošli ich cez chat.</p>
          )}
        </div>
      )}
    </div>
  );
}
