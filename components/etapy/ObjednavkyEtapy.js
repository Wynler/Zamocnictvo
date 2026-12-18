'use client'
import { useState, useEffect, useRef } from 'react';
import { ChevronDown, ChevronRight, Upload, FileText, Trash2 } from 'lucide-react';
import { nacitajObjednavkyEtapy, nastavStavObjednavky, STAVY_OBJEDNAVKY, STAV_INFO } from '../../lib/api/objednavky';
import { nacitajDokumentyObjednavky, nahrajDokument, vymazDokument } from '../../lib/api/dokumenty';

function formatDatum(d) {
  if (!d) return '—';
  return new Date(d).toLocaleDateString('sk-SK');
}

function PrilohyObjednavky({ objednavka, etapaId }) {
  const [dokumenty, setDokumenty] = useState([]);
  const [nahravam, setNahravam] = useState(false);
  const inputRef = useRef(null);

  useEffect(() => { nacitaj(); }, [objednavka.id]);

  async function nacitaj() {
    try {
      setDokumenty(await nacitajDokumentyObjednavky(objednavka.id));
    } catch (err) {
      alert('Chyba: ' + err.message);
    }
  }

  async function handleVyber(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.type !== 'application/pdf') { alert('Len PDF súbory.'); return; }
    setNahravam(true);
    try {
      await nahrajDokument(file, { etapaId, objednavkaId: objednavka.id, typ: 'objednavka' });
      await nacitaj();
    } catch (err) {
      alert('Chyba pri nahrávaní: ' + err.message);
    } finally {
      setNahravam(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  }

  async function handleVymazat(d) {
    if (!confirm(`Vymazať "${d.nazov}"?`)) return;
    try {
      await vymazDokument(d);
      await nacitaj();
    } catch (err) {
      alert('Chyba: ' + err.message);
    }
  }

  return (
    <div className="w-full flex flex-wrap items-center gap-2 mt-1">
      {dokumenty.map(d => (
        <span key={d.id} className="flex items-center gap-1 bg-gray-800 rounded px-2 py-0.5">
          <FileText size={12} className="text-gray-500" />
          <a href={d.url} target="_blank" rel="noopener noreferrer" className="text-xs text-blue-400 hover:text-blue-300">
            {d.nazov}
          </a>
          <button onClick={() => handleVymazat(d)} className="text-gray-600 hover:text-red-500">
            <Trash2 size={11} />
          </button>
        </span>
      ))}
      <label className="flex items-center gap-1 text-xs text-gray-500 hover:text-gray-300 cursor-pointer">
        <Upload size={12} /> {nahravam ? 'Nahrávam...' : 'Priložiť PDF'}
        <input ref={inputRef} type="file" accept="application/pdf" className="hidden" disabled={nahravam} onChange={handleVyber} />
      </label>
    </div>
  );
}

export default function ObjednavkyEtapy({ etapaId }) {
  const [objednavky, setObjednavky] = useState([]);
  const [loading, setLoading] = useState(true);
  const [rozbalene, setRozbalene] = useState(false);

  useEffect(() => { nacitaj(); }, [etapaId]);

  async function nacitaj() {
    setLoading(true);
    try {
      setObjednavky(await nacitajObjednavkyEtapy(etapaId));
    } catch (err) {
      alert('Chyba: ' + err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleZmenaStavu(o) {
    const dalsi = STAVY_OBJEDNAVKY[(STAVY_OBJEDNAVKY.indexOf(o.stav) + 1) % STAVY_OBJEDNAVKY.length];
    try {
      await nastavStavObjednavky(o.id, dalsi);
      await nacitaj();
    } catch (err) {
      alert('Chyba: ' + err.message);
    }
  }

  if (loading || objednavky.length === 0) return null;

  const pocty = objednavky.reduce((acc, o) => { acc[o.stav] = (acc[o.stav] || 0) + 1; return acc; }, {});

  return (
    <div className="mt-4 pt-4 border-t">
      <button onClick={() => setRozbalene(v => !v)} className="flex items-center gap-2 mb-2 text-left">
        {rozbalene ? <ChevronDown size={16} className="text-gray-400" /> : <ChevronRight size={16} className="text-gray-400" />}
        <h3 className="text-sm font-semibold text-gray-400 uppercase">Objednávky</h3>
        <div className="flex flex-wrap gap-1.5 ml-2">
          {STAVY_OBJEDNAVKY.filter(s => pocty[s]).map(s => (
            <span key={s} className={`text-xs px-1.5 py-0.5 rounded ${STAV_INFO[s].farba}`}>
              {STAV_INFO[s].label}: {pocty[s]}
            </span>
          ))}
        </div>
      </button>

      {rozbalene && (
        <div className="space-y-2">
          {objednavky.map(o => (
            <div key={o.id} className="bg-gray-900 rounded-lg p-3 flex flex-wrap items-center gap-3">
              <span className="font-medium text-gray-100">{o.popis}</span>
              <button onClick={() => handleZmenaStavu(o)}
                className={`text-xs font-medium px-2 py-0.5 rounded ${STAV_INFO[o.stav].farba}`}>
                {STAV_INFO[o.stav].label}
              </button>
              <span className="text-xs text-gray-400">
                {o.dodavatelNazov ? `Dodávateľ: ${o.dodavatelNazov}` : ''}
              </span>
              {o.termin_dodania && (
                <span className="text-xs text-gray-400">Termín: {formatDatum(o.termin_dodania)}</span>
              )}
              {o.poznamka && <p className="text-xs text-gray-500 w-full">{o.poznamka}</p>}
              <PrilohyObjednavky objednavka={o} etapaId={etapaId} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
