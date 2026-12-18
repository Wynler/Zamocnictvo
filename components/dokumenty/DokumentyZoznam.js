'use client'
import { useState, useEffect, useRef } from 'react';
import { Upload, Trash2, FileText } from 'lucide-react';
import { nacitajDokumentyZakazky, nacitajDokumentyEtapy, nahrajDokument, vymazDokument, TYPY_DOKUMENTOV } from '../../lib/api/dokumenty';

function formatDatum(d) {
  if (!d) return '—';
  return new Date(d).toLocaleDateString('sk-SK');
}

export default function DokumentyZoznam({ zakazkaId, etapaId, typy }) {
  const [dokumenty, setDokumenty] = useState([]);
  const [loading, setLoading] = useState(true);
  const [nahravam, setNahravam] = useState(null);
  const inputRefy = useRef({});

  useEffect(() => { nacitaj(); }, [zakazkaId, etapaId]);

  async function nacitaj() {
    setLoading(true);
    try {
      const data = zakazkaId ? await nacitajDokumentyZakazky(zakazkaId) : await nacitajDokumentyEtapy(etapaId);
      setDokumenty(data);
    } catch (err) {
      alert('Chyba: ' + err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleVyberSuboru(typ, e) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.type !== 'application/pdf') { alert('Len PDF súbory.'); return; }
    setNahravam(typ);
    try {
      await nahrajDokument(file, { zakazkaId, etapaId, typ });
      await nacitaj();
    } catch (err) {
      alert('Chyba pri nahrávaní: ' + err.message);
    } finally {
      setNahravam(null);
      if (inputRefy.current[typ]) inputRefy.current[typ].value = '';
    }
  }

  async function handleVymazat(dokument) {
    if (!confirm(`Vymazať "${dokument.nazov}"?`)) return;
    try {
      await vymazDokument(dokument);
      await nacitaj();
    } catch (err) {
      alert('Chyba: ' + err.message);
    }
  }

  if (loading) return null;

  return (
    <div className="mt-4 pt-4 border-t">
      <h3 className="text-sm font-semibold text-gray-400 uppercase mb-3">Dokumenty</h3>
      <div className="space-y-3">
        {typy.map(typ => {
          const dokumentyTypu = dokumenty.filter(d => d.typ === typ);
          return (
            <div key={typ}>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-medium text-gray-300">{TYPY_DOKUMENTOV[typ]}</span>
                <label className="flex items-center gap-1 text-xs text-blue-400 hover:text-blue-300 cursor-pointer">
                  <Upload size={13} /> {nahravam === typ ? 'Nahrávam...' : 'Nahrať PDF'}
                  <input
                    ref={el => inputRefy.current[typ] = el}
                    type="file" accept="application/pdf" className="hidden"
                    disabled={!!nahravam}
                    onChange={e => handleVyberSuboru(typ, e)}
                  />
                </label>
              </div>
              {dokumentyTypu.length === 0 ? (
                <p className="text-xs text-gray-600">Žiadne súbory.</p>
              ) : (
                <div className="space-y-1">
                  {dokumentyTypu.map(d => (
                    <div key={d.id} className="flex items-center gap-2 bg-gray-900 rounded px-2.5 py-1.5">
                      <FileText size={14} className="text-gray-500 flex-shrink-0" />
                      <a href={d.url} target="_blank" rel="noopener noreferrer"
                        className="text-sm text-blue-400 hover:text-blue-300 truncate flex-1">
                        {d.nazov}
                      </a>
                      <span className="text-xs text-gray-600 flex-shrink-0">{formatDatum(d.created_at)}</span>
                      <button onClick={() => handleVymazat(d)} className="text-gray-600 hover:text-red-500 flex-shrink-0">
                        <Trash2 size={13} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
