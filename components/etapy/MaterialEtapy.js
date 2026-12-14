'use client'
import { useState, useEffect } from 'react';
import { Copy } from 'lucide-react';
import { nacitajMaterialEtapy, nastavStavMaterialu, vytvorTextDopytu } from '../../lib/api/materialObjednavky';

const STAVY = ['chyba', 'dopyt', 'objednany', 'dodany'];
const STAV_INFO = {
  chyba: { label: 'Chýba', farba: 'bg-red-900 text-red-300' },
  dopyt: { label: 'Dopyt', farba: 'bg-yellow-900 text-yellow-300' },
  objednany: { label: 'Objednaný', farba: 'bg-blue-900 text-blue-300' },
  dodany: { label: 'Dodaný', farba: 'bg-green-900 text-green-300' }
};

function formatDatum(d) {
  if (!d) return '—';
  return new Date(d).toLocaleDateString('sk-SK');
}

export default function MaterialEtapy({ etapaId }) {
  const [material, setMaterial] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { nacitaj(); }, [etapaId]);

  async function nacitaj() {
    setLoading(true);
    try {
      setMaterial(await nacitajMaterialEtapy(etapaId));
    } catch (err) {
      alert('Chyba: ' + err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleZmenStav(m) {
    const dalsi = STAVY[(STAVY.indexOf(m.stav) + 1) % STAVY.length];
    try {
      await nastavStavMaterialu(m.id, dalsi);
      await nacitaj();
    } catch (err) {
      alert('Chyba: ' + err.message);
    }
  }

  async function handleKopirovatDopyt() {
    const otvorene = material.filter(m => m.stav !== 'dodany');
    if (otvorene.length === 0) { alert('Žiadne otvorené položky na dopyt.'); return; }
    try {
      await navigator.clipboard.writeText(vytvorTextDopytu(otvorene));
      alert('Skopírované do schránky.');
    } catch (err) {
      alert('Chyba pri kopírovaní: ' + err.message);
    }
  }

  if (loading || material.length === 0) return null;

  const sucty = material.reduce((acc, m) => {
    acc[m.stav] = (acc[m.stav] || 0) + 1;
    return acc;
  }, {});

  return (
    <div className="mt-4 pt-4 border-t">
      <div className="flex items-center justify-between mb-2">
        <h3 className="text-sm font-semibold text-gray-400 uppercase">Materiál na objednanie</h3>
        <button onClick={handleKopirovatDopyt} className="flex items-center gap-1 text-xs text-gray-300 hover:text-gray-100">
          <Copy size={14} /> Kopírovať dopyt
        </button>
      </div>

      <div className="flex flex-wrap gap-2 mb-3">
        {STAVY.map(k => (
          <span key={k} className={`text-xs font-medium px-2.5 py-1 rounded ${STAV_INFO[k].farba}`}>
            {STAV_INFO[k].label}: {sucty[k] || 0}
          </span>
        ))}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs text-gray-400 uppercase">
              <th className="px-2 py-1.5">Profil</th>
              <th className="px-2 py-1.5">Akosť</th>
              <th className="px-2 py-1.5">Množstvo</th>
              <th className="px-2 py-1.5">Hmotnosť kg</th>
              <th className="px-2 py-1.5">Poznámka</th>
              <th className="px-2 py-1.5">Dodávateľ</th>
              <th className="px-2 py-1.5">Termín dodania</th>
              <th className="px-2 py-1.5">Stav</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-800">
            {material.map(m => (
              <tr key={m.id}>
                <td className="px-2 py-2 font-medium text-gray-100">{m.profil}</td>
                <td className="px-2 py-2 text-gray-300">{m.akost || '-'}</td>
                <td className="px-2 py-2 text-gray-300">{m.mnozstvo || '-'}</td>
                <td className="px-2 py-2 text-gray-300">{m.hmotnost || '-'}</td>
                <td className="px-2 py-2 text-gray-400">{m.poznamka || '-'}</td>
                <td className="px-2 py-2 text-gray-400">{m.dodavatelNazov || '-'}</td>
                <td className="px-2 py-2 text-gray-400">{formatDatum(m.termin_dodania)}</td>
                <td className="px-2 py-2">
                  <button onClick={() => handleZmenStav(m)}
                    className={`text-xs font-medium px-2 py-1 rounded ${STAV_INFO[m.stav]?.farba || ''}`}>
                    {STAV_INFO[m.stav]?.label || m.stav}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
