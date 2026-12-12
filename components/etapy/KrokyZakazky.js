'use client'
import { useState, useEffect, useMemo } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { nacitajKroky, pridajKrok, aktualizujKrok, vymazKrok } from '../../lib/api/kroky';
import { nacitajDodavatelovNaVyber } from '../../lib/api/materialObjednavky';

const PREDVOLENE_NAZVY = ['Výroba', 'Zinkovňa', 'Lakovňa', 'Montáž', 'Doprava', 'Iné'];
const PRAZDNY = { nazov: 'Výroba', dodavatelId: '', pocetLudi: '', planovanyOd: '', planovanyDo: '', stav: 'planovane' };
const DAY = 86400000;

function formatDatum(d) {
  if (!d) return '—';
  return new Date(d).toLocaleDateString('sk-SK');
}
function fmtKratko(d) {
  const x = new Date(d);
  return `${x.getDate()}.${x.getMonth() + 1}.`;
}
function dniMedzi(od, don) {
  if (!od || !don) return null;
  return Math.round((new Date(don) - new Date(od)) / DAY);
}
function iso(d) {
  return d.toISOString().slice(0, 10);
}

function KalendarPriebehu({ kroky }) {
  const sDatumom = kroky.filter(k => k.planovany_od);
  if (sDatumom.length === 0) return null;

  const vsetkyDatumy = sDatumom.flatMap(k => [k.planovany_od, k.planovany_do].filter(Boolean));
  const min = new Date(Math.min(...vsetkyDatumy.map(d => new Date(d))) - DAY);
  const max = new Date(Math.max(...vsetkyDatumy.map(d => new Date(d))) + DAY);
  const pocetDni = Math.max(1, Math.round((max - min) / DAY) + 1);
  const dni = Array.from({ length: pocetDni }, (_, i) => new Date(min.getTime() + i * DAY));
  const dnesIso = iso(new Date());

  function pozicia(datum) {
    return ((new Date(datum) - min) / DAY) / pocetDni * 100;
  }

  const FARBY = ['bg-blue-600', 'bg-purple-600', 'bg-orange-600', 'bg-teal-600', 'bg-pink-600', 'bg-amber-600'];

  return (
    <div className="bg-gray-900 rounded-lg p-3 mb-3 overflow-x-auto">
      <div style={{ minWidth: pocetDni * 36 }}>
        {/* dni */}
        <div className="flex border-b border-gray-700 pb-1 mb-2">
          {dni.map((d, i) => (
            <div key={i} style={{ width: `${100 / pocetDni}%` }}
              className={`text-center text-[10px] ${iso(d) === dnesIso ? 'text-red-400 font-bold' : 'text-gray-500'}`}>
              {fmtKratko(d)}
            </div>
          ))}
        </div>
        {/* riadky krokov */}
        <div className="space-y-1.5 relative">
          {dni.map((d, i) => iso(d) === dnesIso && (
            <div key={i} className="absolute top-0 bottom-0 w-px bg-red-500"
              style={{ left: `${(i / pocetDni) * 100}%` }} />
          ))}
          {sDatumom.map((k, idx) => {
            const dalsi = sDatumom[idx + 1];
            const koniec = k.planovany_do || dalsi?.planovany_od || k.planovany_od;
            const startP = pozicia(k.planovany_od);
            const koniecP = pozicia(koniec) + (1 / pocetDni) * 100;
            return (
              <div key={k.id} className="relative h-5">
                <div
                  className={`absolute h-5 rounded text-[10px] text-white flex items-center px-1.5 whitespace-nowrap overflow-hidden ${FARBY[idx % FARBY.length]}`}
                  style={{ left: `${startP}%`, width: `${Math.max(koniecP - startP, 3)}%` }}
                  title={`${k.nazov}: ${formatDatum(k.planovany_od)} – ${formatDatum(koniec)}`}
                >
                  {k.nazov}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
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

  async function handleZmenaZadane(id, hodnota) {
    try {
      await aktualizujKrok(id, { zadane: hodnota });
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

  const sPlanom = kroky.filter(k => k.planovany_od);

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
            <option value="">My (vlastná práca/doprava)</option>
            {dodavatelia.map(d => <option key={d.id} value={d.id}>{d.nazov}</option>)}
          </select>
          <input type="number" placeholder="Počet ľudí" value={novy.pocetLudi}
            onChange={e => setNovy({ ...novy, pocetLudi: e.target.value })}
            className="px-2 py-1.5 border border-gray-600 rounded text-sm" />
          <input type="date" value={novy.planovanyOd} title="Dátum začiatku"
            onChange={e => setNovy({ ...novy, planovanyOd: e.target.value })}
            className="px-2 py-1.5 border border-gray-600 rounded text-sm" />
          <input type="date" value={novy.planovanyDo} title="Dátum konca (nepovinné)"
            onChange={e => setNovy({ ...novy, planovanyDo: e.target.value })}
            className="px-2 py-1.5 border border-gray-600 rounded text-sm" />
          <button onClick={handlePridat} className="bg-blue-600 text-white px-3 py-1.5 rounded text-sm hover:bg-blue-700">Pridať</button>
        </div>
      )}

      {kroky.length === 0 ? (
        <p className="text-sm text-gray-500">Zatiaľ žiadne kroky — povedz mi cez chat, čo sa tejto zákazky týka (výroba, zinkovňa, lakovňa, doprava, montáž...).</p>
      ) : (
        <>
          <KalendarPriebehu kroky={kroky} />

          <div className="space-y-2">
            {kroky.map((k) => {
              const idx = sPlanom.findIndex(x => x.id === k.id);
              const dalsi = idx >= 0 ? sPlanom[idx + 1] : null;
              const koniec = k.planovany_do || dalsi?.planovany_od;
              const pocetDni = k.planovany_od && koniec ? dniMedzi(k.planovany_od, koniec) : null;

              return (
                <div key={k.id} className="bg-gray-900 rounded-lg p-3 flex flex-wrap items-center gap-3">
                  <span className="font-medium text-gray-100">{k.nazov}</span>
                  <button onClick={() => handleZmenaZadane(k.id, !k.zadane)}
                    className={`text-xs font-medium px-2 py-0.5 rounded ${k.zadane ? 'bg-green-900 text-green-300' : 'bg-gray-700 text-gray-400'}`}>
                    {k.zadane ? '✓ Zadané/Objednané' : 'Nezadané'}
                  </button>

                  <span className="text-xs text-gray-400">
                    {k.dodavatelNazov ? `Dodávateľ: ${k.dodavatelNazov}` : 'My'}
                  </span>

                  {k.pocet_ludi && <span className="text-xs text-gray-400">{k.pocet_ludi} ľudia</span>}

                  <span className="text-xs text-gray-400">
                    Začiatok: <span className="text-gray-200 font-medium">{formatDatum(k.planovany_od)}</span>
                  </span>

                  {pocetDni !== null && (
                    <span className="text-xs text-gray-500">
                      ({pocetDni} {pocetDni === 1 ? 'deň' : pocetDni < 5 ? 'dni' : 'dní'} do ďalšieho kroku)
                    </span>
                  )}

                  {k.skutocny_datum && (
                    <span className="text-xs bg-green-900 text-green-300 px-2 py-0.5 rounded ml-auto">
                      Hotovo {formatDatum(k.skutocny_datum)}
                    </span>
                  )}

                  <button onClick={() => handleVymazat(k.id)} className="text-gray-600 hover:text-red-500">
                    <Trash2 size={14} />
                  </button>

                  {k.poznamka && <p className="text-xs text-gray-500 w-full">{k.poznamka}</p>}
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
