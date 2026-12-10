'use client'
import { useState, useEffect } from 'react';
import { ArrowLeft, Plus, Trash2, Edit, Phone, Mail, MapPin } from 'lucide-react';
import { nacitajDodavatelov, pridajDodavatela, aktualizujDodavatela, vymazDodavatela } from '../../lib/api/dodavatelia';

const PRAZDNY = { nazov: '', kategoria: '', kontaktnaOsoba: '', telefon: '', email: '', adresa: '', poznamka: '' };

export default function Kontakty({ onSpat }) {
  const [dodavatelia, setDodavatelia] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState(null);
  const [form, setForm] = useState(PRAZDNY);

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

        {showForm && (
          <div className="bg-gray-800 rounded-lg shadow p-4 mb-6">
            <p className="text-sm font-semibold text-gray-300 mb-3">{editId ? 'Upraviť kontakt' : 'Nový kontakt'}</p>
            <div className="grid md:grid-cols-2 gap-3">
              <input type="text" placeholder="Názov *" value={form.nazov}
                onChange={e => setForm({ ...form, nazov: e.target.value })}
                className="px-3 py-2 border border-gray-600 rounded-lg text-sm md:col-span-2" />
              <input type="text" placeholder="Kategória (napr. zinkovanie, farba, doprava)" value={form.kategoria}
                onChange={e => setForm({ ...form, kategoria: e.target.value })}
                className="px-3 py-2 border border-gray-600 rounded-lg text-sm" />
              <input type="text" placeholder="Kontaktná osoba" value={form.kontaktnaOsoba}
                onChange={e => setForm({ ...form, kontaktnaOsoba: e.target.value })}
                className="px-3 py-2 border border-gray-600 rounded-lg text-sm" />
              <input type="tel" placeholder="Telefón" value={form.telefon}
                onChange={e => setForm({ ...form, telefon: e.target.value })}
                className="px-3 py-2 border border-gray-600 rounded-lg text-sm" />
              <input type="email" placeholder="Email" value={form.email}
                onChange={e => setForm({ ...form, email: e.target.value })}
                className="px-3 py-2 border border-gray-600 rounded-lg text-sm" />
              <input type="text" placeholder="Adresa" value={form.adresa}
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
        ) : dodavatelia.length === 0 ? (
          <p className="text-center text-gray-500 py-12">Žiadne kontakty zatiaľ.</p>
        ) : (
          <div className="space-y-2">
            {dodavatelia.map(d => (
              <div key={d.id} className="bg-gray-800 rounded-lg shadow-sm border p-3 flex items-start gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-semibold text-gray-100">{d.nazov}</p>
                    {d.kategoria && <span className="text-xs bg-blue-950 text-blue-300 px-2 py-0.5 rounded">{d.kategoria}</span>}
                  </div>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-1.5 text-xs text-gray-400">
                    {d.kontaktna_osoba && <span>{d.kontaktna_osoba}</span>}
                    {d.telefon && <span className="flex items-center gap-1"><Phone size={12} />{d.telefon}</span>}
                    {d.email && <span className="flex items-center gap-1"><Mail size={12} />{d.email}</span>}
                    {d.adresa && <span className="flex items-center gap-1"><MapPin size={12} />{d.adresa}</span>}
                  </div>
                  {d.poznamka && <p className="text-xs text-gray-500 mt-1">{d.poznamka}</p>}
                </div>
                <button onClick={() => zacniEditovat(d)} className="text-gray-600 hover:text-blue-400 flex-shrink-0"><Edit size={16} /></button>
                <button onClick={() => handleVymazat(d.id)} className="text-gray-600 hover:text-red-500 flex-shrink-0"><Trash2 size={16} /></button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
