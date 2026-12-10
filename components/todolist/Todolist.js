'use client'
import { useState, useEffect, useMemo } from 'react';
import { ArrowLeft, Plus, Trash2, Check, X, Pencil } from 'lucide-react';
import { nacitajUlohy, pridajUlohu, aktualizujUlohu, prepniStavUlohy, vymazUlohu } from '../../lib/api/todolist';

const KATEGORIE = {
  zakazka: 'Zákazka',
  nakup: 'Nákup',
  dopyt_material: 'Dopyt na materiál',
  specialna: 'Špeciálna úloha',
  ine: 'Iné'
};

const PRIORITY = {
  vysoka: { label: 'Vysoká', farba: 'bg-red-900 text-red-300 border-red-800' },
  stredna: { label: 'Stredná', farba: 'bg-yellow-900 text-yellow-300 border-yellow-800' },
  nizka: { label: 'Nízka', farba: 'bg-gray-700 text-gray-300 border-gray-700' }
};

const TERMIN_FILTRE = {
  vsetky: 'Všetky',
  po_termine: 'Po termíne',
  tento_tyzden: 'Tento týždeň',
  bez_terminu: 'Bez termínu'
};

function formatDatum(d) {
  if (!d) return '—';
  return new Date(d).toLocaleDateString('sk-SK');
}

function jeTentoTyzden(datumStr) {
  const d = new Date(datumStr);
  const dnes = new Date();
  dnes.setHours(0, 0, 0, 0);
  const koniecTyzdna = new Date(dnes);
  koniecTyzdna.setDate(dnes.getDate() + (7 - dnes.getDay()));
  return d >= dnes && d <= koniecTyzdna;
}

export default function Todolist({ onSpat }) {
  const [ulohy, setUlohy] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showHotove, setShowHotove] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [novaUloha, setNovaUloha] = useState({
    nazov: '', kategoria: 'ine', termin: '', priorita: 'stredna',
    zavisiNaInom: false, zavislostPopis: ''
  });
  const [editId, setEditId] = useState(null);
  const [editForm, setEditForm] = useState(null);

  // FILTRE
  const [filterZakazka, setFilterZakazka] = useState('vsetky');
  const [filterTag, setFilterTag] = useState('vsetky');
  const [filterKategoria, setFilterKategoria] = useState('vsetky');
  const [filterPriorita, setFilterPriorita] = useState('vsetky');
  const [filterTermin, setFilterTermin] = useState('vsetky');

  useEffect(() => { nacitaj(); }, []);

  async function nacitaj() {
    setLoading(true);
    try {
      setUlohy(await nacitajUlohy());
    } catch (err) {
      alert('Chyba: ' + err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handlePridat() {
    if (!novaUloha.nazov.trim()) return;
    try {
      await pridajUlohu(novaUloha);
      setNovaUloha({ nazov: '', kategoria: 'ine', termin: '', priorita: 'stredna', zavisiNaInom: false, zavislostPopis: '' });
      setShowForm(false);
      await nacitaj();
    } catch (err) {
      alert('Chyba: ' + err.message);
    }
  }

  async function handlePrepni(uloha) {
    try {
      await prepniStavUlohy(uloha.id, uloha.stav === 'hotovo' ? 'otvorene' : 'hotovo');
      await nacitaj();
    } catch (err) {
      alert('Chyba: ' + err.message);
    }
  }

  async function handleVymazat(id) {
    if (!confirm('Vymazať úlohu?')) return;
    try {
      await vymazUlohu(id);
      await nacitaj();
    } catch (err) {
      alert('Chyba: ' + err.message);
    }
  }

  function zacniEditovat(u) {
    setEditId(u.id);
    setEditForm({
      nazov: u.nazov || '', popis: u.popis || '', kategoria: u.kategoria || 'ine',
      termin: u.termin || '', priorita: u.priorita || 'stredna',
      zavisiNaInom: !!u.zavisi_na_inom, zavislostPopis: u.zavislost_popis || '',
      zakazkaId: u.zakazka_id || null, tag: u.tag || null, stav: u.stav
    });
  }

  async function handleUlozitEditaciu() {
    if (!editForm.nazov.trim()) return;
    try {
      await aktualizujUlohu(editId, editForm);
      setEditId(null);
      setEditForm(null);
      await nacitaj();
    } catch (err) {
      alert('Chyba: ' + err.message);
    }
  }

  // Zoznam zákaziek, ktoré sa dajú vybrať vo filtri (len tie, čo sa reálne vyskytujú v úlohách)
  const zakazkyNaVyber = useMemo(() => {
    const mapa = new Map();
    for (const u of ulohy) {
      if (u.zakazka_id && u.zakazkaNazov) mapa.set(u.zakazka_id, u.zakazkaNazov);
    }
    return Array.from(mapa.entries()).map(([id, nazov]) => ({ id, nazov }));
  }, [ulohy]);

  // Tagy (projekty) dostupné pre aktuálne vybranú zákazku
  const tagyNaVyber = useMemo(() => {
    if (filterZakazka === 'vsetky') return [];
    const set = new Set();
    for (const u of ulohy) {
      if (String(u.zakazka_id) === String(filterZakazka) && u.tag) set.add(u.tag);
    }
    return Array.from(set);
  }, [ulohy, filterZakazka]);

  function handleZmenZakazku(hodnota) {
    setFilterZakazka(hodnota);
    setFilterTag('vsetky');
  }

  const zoradene = ulohy
    .filter(u => showHotove || u.stav !== 'hotovo')
    .filter(u => filterZakazka === 'vsetky' || String(u.zakazka_id) === String(filterZakazka))
    .filter(u => filterTag === 'vsetky' || u.tag === filterTag)
    .filter(u => filterKategoria === 'vsetky' || u.kategoria === filterKategoria)
    .filter(u => filterPriorita === 'vsetky' || u.priorita === filterPriorita)
    .filter(u => {
      if (filterTermin === 'vsetky') return true;
      if (filterTermin === 'bez_terminu') return !u.termin;
      if (!u.termin) return false;
      const dnesIso = new Date().toISOString().slice(0, 10);
      if (filterTermin === 'po_termine') return u.termin < dnesIso;
      if (filterTermin === 'tento_tyzden') return jeTentoTyzden(u.termin);
      return true;
    })
    .sort((a, b) => {
      if (a.stav !== b.stav) return a.stav === 'hotovo' ? 1 : -1;
      const poradiePriority = { vysoka: 0, stredna: 1, nizka: 2 };
      const pa = poradiePriority[a.priorita] ?? 1;
      const pb = poradiePriority[b.priorita] ?? 1;
      if (pa !== pb) return pa - pb;
      if (!a.termin) return 1;
      if (!b.termin) return -1;
      return a.termin.localeCompare(b.termin);
    });

  const selectTrieda = "px-2.5 py-1.5 border border-gray-600 rounded-lg text-xs bg-gray-800 text-gray-200";

  return (
    <div className="min-h-screen bg-gray-900 p-6">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-4">
            <button onClick={onSpat} className="flex items-center gap-2 text-blue-400 hover:text-blue-300">
              <ArrowLeft size={20} /> Späť
            </button>
            <h1 className="text-2xl font-bold text-gray-100">Todolist</h1>
          </div>
          <button onClick={() => setShowForm(v => !v)}
            className="flex items-center gap-2 bg-blue-600 text-white px-3 py-2 rounded-lg hover:bg-blue-700 text-sm">
            {showForm ? <X size={16} /> : <Plus size={16} />} {showForm ? 'Zrušiť' : 'Nová úloha'}
          </button>
        </div>

        {/* FILTRE */}
        <div className="flex flex-wrap items-center gap-2 mb-4">
          <select value={filterZakazka} onChange={e => handleZmenZakazku(e.target.value)} className={selectTrieda}>
            <option value="vsetky">Všetky zákazky</option>
            {zakazkyNaVyber.map(z => <option key={z.id} value={z.id}>{z.nazov}</option>)}
          </select>
          {tagyNaVyber.length > 0 && (
            <select value={filterTag} onChange={e => setFilterTag(e.target.value)} className={selectTrieda}>
              <option value="vsetky">Všetky projekty</option>
              {tagyNaVyber.map(t => <option key={t} value={t}>{t}</option>)}
            </select>
          )}
          <select value={filterKategoria} onChange={e => setFilterKategoria(e.target.value)} className={selectTrieda}>
            <option value="vsetky">Všetky kategórie</option>
            {Object.entries(KATEGORIE).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </select>
          <select value={filterPriorita} onChange={e => setFilterPriorita(e.target.value)} className={selectTrieda}>
            <option value="vsetky">Všetky priority</option>
            {Object.entries(PRIORITY).map(([k, { label }]) => <option key={k} value={k}>{label}</option>)}
          </select>
          <select value={filterTermin} onChange={e => setFilterTermin(e.target.value)} className={selectTrieda}>
            {Object.entries(TERMIN_FILTRE).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </select>
          <label className="flex items-center gap-1.5 text-xs text-gray-400 ml-auto">
            <input type="checkbox" checked={showHotove} onChange={e => setShowHotove(e.target.checked)} />
            Zobraziť hotové
          </label>
        </div>

        {/* PRIDANIE ÚLOHY (skryté za tlačidlom) */}
        {showForm && (
          <div className="bg-gray-800 rounded-lg shadow p-4 mb-6">
            <div className="grid md:grid-cols-6 gap-2 mb-2">
              <input type="text" placeholder="Nová úloha..." value={novaUloha.nazov}
                onChange={e => setNovaUloha({ ...novaUloha, nazov: e.target.value })}
                className="md:col-span-2 px-3 py-2 border border-gray-600 rounded-lg text-sm" />
              <select value={novaUloha.kategoria} onChange={e => setNovaUloha({ ...novaUloha, kategoria: e.target.value })}
                className="px-3 py-2 border border-gray-600 rounded-lg text-sm">
                {Object.entries(KATEGORIE).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
              </select>
              <select value={novaUloha.priorita} onChange={e => setNovaUloha({ ...novaUloha, priorita: e.target.value })}
                className="px-3 py-2 border border-gray-600 rounded-lg text-sm">
                {Object.entries(PRIORITY).map(([k, { label }]) => <option key={k} value={k}>{label}</option>)}
              </select>
              <input type="date" value={novaUloha.termin}
                onChange={e => setNovaUloha({ ...novaUloha, termin: e.target.value })}
                className="px-3 py-2 border border-gray-600 rounded-lg text-sm" />
              <button onClick={handlePridat}
                className="flex items-center justify-center gap-1 bg-blue-600 text-white px-3 py-2 rounded-lg hover:bg-blue-700 text-sm">
                <Plus size={16} /> Pridať
              </button>
            </div>
            <label className="flex items-center gap-2 text-xs text-gray-400">
              <input type="checkbox" checked={novaUloha.zavisiNaInom}
                onChange={e => setNovaUloha({ ...novaUloha, zavisiNaInom: e.target.checked })} />
              Závisí na niekom inom
            </label>
            {novaUloha.zavisiNaInom && (
              <input type="text" placeholder="Na kom/čom závisí (napr. vyjadrenie investora)"
                value={novaUloha.zavislostPopis}
                onChange={e => setNovaUloha({ ...novaUloha, zavislostPopis: e.target.value })}
                className="mt-1 w-full px-3 py-1.5 border border-gray-600 rounded-lg text-xs" />
            )}
          </div>
        )}

        {/* ZOZNAM */}
        {loading ? (
          <p className="text-center text-gray-500">Načítavam...</p>
        ) : zoradene.length === 0 ? (
          <p className="text-center text-gray-500">Žiadne úlohy.</p>
        ) : (
          <div className="space-y-2">
            {zoradene.map(u => {
              if (editId === u.id) {
                return (
                  <div key={u.id} className="bg-gray-800 rounded-lg shadow-sm border border-blue-700 p-3">
                    <div className="grid md:grid-cols-2 gap-2 mb-2">
                      <input type="text" placeholder="Názov" value={editForm.nazov}
                        onChange={e => setEditForm({ ...editForm, nazov: e.target.value })}
                        className="px-3 py-2 border border-gray-600 rounded-lg text-sm md:col-span-2" />
                      <textarea placeholder="Poznámka" value={editForm.popis} rows={2}
                        onChange={e => setEditForm({ ...editForm, popis: e.target.value })}
                        className="px-3 py-2 border border-gray-600 rounded-lg text-sm md:col-span-2" />
                      <select value={editForm.kategoria} onChange={e => setEditForm({ ...editForm, kategoria: e.target.value })}
                        className="px-3 py-2 border border-gray-600 rounded-lg text-sm">
                        {Object.entries(KATEGORIE).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
                      </select>
                      <select value={editForm.priorita} onChange={e => setEditForm({ ...editForm, priorita: e.target.value })}
                        className="px-3 py-2 border border-gray-600 rounded-lg text-sm">
                        {Object.entries(PRIORITY).map(([k, { label }]) => <option key={k} value={k}>{label}</option>)}
                      </select>
                      <input type="date" value={editForm.termin}
                        onChange={e => setEditForm({ ...editForm, termin: e.target.value })}
                        className="px-3 py-2 border border-gray-600 rounded-lg text-sm" />
                      <input type="text" placeholder="Štítok/projekt (napr. 203)" value={editForm.tag || ''}
                        onChange={e => setEditForm({ ...editForm, tag: e.target.value })}
                        className="px-3 py-2 border border-gray-600 rounded-lg text-sm" />
                    </div>
                    <label className="flex items-center gap-2 text-xs text-gray-400 mb-2">
                      <input type="checkbox" checked={editForm.zavisiNaInom}
                        onChange={e => setEditForm({ ...editForm, zavisiNaInom: e.target.checked })} />
                      Závisí na niekom inom
                    </label>
                    {editForm.zavisiNaInom && (
                      <input type="text" placeholder="Na kom/čom závisí" value={editForm.zavislostPopis}
                        onChange={e => setEditForm({ ...editForm, zavislostPopis: e.target.value })}
                        className="w-full px-3 py-1.5 border border-gray-600 rounded-lg text-xs mb-2" />
                    )}
                    <div className="flex gap-2">
                      <button onClick={handleUlozitEditaciu} className="bg-blue-600 text-white px-3 py-1.5 rounded-lg text-sm hover:bg-blue-700">Uložiť</button>
                      <button onClick={() => { setEditId(null); setEditForm(null); }} className="bg-gray-700 text-gray-100 px-3 py-1.5 rounded-lg text-sm hover:bg-gray-600">Zrušiť</button>
                    </div>
                  </div>
                );
              }
              return (
                <div key={u.id} className={`bg-gray-800 rounded-lg shadow-sm border p-3 flex items-start gap-3 ${u.stav === 'hotovo' ? 'opacity-50' : ''}`}>
                  <button onClick={() => handlePrepni(u)}
                    className={`mt-0.5 flex-shrink-0 w-5 h-5 rounded border flex items-center justify-center ${u.stav === 'hotovo' ? 'bg-green-500 border-green-600 text-white' : 'border-gray-600'}`}>
                    {u.stav === 'hotovo' && <Check size={14} />}
                  </button>
                  <div className="flex-1 min-w-0">
                    <p className={`text-sm font-medium text-gray-100 ${u.stav === 'hotovo' ? 'line-through' : ''}`}>{u.nazov}</p>
                    {u.popis && <p className="text-xs text-gray-400 mt-0.5">{u.popis}</p>}
                    <div className="flex flex-wrap items-center gap-1.5 mt-1">
                      <span className={`text-xs px-2 py-0.5 rounded border ${PRIORITY[u.priorita]?.farba || ''}`}>
                        {PRIORITY[u.priorita]?.label || u.priorita}
                      </span>
                      <span className="text-xs bg-blue-950 text-blue-300 px-2 py-0.5 rounded">{KATEGORIE[u.kategoria] || u.kategoria}</span>
                      {u.zakazkaNazov && <span className="text-xs bg-gray-700 text-gray-300 px-2 py-0.5 rounded">{u.zakazkaNazov}</span>}
                      {u.tag && <span className="text-xs bg-gray-700 text-gray-300 px-2 py-0.5 rounded">{u.tag}</span>}
                      {u.termin && <span className="text-xs text-gray-400">do {formatDatum(u.termin)}</span>}
                      {u.zavisi_na_inom && (
                        <span className="text-xs bg-orange-950 text-orange-300 px-2 py-0.5 rounded">
                          čaká na: {u.zavislost_popis || 'niekoho iného'}
                        </span>
                      )}
                    </div>
                  </div>
                  <button onClick={() => zacniEditovat(u)} className="text-gray-600 hover:text-blue-400 flex-shrink-0">
                    <Pencil size={16} />
                  </button>
                  <button onClick={() => handleVymazat(u.id)} className="text-gray-600 hover:text-red-500 flex-shrink-0">
                    <Trash2 size={16} />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
