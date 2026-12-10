'use client'
import { useState, useEffect } from 'react';
import { ChevronDown, ChevronRight, Check, Copy, Plus, Trash2 } from 'lucide-react';
import { nacitajKrokyEtapy, aktualizujPolia } from '../../lib/api/etapyKroky';
import { nacitajPolozkyEtapy, pridajPolozku, vymazPolozku, vytvorTextZoznamu, vypocitajChemickeKotvy } from '../../lib/api/spojovaciPolozky';

function Odznak({ label, ok }) {
  return (
    <span className={`text-xs font-medium px-2 py-0.5 rounded flex items-center gap-1 ${ok ? 'bg-green-900 text-green-300' : 'bg-gray-700 text-gray-400'}`}>
      {ok && <Check size={11} />} {label}
    </span>
  );
}

const PRAZDNY_STANDARD = { typ: 'standard', din: '', popis: '', pevnost: '', povrchovaUprava: '', priemer: '', pocetKs: '' };
const PRAZDNA_KOTVA = { typ: 'chemicka_kotva', priemer: '', dlzkaMm: '', chemia: '', pocetKs: '' };

export default function SpojovaciMaterialEtapa({ etapaId }) {
  const [data, setData] = useState(null);
  const [polozky, setPolozky] = useState([]);
  const [rozbalene, setRozbalene] = useState(false);
  const [loading, setLoading] = useState(true);
  const [novaStandard, setNovaStandard] = useState(PRAZDNY_STANDARD);
  const [novaKotva, setNovaKotva] = useState(PRAZDNA_KOTVA);
  const [navysenie, setNavysenie] = useState('');

  useEffect(() => { nacitaj(); }, [etapaId]);

  async function nacitaj() {
    setLoading(true);
    try {
      const [k, p] = await Promise.all([nacitajKrokyEtapy(etapaId), nacitajPolozkyEtapy(etapaId)]);
      setData(k);
      setPolozky(p);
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

  async function handlePridatStandard() {
    if (!novaStandard.popis.trim()) { alert('Vyplň popis'); return; }
    try {
      await pridajPolozku(etapaId, novaStandard);
      setNovaStandard(PRAZDNY_STANDARD);
      await nacitaj();
    } catch (err) {
      alert('Chyba: ' + err.message);
    }
  }

  async function handlePridatKotvu() {
    if (!novaKotva.priemer.trim() || !novaKotva.dlzkaMm) { alert('Vyplň priemer a dĺžku'); return; }
    try {
      await pridajPolozku(etapaId, novaKotva);
      setNovaKotva(PRAZDNA_KOTVA);
      await nacitaj();
    } catch (err) {
      alert('Chyba: ' + err.message);
    }
  }

  async function handleVymazat(id) {
    if (!confirm('Vymazať položku?')) return;
    try {
      await vymazPolozku(id);
      await nacitaj();
    } catch (err) {
      alert('Chyba: ' + err.message);
    }
  }

  async function handleKopirovat() {
    const text = vytvorTextZoznamu(polozky, navysenie);
    if (!text) { alert('Žiadne položky na kopírovanie.'); return; }
    try {
      await navigator.clipboard.writeText(text);
      alert('Skopírované do schránky' + (navysenie ? ` (navýšené o ${navysenie}%)` : '') + '.');
    } catch (err) {
      alert('Chyba pri kopírovaní: ' + err.message);
    }
  }

  if (loading || !data) return null;

  const standardPolozky = polozky.filter(p => p.typ === 'standard');
  const kotvy = polozky.filter(p => p.typ === 'chemicka_kotva');
  const suhrnKotiev = vypocitajChemickeKotvy(polozky);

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
        <div className="mt-3 bg-gray-900 rounded-lg p-3 space-y-5">
          {/* STAVY */}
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

          {/* ŠTANDARDNÝ SPOJOVACÍ MATERIÁL */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs font-semibold text-gray-400 uppercase">Zoznam (DIN / popis / pevnosť / povrch / rozmer / ks)</p>
              <div className="flex items-center gap-2">
                <input type="number" placeholder="% navýšenia" value={navysenie}
                  onChange={e => setNavysenie(e.target.value)}
                  className="w-24 px-2 py-1 border border-gray-600 rounded text-xs" />
                <button onClick={handleKopirovat} className="flex items-center gap-1 text-xs text-blue-400 hover:text-blue-300">
                  <Copy size={13} /> Kopírovať
                </button>
              </div>
            </div>
            {standardPolozky.length > 0 && (
              <div className="overflow-x-auto mb-2">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="text-left text-gray-500 uppercase">
                      <th className="px-2 py-1">DIN</th>
                      <th className="px-2 py-1">Popis</th>
                      <th className="px-2 py-1">Pevnosť</th>
                      <th className="px-2 py-1">Povrch</th>
                      <th className="px-2 py-1">Rozmer</th>
                      <th className="px-2 py-1">Ks</th>
                      <th className="px-2 py-1"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-800">
                    {standardPolozky.map(p => (
                      <tr key={p.id}>
                        <td className="px-2 py-1.5 text-gray-300">{p.din || '-'}</td>
                        <td className="px-2 py-1.5 text-gray-100 font-medium">{p.popis}</td>
                        <td className="px-2 py-1.5 text-gray-300">{p.pevnost || '-'}</td>
                        <td className="px-2 py-1.5 text-gray-300">{p.povrchova_uprava || '-'}</td>
                        <td className="px-2 py-1.5 text-gray-300">{p.priemer || '-'}</td>
                        <td className="px-2 py-1.5 text-gray-300">{p.pocet_ks}</td>
                        <td className="px-2 py-1.5">
                          <button onClick={() => handleVymazat(p.id)} className="text-gray-600 hover:text-red-500"><Trash2 size={13} /></button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <div className="grid md:grid-cols-7 gap-1.5">
              <input type="text" placeholder="DIN" value={novaStandard.din}
                onChange={e => setNovaStandard({ ...novaStandard, din: e.target.value })}
                className="px-2 py-1 border border-gray-600 rounded text-xs" />
              <input type="text" placeholder="Popis (matica...)" value={novaStandard.popis}
                onChange={e => setNovaStandard({ ...novaStandard, popis: e.target.value })}
                className="px-2 py-1 border border-gray-600 rounded text-xs md:col-span-2" />
              <input type="text" placeholder="Pevnosť (8.8...)" value={novaStandard.pevnost}
                onChange={e => setNovaStandard({ ...novaStandard, pevnost: e.target.value })}
                className="px-2 py-1 border border-gray-600 rounded text-xs" />
              <input type="text" placeholder="Povrch (ZN HV100)" value={novaStandard.povrchovaUprava}
                onChange={e => setNovaStandard({ ...novaStandard, povrchovaUprava: e.target.value })}
                className="px-2 py-1 border border-gray-600 rounded text-xs" />
              <input type="text" placeholder="Rozmer (M10)" value={novaStandard.priemer}
                onChange={e => setNovaStandard({ ...novaStandard, priemer: e.target.value })}
                className="px-2 py-1 border border-gray-600 rounded text-xs" />
              <div className="flex gap-1">
                <input type="number" placeholder="Ks" value={novaStandard.pocetKs}
                  onChange={e => setNovaStandard({ ...novaStandard, pocetKs: e.target.value })}
                  className="w-full px-2 py-1 border border-gray-600 rounded text-xs" />
                <button onClick={handlePridatStandard} className="bg-blue-600 text-white px-2 rounded text-xs hover:bg-blue-700"><Plus size={13} /></button>
              </div>
            </div>
          </div>

          {/* CHEMICKÉ KOTVY */}
          <div>
            <p className="text-xs font-semibold text-gray-400 uppercase mb-2">Chemické kotvy</p>
            {kotvy.length > 0 && (
              <div className="overflow-x-auto mb-2">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="text-left text-gray-500 uppercase">
                      <th className="px-2 py-1">Priemer tyče</th>
                      <th className="px-2 py-1">Dĺžka rezu (mm)</th>
                      <th className="px-2 py-1">Chémia</th>
                      <th className="px-2 py-1">Ks kotiev</th>
                      <th className="px-2 py-1"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-800">
                    {kotvy.map(k => (
                      <tr key={k.id}>
                        <td className="px-2 py-1.5 text-gray-100 font-medium">{k.priemer}</td>
                        <td className="px-2 py-1.5 text-gray-300">{k.dlzka_mm}</td>
                        <td className="px-2 py-1.5 text-gray-300">{k.chemia || '-'}</td>
                        <td className="px-2 py-1.5 text-gray-300">{k.pocet_ks}</td>
                        <td className="px-2 py-1.5">
                          <button onClick={() => handleVymazat(k.id)} className="text-gray-600 hover:text-red-500"><Trash2 size={13} /></button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <div className="grid md:grid-cols-5 gap-1.5 mb-3">
              <input type="text" placeholder="Priemer (M10)" value={novaKotva.priemer}
                onChange={e => setNovaKotva({ ...novaKotva, priemer: e.target.value })}
                className="px-2 py-1 border border-gray-600 rounded text-xs" />
              <input type="number" placeholder="Dĺžka rezu mm (150)" value={novaKotva.dlzkaMm}
                onChange={e => setNovaKotva({ ...novaKotva, dlzkaMm: e.target.value })}
                className="px-2 py-1 border border-gray-600 rounded text-xs" />
              <input type="text" placeholder="Chémia (typ)" value={novaKotva.chemia}
                onChange={e => setNovaKotva({ ...novaKotva, chemia: e.target.value })}
                className="px-2 py-1 border border-gray-600 rounded text-xs" />
              <div className="flex gap-1">
                <input type="number" placeholder="Ks kotiev" value={novaKotva.pocetKs}
                  onChange={e => setNovaKotva({ ...novaKotva, pocetKs: e.target.value })}
                  className="w-full px-2 py-1 border border-gray-600 rounded text-xs" />
                <button onClick={handlePridatKotvu} className="bg-blue-600 text-white px-2 rounded text-xs hover:bg-blue-700"><Plus size={13} /></button>
              </div>
            </div>

            {suhrnKotiev.length > 0 && (
              <div className="bg-gray-800 rounded-lg p-2.5 space-y-1">
                <p className="text-xs font-semibold text-gray-400 uppercase mb-1">Prepočet tyčí (1m tyč)</p>
                {suhrnKotiev.map(s => (
                  <p key={`${s.priemer}-${s.dlzkaMm}`} className="text-xs text-gray-300">
                    Tyč {s.priemer}: potrebné {s.pocetKotiev}ks kotiev × {s.dlzkaMm}mm → {s.ksNaTyc}ks/tyč →{' '}
                    <span className="font-medium text-gray-100">{s.pocetTyci} tyčí po 1m</span>
                    {s.chemie.length > 0 && <span className="text-gray-500"> · chémia: {s.chemie.join(', ')}</span>}
                  </p>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
