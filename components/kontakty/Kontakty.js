'use client'
import { useState, useEffect } from 'react';
import { ArrowLeft, Plus, Trash2, Edit, Copy, Check } from 'lucide-react';
import { nacitajDodavatelov, pridajDodavatela, aktualizujDodavatela, vymazDodavatela } from '../../lib/api/dodavatelia';

const KATEGORIE = {
  nakup_ocel: 'Nákup – oceľ',
  nakup_spojovaci: 'Nákup – spojovací materiál',
  nakup_spotrebny: 'Nákup – spotrebný materiál',
  preprava_hr: 'Preprava – hydraulická ruka',
  preprava: 'Preprava',
  uprava_vyrobkov: 'Úprava výrobkov'
};

const PRAZDNY = { nazov: '', kategoria: '', kontaktnaOsoba: '', telefon: '', email: '', adresa: '', poznamka: '' };

function CopyButton({ text }) {
  const [copied, setCopied] = useState(false);
  async function handleCopy(e) {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1200);
    } catch (err) {
      alert('Chyba pri kopírovaní: ' + err.message);
    }
  }
  return (
    <button onClick={handleCopy} className="text-gray-500 hover:text-blue-400 flex-shrink-0" title="Kopírovať">
      {copied ? <Check size={13} className="text-green-400" /> : <Copy size={13} />}
    </button>
  );
}

export default function Kontakty({ onSpat }) {
  const [dodavatelia, setDodavatelia] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState(null);
  const [form, setForm] = useState(PRAZDNY);
  const [filterKategoria, setFilterKategoria] = useState('vsetky');

  useEffect(() => { nacitaj(); }, []);

  async function nacitaj() {
    setLoading(true);
    try {
      setDodavatelia(await nacitajDodavatelov());
    } catch (err) {
      alert('Chyba: ' + err.message);
    } finally {
      setLoading(false);
    }
  }

  function zacniEditovat(d) {
    setEditId(d.id);
    setForm({
      nazov: d.nazov || '', kategoria: d.kategoria || '', kontaktnaOsoba: d.kontaktna_osoba || '',
      telefon: d.telefon || '', email: d.email || '', adresa: d.adresa || '', poznamka: d.poznamka || ''
    });
    setShowForm(true);
  }

  function zacniNovy() {
    setEditId(null);
    setForm(PRAZDNY);
    setShowForm(true);
  }

  async function handleUlozit() {
    if (!form.nazov.trim()) { alert('Vyplň názov'); return; }
    try {
      if (editId) await aktualizujDodavatela(editId, form);
      else await pridajDodavatela(form);
      setShowForm(false);
      setForm(PRAZDNY);
      setEditId(null);
      await nacitaj();
    } catch (err) {
      alert('Chyba: ' + err.message);
    }
  }

  async function handleVymazat(id) {
    if (!confirm('Vymazať kontakt?')) return;
    try {
      await vymazDodavatela(id);
      await nacitaj();
    } catch (err) {
      alert('Chyba: ' + err.message);
    }
  }

  const zobrazeni = filterKategoria === 'vsetky' ? dodavatelia : dodavatelia.filter(d => d.kategoria === filterKategoria);

  return (
    <div className="min-h-screen bg-gray-900 p-6">
      <div className="max-w-3xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-4">
            <button onClick={onSpat} className="flex items-center gap-2 text-blue-400 hover:text-blue-300">
              <ArrowLeft size={20} /> Späť
            </button>
            <h1 className="text-2xl font-bold text-gray-100">Kontakty / dodávatelia</h1>
          </div>
          <button onClick={zacniNovy} className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 text-sm">
            <Plus size={16} /> Nový kontakt
          </button>
        </div>

        {/* FILTER PODĽA KATEGÓRIE */}
        <div className="flex flex-wrap gap-2 mb-4">
          <button onClick={() => setFilterKategoria('vsetky')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium ${filterKategoria === 'vsetky' ? 'bg-gray-100 text-gray-900' : 'bg-gray-800 text-gray-300 border border-gray-600'}`}>
            Všetky
          </button>
          {Object.entries(KATEGORIE).map(([k, label]) => (
            <button key={k} onClick={() => setFilterKategoria(k)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium ${filterKategoria === k ? 'bg-gray-100 text-gray-900' : 'bg-gray-800 text-gray-300 border border-gray-600'}`}>
              {label}
            </button>
          ))}
        </div>

        {showForm && (
          <div className="bg-gray-800 rounded-lg shadow p-4 mb-6">
            <p className="text-sm font-semibold text-gray-300 mb-3">{editId ? 'Upraviť kontakt' : 'Nový kontakt'}</p>
            <div className="grid md:grid-cols-2 gap-3">
              <input type="text" placeholder="Názov *" value={form.nazov}
                onChange={e => setForm({ ...form, nazov: e.target.value })}
                className="px-3 py-2 border border-gray-600 rounded-lg text-sm md:col-span-2" />
              <select value={form.kategoria} onChange={e => setForm({ ...form, kategoria: e.target.value })}
                className="px-3 py-2 border border-gray-600 rounded-lg text-sm">
                <option value="">Kategória...</option>
                {Object.entries(KATEGORIE).map(([k, label]) => <option key={k} value={k}>{label}</option>)}
              </select>
              <input type="text" placeholder="Kontaktná osoba" value={form.kontaktnaOsoba}
                onChange={e => setForm({ ...form, kontaktnaOsoba: e.target.value })}
                className="px-3 py-2 border border-gray-600 rounded-lg text-sm" />
              <input type="tel" placeholder="Telefón" value={form.telefon}
                onChange={e => setForm({ ...form, telefon: e.target.value })}
                className="px-3 py-2 border border-gray-600 rounded-lg text-sm" />
              <input type="email" placeholder="Email" value={form.email}
                onChange={e => setForm({ ...form, email: e.target.value })}
                className="px-3 py-2 border border-gray-600 rounded-lg text-sm" />
              <textarea placeholder={"Adresa (napr.\nCoburgova 76\n917 02 Trnava\nSlovensko)"} value={form.adresa} rows={3}
                onChange={e => setForm({ ...form, adresa: e.target.value })}
                className="px-3 py-2 border border-gray-600 rounded-lg text-sm md:col-span-2" />
              <textarea placeholder="Poznámka" value={form.poznamka} rows={2}
                onChange={e => setForm({ ...form, poznamka: e.target.value })}
                className="px-3 py-2 border border-gray-600 rounded-lg text-sm md:col-span-2" />
            </div>
            <div className="flex gap-2 mt-3">
              <button onClick={handleUlozit} className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 text-sm">Uložiť</button>
              <button onClick={() => { setShowForm(false); setEditId(null); }} className="bg-gray-700 text-gray-100 px-4 py-2 rounded-lg hover:bg-gray-600 text-sm">Zrušiť</button>
            </div>
          </div>
        )}

        {loading ? (
          <p className="text-center text-gray-500 py-12">Načítavam...</p>
        ) : zobrazeni.length === 0 ? (
          <p className="text-center text-gray-500 py-12">Žiadne kontakty v tejto kategórii.</p>
        ) : (
          <div className="space-y-3">
            {zobrazeni.map(d => (
              <div key={d.id} className="bg-gray-800 rounded-lg shadow-sm border border-gray-700 p-4">
                <div className="flex items-start justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-semibold text-gray-100">{d.nazov}</p>
                    {d.kategoria && (
                      <span className="text-xs bg-blue-950 text-blue-300 px-2 py-0.5 rounded">
                        {KATEGORIE[d.kategoria] || d.kategoria}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <button onClick={() => zacniEditovat(d)} className="text-gray-500 hover:text-blue-400"><Edit size={15} /></button>
                    <button onClick={() => handleVymazat(d.id)} className="text-gray-500 hover:text-red-500"><Trash2 size={15} /></button>
                  </div>
                </div>

                <div className="space-y-1 text-sm text-gray-300">
                  {d.email && (
                    <div className="flex items-center gap-2">
                      <span>{d.email}</span>
                      <CopyButton text={d.email} />
                    </div>
                  )}
                  {d.telefon && (
                    <div className="flex items-center gap-2">
                      <span>{d.telefon}</span>
                      <CopyButton text={d.kontaktna_osoba ? `${d.kontaktna_osoba}: ${d.telefon}` : d.telefon} />
                    </div>
                  )}
                  {d.kontaktna_osoba && <div className="text-gray-400">{d.kontaktna_osoba}</div>}
                  {d.adresa && (
                    <div className="flex items-start gap-2 pt-1">
                      <span className="whitespace-pre-wrap">{d.adresa}</span>
                      <CopyButton text={d.adresa} />
                    </div>
                  )}
                  {d.poznamka && <p className="text-xs text-gray-500 pt-1">{d.poznamka}</p>}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
