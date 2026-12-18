'use client'
import { useState, useEffect, useMemo } from 'react';
import { Plus, Trash2, ChevronDown, ChevronRight, Check } from 'lucide-react';
import { nacitajKroky, pridajKrok, aktualizujKrok, vymazKrok, kategoriaKroku, STAVY_PODLA_KATEGORIE, dovodBlokovania, aktualnyKrokEtapy } from '../../lib/api/kroky';
import { nacitajDodavatelovNaVyber, nacitajMaterialEtapy } from '../../lib/api/materialObjednavky';
import { nacitajKrokyEtapy, aktualizujPolia } from '../../lib/api/etapyKroky';
import { nacitajPlatneEtapy } from '../../lib/api/platne';
import { nacitajZoznamyEtapy } from '../../lib/api/spojovaciZoznamy';
import { nacitajProgresEtapy } from '../../lib/api/progres';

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
const DNI_NAZVY = ['Ne', 'Po', 'Ut', 'St', 'Št', 'Pi', 'So'];
function dennyNazov(d) {
  return DNI_NAZVY[d.getDay()];
}
function jeVikend(d) {
  const den = d.getDay();
  return den === 0 || den === 6;
}
function dniMedzi(od, don) {
  if (!od || !don) return null;
  return Math.round((new Date(don) - new Date(od)) / DAY);
}
function iso(d) {
  return d.toISOString().slice(0, 10);
}

const FARBA_STAVU = {
  planovane: 'bg-gray-700 text-gray-400',
  nezadane: 'bg-gray-700 text-gray-400',
  v_procese: 'bg-blue-900 text-blue-300',
  objednane: 'bg-blue-800 text-blue-200',
  pripravene: 'bg-teal-900 text-teal-300',
  hotovo: 'bg-green-900 text-green-300'
};

function StavTlacidlo({ krok, kroky, etapa, material, platne, onZmena }) {
  const kategoria = kategoriaKroku(krok.nazov);
  const zoznam = STAVY_PODLA_KATEGORIE[kategoria];
  const aktualnyIdx = Math.max(0, zoznam.findIndex(s => s.key === krok.stav));
  const aktualny = zoznam[aktualnyIdx];
  const dalsi = zoznam[(aktualnyIdx + 1) % zoznam.length];
  // cyklenie naspäť na prvý stav (z posledného) nikdy neblokujeme
  const jeNavratNaZaciatok = aktualnyIdx === zoznam.length - 1;
  const dovod = jeNavratNaZaciatok ? null : dovodBlokovania(krok, dalsi.key, kroky, etapa, material, platne);

  return (
    <button
      onClick={() => dovod ? alert('Čaká na: ' + dovod) : onZmena(krok.id, dalsi.key)}
      title={dovod ? `Čaká na: ${dovod}` : undefined}
      className={`text-xs font-medium px-2 py-0.5 rounded ${FARBA_STAVU[aktualny.key] || FARBA_STAVU.nezadane} ${dovod ? 'opacity-50 cursor-not-allowed' : ''}`}
    >
      {aktualny.label}{dovod ? ' 🔒' : ''}
    </button>
  );
}

function KalendarPriebehu({ kroky }) {
  const sDatumom = kroky.filter(k => k.planovany_od && kategoriaKroku(k.nazov) !== 'doprava');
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
              className={`text-center leading-tight ${iso(d) === dnesIso ? 'text-red-400 font-bold' : jeVikend(d) ? 'text-amber-400' : 'text-gray-500'}`}>
              <div className="text-[9px]">{dennyNazov(d)}</div>
              <div className="text-[10px]">{fmtKratko(d)}</div>
            </div>
          ))}
        </div>
        {/* riadky krokov */}
        <div className="space-y-1.5 relative">
          {dni.map((d, i) => jeVikend(d) && (
            <div key={`vikend-${i}`} className="absolute top-0 bottom-0 bg-amber-900/20"
              style={{ left: `${(i / pocetDni) * 100}%`, width: `${100 / pocetDni}%` }} />
          ))}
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

function RiadokSuhrn({ label, value }) {
  return (
    <span className="text-xs text-gray-400">{label}: <span className="text-gray-200 font-medium">{value}</span></span>
  );
}

function Odznak({ label, ok }) {
  return (
    <span className={`text-xs font-medium px-2 py-0.5 rounded flex items-center gap-1 ${ok ? 'bg-green-900 text-green-300' : 'bg-gray-700 text-gray-400'}`}>
      {ok && <Check size={11} />} {label}
    </span>
  );
}

const PORADIE_STAVU_MATERIALU = { chyba: 0, dopyt: 1, objednany: 2, dodany: 3 };

function MaterialSuhrn({ material }) {
  if (material.length === 0) return null;
  const vsetkyAspon = (min) => material.every(m => (PORADIE_STAVU_MATERIALU[m.stav] ?? 0) >= min);
  const najblizsiTermin = material
    .filter(m => m.stav === 'objednany' && m.termin_dodania)
    .sort((a, b) => new Date(a.termin_dodania) - new Date(b.termin_dodania))[0]?.termin_dodania;
  return (
    <span className="flex items-center gap-1.5 flex-wrap">
      <span className="text-xs text-gray-400">Materiál:</span>
      <Odznak label="Definovaný" ok={material.length > 0} />
      <Odznak label="Dopyt" ok={vsetkyAspon(1)} />
      <Odznak label="Objednaný" ok={vsetkyAspon(2)} />
      <Odznak label="Skladom" ok={vsetkyAspon(3)} />
      {najblizsiTermin && (
        <span className="text-xs text-gray-500">(očakávané dodanie {formatDatum(najblizsiTermin)})</span>
      )}
    </span>
  );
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

function PlatneSuhrn({ platne }) {
  if (platne.length === 0) return null;
  const pocty = platne.reduce((acc, p) => {
    const s = stavPlatne(p);
    acc[s] = (acc[s] || 0) + 1;
    return acc;
  }, {});
  return (
    <span className="flex items-center gap-1.5 flex-wrap">
      <span className="text-xs text-gray-400">Platne:</span>
      {Object.entries(pocty).map(([s, n]) => (
        <span key={s} className={`text-xs px-1.5 py-0.5 rounded ${STAVY_PLATNE[s].farba}`}>
          {STAVY_PLATNE[s].label}: {n}
        </span>
      ))}
    </span>
  );
}

function SuhrnVyroba({ etapa, material, platne, progres, onZmenaVtd }) {
  if (!etapa) return null;
  return (
    <div className="w-full flex flex-wrap items-center gap-3 mt-1 pt-2 border-t border-gray-800">
      <button
        onClick={() => onZmenaVtd(!etapa.vtd_schvalena)}
        className={`text-xs px-2 py-0.5 rounded ${etapa.vtd_schvalena ? 'bg-green-900 text-green-300' : 'bg-gray-700 text-gray-400'}`}
      >
        VTD {etapa.vtd_schvalena ? `schválená ${formatDatum(etapa.vtd_datum)}` : 'neschválená'}
      </button>
      <MaterialSuhrn material={material} />
      <PlatneSuhrn platne={platne} />
      <RiadokSuhrn label="Progres výroby" value={`${progres}%`} />
    </div>
  );
}

function SuhrnMontaz({ etapa, spojovaci, onZmenaVykresov, onZmenaSkladu }) {
  if (!etapa) return null;
  const potrebne = spojovaci.potrebne;
  const riadkov = potrebne ? potrebne.split('\n').filter(Boolean).length : 0;
  return (
    <div className="w-full flex flex-wrap items-center gap-3 mt-1 pt-2 border-t border-gray-800">
      <button
        onClick={() => onZmenaVykresov(!etapa.montazne_vykresy_pripravene)}
        className={`text-xs px-2 py-0.5 rounded ${etapa.montazne_vykresy_pripravene ? 'bg-green-900 text-green-300' : 'bg-gray-700 text-gray-400'}`}
      >
        Montážne výkresy {etapa.montazne_vykresy_pripravene ? 'pripravené' : 'nepripravené'}
      </button>
      <button
        onClick={() => onZmenaSkladu(!etapa.spojovaci_sklad)}
        className={`text-xs px-2 py-0.5 rounded ${etapa.spojovaci_sklad ? 'bg-green-900 text-green-300' : 'bg-gray-700 text-gray-400'}`}
      >
        Spojovací materiál {etapa.spojovaci_sklad ? 'na sklade' : 'nie je na sklade'}
      </button>
      {riadkov > 0 && <RiadokSuhrn label="Spojovací materiál" value={`${riadkov} položiek v zozname`} />}
      {spojovaci.objednanie && <RiadokSuhrn label="Objednanie SM" value="zadané" />}
    </div>
  );
}

export default function KrokyZakazky({ etapaId }) {
  const [kroky, setKroky] = useState([]);
  const [dodavatelia, setDodavatelia] = useState([]);
  const [etapaDetail, setEtapaDetail] = useState(null);
  const [material, setMaterial] = useState([]);
  const [platne, setPlatne] = useState([]);
  const [spojovaci, setSpojovaci] = useState({});
  const [progres, setProgres] = useState(0);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [novy, setNovy] = useState(PRAZDNY);
  const [rozbalene, setRozbalene] = useState(false);

  useEffect(() => { nacitaj(); }, [etapaId]);

  async function nacitaj() {
    setLoading(true);
    try {
      const [k, d, etapa, mat, plt, spj, prog] = await Promise.all([
        nacitajKroky(etapaId),
        nacitajDodavatelovNaVyber(),
        nacitajKrokyEtapy(etapaId),
        nacitajMaterialEtapy(etapaId),
        nacitajPlatneEtapy(etapaId),
        nacitajZoznamyEtapy(etapaId),
        nacitajProgresEtapy(etapaId)
      ]);
      setKroky(k);
      setDodavatelia(d);
      setEtapaDetail(etapa);
      setMaterial(mat);
      setPlatne(plt);
      setSpojovaci(spj);
      setProgres(prog);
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

  async function handleZmenaStavu(id, novyStav) {
    try {
      await aktualizujKrok(id, { stav: novyStav });
      await nacitaj();
    } catch (err) {
      alert('Chyba: ' + err.message);
    }
  }

  async function handleZmenaVykresov(hodnota) {
    try {
      await aktualizujPolia(etapaId, { montazne_vykresy_pripravene: hodnota });
      await nacitaj();
    } catch (err) {
      alert('Chyba: ' + err.message);
    }
  }

  async function handleZmenaSkladu(hodnota) {
    try {
      await aktualizujPolia(etapaId, { spojovaci_sklad: hodnota });
      await nacitaj();
    } catch (err) {
      alert('Chyba: ' + err.message);
    }
  }

  async function handleZmenaVtd(hodnota) {
    try {
      await aktualizujPolia(etapaId, { vtd_schvalena: hodnota, vtd_datum: hodnota ? new Date().toISOString().slice(0, 10) : null });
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
  const aktualny = aktualnyKrokEtapy(kroky);

  return (
    <div className="mt-4 pt-4 border-t">
      <div className="flex items-center justify-between mb-3">
        <button onClick={() => setRozbalene(v => !v)} className="flex items-center gap-2 text-left">
          {rozbalene ? <ChevronDown size={16} className="text-gray-400" /> : <ChevronRight size={16} className="text-gray-400" />}
          <h3 className="text-sm font-semibold text-gray-400 uppercase">Priebeh zákazky</h3>
          <div className="flex flex-wrap gap-1.5 ml-2">
            {!rozbalene && (
              aktualny ? (
                <span className="text-xs font-medium px-2 py-0.5 rounded bg-blue-900 text-blue-300">
                  {aktualny.nazov}: {aktualny.label}
                </span>
              ) : kroky.length > 0 ? (
                <span className="text-xs font-medium px-2 py-0.5 rounded bg-green-900 text-green-300">
                  Všetky kroky hotové
                </span>
              ) : (
                <span className="text-xs text-gray-600">žiadne kroky</span>
              )
            )}
          </div>
        </button>
        {rozbalene && (
          <button onClick={() => setShowForm(v => !v)} className="flex items-center gap-1 text-xs text-blue-400 hover:text-blue-300">
            <Plus size={14} /> Pridať krok
          </button>
        )}
      </div>

      {rozbalene && showForm && (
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

      {rozbalene && (kroky.length === 0 ? (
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
                  <StavTlacidlo krok={k} kroky={kroky} etapa={etapaDetail} material={material} platne={platne} onZmena={handleZmenaStavu} />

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

                  {kategoriaKroku(k.nazov) === 'dodavatel' && ['objednane', 'v_procese'].includes(k.stav) && k.planovany_do && (
                    <span className="text-xs text-gray-500">
                      očakávané ukončenie: <span className="text-gray-300">{formatDatum(k.planovany_do)}</span>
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

                  {/^v[ýy]roba$/i.test(k.nazov) && (
                    <SuhrnVyroba etapa={etapaDetail} material={material} platne={platne} progres={progres} onZmenaVtd={handleZmenaVtd} />
                  )}
                  {/^mont[áa][žz]$/i.test(k.nazov) && (
                    <SuhrnMontaz etapa={etapaDetail} spojovaci={spojovaci} onZmenaVykresov={handleZmenaVykresov} onZmenaSkladu={handleZmenaSkladu} />
                  )}
                </div>
              );
            })}
          </div>
        </>
      ))}
    </div>
  );
}
