'use client'
import { useState, useEffect } from 'react';
import { Plus, Trash2, ChevronDown, ChevronRight } from 'lucide-react';
import { nacitajKroky, pridajKrok, aktualizujKrok, vymazKrok } from '../../lib/api/kroky';
import { nacitajDodavatelovNaVyber } from '../../lib/api/materialObjednavky';
import { nacitajKrokyEtapy, aktualizujPolia } from '../../lib/api/etapyKroky';
import { nacitajMaterialEtapy } from '../../lib/api/materialObjednavky';
import { nacitajPlatneEtapy } from '../../lib/api/platne';
import { nacitajProgresEtapy } from '../../lib/api/progres';

const STAVY = {
  planovane: { label: 'Plánované', farba: 'bg-gray-700 text-gray-300' },
  prebieha: { label: 'Prebieha', farba: 'bg-blue-900 text-blue-300' },
  hotovo: { label: 'Hotovo', farba: 'bg-green-900 text-green-300' }
};

const PREDVOLENE_NAZVY = ['Výroba', 'Zinkovňa', 'Lakovňa', 'Montáž', 'Doprava', 'Iné'];
const MATERIAL_STAVY = { chyba: 'Chýba', dopyt: 'Dopyt', objednany: 'Objednaný', dodany: 'Dodaný' };

const PRAZDNY = { nazov: 'Výroba', dodavatelId: '', pocetLudi: '', planovanyOd: '', planovanyDo: '', stav: 'planovane' };

function formatDatum(d) {
  if (!d) return '—';
  return new Date(d).toLocaleDateString('sk-SK');
}

function dniMedzi(od, don) {
  if (!od || !don) return null;
  const a = new Date(od), b = new Date(don);
  return Math.round((b - a) / 86400000);
}

function RozsirenyDetailVyroba({ etapaData, onZmenVtd }) {
  const [material, setMaterial] = useState(null);
  const [platne, setPlatne] = useState(null);
  const [progres, setProgres] = useState(null);
  const [rozbalene, setRozbalene] = useState(false);

  useEffect(() => {
    if (!rozbalene) return;
    (async () => {
      try {
        const [m, p, pr] = await Promise.all([
          nacitajMaterialEtapy(etapaData.etapaId),
          nacitajPlatneEtapy(etapaData.etapaId),
          nacitajProgresEtapy(etapaData.etapaId)
        ]);
        setMaterial(m);
        setPlatne(p);
        setProgres(pr);
      } catch (e) { /* ignore */ }
    })();
  }, [rozbalene, etapaData.etapaId]);

  const materialSucty = material ? material.reduce((acc, m) => { acc[m.stav] = (acc[m.stav] || 0) + 1; return acc; }, {}) : null;
  const platneHotove = platne ? platne.filter(p => p.spravene).length : null;
  const platneSpolu = platne ? platne.length : null;

  return (
    <div className="mt-2">
      <button onClick={() => setRozbalene(v => !v)} className="flex items-center gap-1 text-xs text-gray-400 hover:text-gray-200">
        {rozbalene ? <ChevronDown size={12} /> : <ChevronRight size={12} />} Detail výroby
      </button>
      {rozbalene && (
        <div className="mt-2 bg-gray-800 rounded-lg p-2.5 space-y-2 text-xs">
          <label className="flex items-center gap-2 text-gray-200">
            <input type="checkbox" checked={!!etapaData.vtd_schvalena} onChange={e => onZmenVtd('vtd_schvalena', e.target.checked)} />
            VTD odsúhlasená {etapaData.vtd_datum && `(${formatDatum(etapaData.vtd_datum)})`}
          </label>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-gray-400">Materiál:</span>
            {material === null ? <span className="text-gray-500">...</span> : material.length === 0 ? (
              <span className="text-gray-500">žiadne položky</span>
            ) : Object.entries(MATERIAL_STAVY).map(([k, label]) => (
              <span key={k} className="bg-gray-700 text-gray-300 px-1.5 py-0.5 rounded">{label}: {materialSucty[k] || 0}</span>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <span className="text-gray-400">Platne:</span>
            {platne === null ? <span className="text-gray-500">...</span> : (
              <span className="bg-gray-700 text-gray-300 px-1.5 py-0.5 rounded">{platneHotove}/{platneSpolu} hotové</span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <span className="text-gray-400">Stav výroby:</span>
            <span className="bg-blue-900 text-blue-300 px-1.5 py-0.5 rounded font-medium">{progres === null ? '...' : `${progres}%`}</span>
          </div>
        </div>
      )}
    </div>
  );
}

function RozsirenyDetailMontaz({ etapaData, onZmen }) {
  const [rozbalene, setRozbalene] = useState(false);

  return (
    <div className="mt-2">
      <button onClick={() => setRozbalene(v => !v)} className="flex items-center gap-1 text-xs text-gray-400 hover:text-gray-200">
        {rozbalene ? <ChevronDown size={12} /> : <ChevronRight size={12} />} Detail montáže
      </button>
      {rozbalene && (
        <div className="mt-2 bg-gray-800 rounded-lg p-2.5 space-y-2 text-xs">
          <label className="flex items-center gap-2 text-gray-200">
            <input type="checkbox" checked={!!etapaData.montazne_vykresy_pripravene}
              onChange={e => onZmen('montazne_vykresy_pripravene', e.target.checked)} />
            Montážne výkresy pripravené
          </label>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-gray-400">Spojovací materiál:</span>
            <span className={`px-1.5 py-0.5 rounded ${etapaData.spojovaci_definovany ? 'bg-green-900 text-green-300' : 'bg-gray-700 text-gray-400'}`}>Definovaný</span>
            <span className={`px-1.5 py-0.5 rounded ${etapaData.spojovaci_dopyt ? 'bg-green-900 text-green-300' : 'bg-gray-700 text-gray-400'}`}>Dopyt</span>
            <span className={`px-1.5 py-0.5 rounded ${etapaData.spojovaci_objednany ? 'bg-green-900 text-green-300' : 'bg-gray-700 text-gray-400'}`}>Objednaný</span>
            <span className={`px-1.5 py-0.5 rounded ${etapaData.spojovaci_sklad ? 'bg-green-900 text-green-300' : 'bg-gray-700 text-gray-400'}`}>Sklad</span>
          </div>
          <p className="text-gray-500">(Celý detail nižšie v sekcii "Spojovací materiál")</p>
        </div>
      )}
    </div>
  );
}

export default function KrokyZakazky({ etapaId }) {
  const [kroky, setKroky] = useState([]);
  const [dodavatelia, setDodavatelia] = useState([]);
  const [etapaData, setEtapaData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [novy, setNovy] = useState(PRAZDNY);

  useEffect(() => { nacitaj(); }, [etapaId]);

  async function nacitaj() {
    setLoading(true);
    try {
      const [k, d, e] = await Promise.all([nacitajKroky(etapaId), nacitajDodavatelovNaVyber(), nacitajKrokyEtapy(etapaId)]);
      setKroky(k);
      setDodavatelia(d);
      setEtapaData(e);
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

  async function handleZmenEtapaPole(pole, hodnota) {
    try {
      await aktualizujPolia(etapaId, { [pole]: hodnota });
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

  // Vodopád — dní do ďalšieho kroku (podľa planovany_od, zoradené podľa poradia)
  const sPlanom = kroky.filter(k => k.planovany_od);
  const maxDni = Math.max(1, ...sPlanom.map((k, i) => {
    const dalsi = sPlanom[i + 1];
    const koniec = k.planovany_do || dalsi?.planovany_od;
    return koniec ? (dniMedzi(k.planovany_od, koniec) || 1) : 1;
  }));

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
          {kroky.map((k, i) => {
            const dalsi = sPlanom[sPlanom.findIndex(x => x.id === k.id) + 1];
            const koniec = k.planovany_do || dalsi?.planovany_od;
            const pocetDni = k.planovany_od && koniec ? dniMedzi(k.planovany_od, koniec) : null;
            const sirkaPct = pocetDni ? Math.max(4, Math.min(100, (pocetDni / maxDni) * 100)) : null;

            return (
              <div key={k.id} className="bg-gray-900 rounded-lg p-3">
                <div className="flex flex-wrap items-center gap-3">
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

                {k.poznamka && <p className="text-xs text-gray-500 mt-1.5">{k.poznamka}</p>}

                {/* VODOPÁD — vizuálny pruh počtu dní */}
                {sirkaPct !== null && (
                  <div className="mt-2 flex items-center gap-2">
                    <div className="h-2 bg-blue-700 rounded" style={{ width: `${sirkaPct}%`, minWidth: 20 }} />
                    <span className="text-xs text-gray-500">{pocetDni} {pocetDni === 1 ? 'deň' : pocetDni < 5 ? 'dni' : 'dní'} do ďalšieho kroku</span>
                  </div>
                )}

                {k.nazov === 'Výroba' && etapaData && (
                  <RozsirenyDetailVyroba etapaData={{ ...etapaData, etapaId }} onZmenVtd={handleZmenEtapaPole} />
                )}
                {k.nazov === 'Montáž' && etapaData && (
                  <RozsirenyDetailMontaz etapaData={etapaData} onZmen={handleZmenEtapaPole} />
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
