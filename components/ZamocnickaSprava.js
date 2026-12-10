'use client'

import React, { useState, useEffect } from 'react';

// API imports
import { nacitajZakazky, pridajZakazku, vymazZakazku, aktualizujZakazku } from '../lib/api/zakazky';
import { pridajEtapu, aktualizujEtapu } from '../lib/api/etapy';
import { pridajDielec, aktualizujDielec, vymazDielec } from '../lib/api/dielce';

// Component imports
import LoadingScreen from './shared/LoadingScreen';
import ZoznamZakaziek from './zakazky/ZoznamZakaziek';
import NovaZakazka from './zakazky/NovaZakazka';
import DetailZakazky from './zakazky/DetailZakazky';
import NovaEtapa from './etapy/NovaEtapa';
import DetailEtapy from './etapy/DetailEtapy';
import DetailCasti from './casti/DetailCasti';
import Timeline from './timeline/Timeline';
import Todolist from './todolist/Todolist';
import Kontakty from './kontakty/Kontakty';
import MaterialObjednavky from './material/MaterialObjednavky';
import PlatneObjednavky from './material/PlatneObjednavky';

export default function ZamocnickaSprava() {
  // STATE
  const [zakazky, setZakazky] = useState([]);
  const [zobrazenie, setZobrazenie] = useState('zoznam');
  const [aktualnaZakazka, setAktualnaZakazka] = useState(null);
  const [aktualnaEtapa, setAktualnaEtapa] = useState(null);
  const [loading, setLoading] = useState(true);
  const [filterStav, setFilterStav] = useState('vsetky');
  
  // MODALS & CONFIRMATIONS
  const [showInfoZakazky, setShowInfoZakazky] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [zakazkaToDelete, setZakazkaToDelete] = useState(null);
  const [showImportStatus, setShowImportStatus] = useState(false);
  const [importStatus, setImportStatus] = useState('');
  
  // EDIT STATES
  const [editujemZakazku, setEditujemZakazku] = useState(false);
  const [editovanaZakazka, setEditovanaZakazka] = useState(null);
  const [editujemEtapu, setEditujemEtapu] = useState(false);
  const [editovanaEtapa, setEditovanaEtapa] = useState(null);
  const [editujemDielec, setEditujemDielec] = useState(false);
  const [editovanyDielec, setEditovanyDielec] = useState(null);
  
  // FORMS
  const [novaZakazka, setNovaZakazka] = useState({
    nazov: '', cisloZakazky: '', zakaznik: '', kontaktnaOsoba: '', telefon: '', email: '',
    nazovFirmy: '', ico: '', dic: '', adresa: '', stav: 'priprava'
  });
  
  const [novaEtapa, setNovaEtapa] = useState({
    nazov: '', cisloZakazky: '', kontaktnaOsoba: '', telefon: '', email: '', hmotnostPodlaVykazu: '',
    deadline: '', datumMaterialu: '', zelanyStartVyroby: '', clovekohod: '', pocetLudi: '',
    zinkovanie: 'nic', zinkovanieDni: '', farba: 'nic', farbaDni: '', farbaTon: '',
    pieskovanie: false, pieskovanieDni: '', montazDni: '',
    popis: '', stav: 'planovane',
    tag: '', vtd_schvalena: false, vtd_datum: '',
    material_vyroby_objednany: false, material_vyroby_termin: '',
    material_montaze_objednany: false, material_montaze_termin: '',
    doprava_zabezpecena: false, montaz_pevny_od: '', montaz_pevny_do: ''
  });

  const [novyDielec, setNovyDielec] = useState({
    nazov: '', mnozstvo: '', jednotka: 'm', poznamka: ''
  });

  // CONSTANTS
  const stavyZakaziek = {
    'priprava': { label: 'Príprava', farba: 'bg-yellow-900 text-yellow-300' },
    'aktivna': { label: 'Aktívna', farba: 'bg-blue-900 text-blue-300' },
    'ukoncena': { label: 'Ukončená', farba: 'bg-green-900 text-green-300' },
    'vymazane': { label: 'Vymazané', farba: 'bg-red-900 text-red-300' }
  };

  const stavyEtap = {
    'planovane': { label: 'Plánované', farba: 'bg-gray-700 text-gray-200' },
    'vyroba': { label: 'Výroba', farba: 'bg-blue-900 text-blue-300' },
    'povrchovaUprava': { label: 'Povrchová úprava', farba: 'bg-purple-900 text-purple-300' },
    'montaz': { label: 'Montáž', farba: 'bg-orange-900 text-orange-300' },
    'dokoncene': { label: 'Dokončené', farba: 'bg-green-900 text-green-300' }
  };

  // INIT
  useEffect(() => {
    nacitajData();
  }, []);

  // API FUNCTIONS
  const nacitajData = async () => {
    try {
      setLoading(true);
      const data = await nacitajZakazky();
      setZakazky(data);
    } catch (error) {
      console.error('❌ Chyba pri načítaní:', error);
      alert('Chyba pri načítaní dát: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  // Helper — po nacitajData() aktualizuje aj lokálne stavy zákazky a etapy
  const syncAktualneStavy = async () => {
    const data = await nacitajZakazky();
    setZakazky(data);
    if (aktualnaZakazka) {
      const z = data.find(z => z.id === aktualnaZakazka.id);
      if (z) setAktualnaZakazka(z);
      if (aktualnaEtapa && z) {
        const e = z.etapy.find(e => e.id === aktualnaEtapa.id);
        if (e) setAktualnaEtapa(e);
      }
    }
  };

  const handlePridatZakazku = async () => {
    if (!novaZakazka.nazov || !novaZakazka.zakaznik) {
      alert('Vyplň povinné polia (Názov a Zákazník)');
      return;
    }
    try {
      await pridajZakazku(novaZakazka);
      await nacitajData();
      setZobrazenie('zoznam');
      setNovaZakazka({
        nazov: '', cisloZakazky: '', zakaznik: '', kontaktnaOsoba: '', telefon: '', email: '',
        nazovFirmy: '', ico: '', dic: '', adresa: '', stav: 'priprava'
      });
    } catch (error) {
      alert('Chyba pri pridávaní zákazky: ' + error.message);
    }
  };

  const handleVymazat = async () => {
    if (!zakazkaToDelete) return;
    try {
      await vymazZakazku(zakazkaToDelete.id);
      await nacitajData();
      setShowDeleteConfirm(false);
      setZakazkaToDelete(null);
    } catch (error) {
      alert('Chyba pri vymazávaní: ' + error.message);
    }
  };

  const handleUlozitZakazku = async () => {
    try {
      await aktualizujZakazku(aktualnaZakazka.id, editovanaZakazka);
      await syncAktualneStavy();
      setEditujemZakazku(false);
      setEditovanaZakazka(null);
    } catch (error) {
      alert('Chyba pri ukladaní: ' + error.message);
    }
  };


  const handlePridatEtapu = async () => {
    if (!novaEtapa.nazov) {
      alert('Vyplň názov projektu');
      return;
    }
    try {
      await pridajEtapu(aktualnaZakazka.id, novaEtapa);
      await syncAktualneStavy();
      setZobrazenie('detail');
      setNovaEtapa({
        nazov: '', cisloZakazky: '', kontaktnaOsoba: '', telefon: '', email: '', hmotnostPodlaVykazu: '',
        deadline: '', datumMaterialu: '', zelanyStartVyroby: '', clovekohod: '', pocetLudi: '',
        zinkovanie: 'nic', zinkovanieDni: '', farba: 'nic', farbaDni: '', farbaTon: '',
        pieskovanie: false, pieskovanieDni: '', montazDni: '',
        popis: '', stav: 'planovane',
        tag: '', vtd_schvalena: false, vtd_datum: '',
        material_vyroby_objednany: false, material_vyroby_termin: '',
        material_montaze_objednany: false, material_montaze_termin: '',
        doprava_zabezpecena: false, montaz_pevny_od: '', montaz_pevny_do: ''
      });
    } catch (error) {
      alert('Chyba pri pridávaní projektu: ' + error.message);
    }
  };

  const handleUlozitEtapu = async () => {
    try {
      await aktualizujEtapu(aktualnaEtapa.id, editovanaEtapa);
      await syncAktualneStavy();
      setEditujemEtapu(false);
      setEditovanaEtapa(null);
    } catch (error) {
      alert('Chyba pri ukladaní projektu: ' + error.message);
    }
  };


  const handlePridatDielec = async () => {
    if (!novyDielec.nazov || !novyDielec.mnozstvo) {
      alert('Vyplň názov a množstvo');
      return;
    }
    try {
      await pridajDielec(aktualnaEtapa.id, novyDielec);
      await syncAktualneStavy();
      setNovyDielec({ nazov: '', mnozstvo: '', jednotka: 'm', poznamka: '' });
    } catch (error) {
      alert('Chyba pri pridávaní dielca: ' + error.message);
    }
  };

  const handleUlozitDielec = async () => {
    try {
      await aktualizujDielec(editovanyDielec.id, editovanyDielec);
      await syncAktualneStavy();
      setEditujemDielec(false);
      setEditovanyDielec(null);
    } catch (error) {
      alert('Chyba pri ukladaní dielca: ' + error.message);
    }
  };

  const handleVymazatDielec = async (dielecId) => {
    if (!confirm('Naozaj vymazať dielec?')) return;
    try {
      await vymazDielec(dielecId);
      await syncAktualneStavy();
    } catch (error) {
      alert('Chyba pri vymazávaní dielca: ' + error.message);
    }
  };

  // HELPER FUNCTIONS
  const vypocitajPracovneDni = (datumOd, datumDo) => {
    if (!datumOd || !datumDo) return null;
    const start = new Date(datumOd);
    const end = new Date(datumDo);
    let pocetDni = 0;
    let aktualnyDatum = new Date(start);
    while (aktualnyDatum <= end) {
      const denVTyzdni = aktualnyDatum.getDay();
      if (denVTyzdni !== 0 && denVTyzdni !== 6) pocetDni++;
      aktualnyDatum.setDate(aktualnyDatum.getDate() + 1);
    }
    return pocetDni;
  };

  const generateKalendar = (etapa) => {
    const udalosti = [];
    if (etapa.datumVyrobyOd && etapa.datumVyrobyDo) {
      udalosti.push({ datum: etapa.datumVyrobyOd, typ: 'vyroba', popis: 'Začiatok výroby' });
      udalosti.push({ datum: etapa.datumVyrobyDo, typ: 'vyroba', popis: 'Koniec výroby' });
    }
    if (etapa.datumPovrchovejUpravyOd && etapa.datumPovrchovejUpravyDo) {
      udalosti.push({ datum: etapa.datumPovrchovejUpravyOd, typ: 'povrch', popis: 'Začiatok povrchovej úpravy' });
      udalosti.push({ datum: etapa.datumPovrchovejUpravyDo, typ: 'povrch', popis: 'Koniec povrchovej úpravy' });
    }
    if (etapa.datumMontazeOd && etapa.datumMontazeDo) {
      udalosti.push({ datum: etapa.datumMontazeOd, typ: 'montaz', popis: 'Začiatok montáže' });
      udalosti.push({ datum: etapa.datumMontazeDo, typ: 'montaz', popis: 'Koniec montáže' });
    }
    return udalosti.sort((a, b) => new Date(a.datum) - new Date(b.datum));
  };

  // LOADING
  if (loading) return <LoadingScreen />;

  // ROUTING
  if (zobrazenie === 'zoznam') {
    return (
      <ZoznamZakaziek
        zakazky={zakazky}
        filterStav={filterStav}
        setFilterStav={setFilterStav}
        onNovaZakazka={() => setZobrazenie('nova')}
        onTimeline={() => setZobrazenie('timeline')}
        onTodolist={() => setZobrazenie('todolist')}
        onKontakty={() => setZobrazenie('kontakty')}
        onMaterial={() => setZobrazenie('material')}
        onPlatne={() => setZobrazenie('platne')}
        onDetailZakazky={(zakazka) => {
          setAktualnaZakazka(zakazka);
          setZobrazenie('detail');
        }}
        onVymazatZakazku={(zakazka) => {
          setZakazkaToDelete(zakazka);
          setShowDeleteConfirm(true);
        }}
        showDeleteConfirm={showDeleteConfirm}
        setShowDeleteConfirm={setShowDeleteConfirm}
        zakazkaToDelete={zakazkaToDelete}
        setZakazkaToDelete={setZakazkaToDelete}
        handleVymazat={handleVymazat}
      />
    );
  }

  if (zobrazenie === 'timeline') {
    return (
      <Timeline onSpat={() => setZobrazenie('zoznam')} />
    );
  }

  if (zobrazenie === 'todolist') {
    return (
      <Todolist onSpat={() => setZobrazenie('zoznam')} />
    );
  }

  if (zobrazenie === 'kontakty') {
    return (
      <Kontakty onSpat={() => setZobrazenie('zoznam')} />
    );
  }

  if (zobrazenie === 'material') {
    return (
      <MaterialObjednavky onSpat={() => setZobrazenie('zoznam')} />
    );
  }

  if (zobrazenie === 'platne') {
    return (
      <PlatneObjednavky onSpat={() => setZobrazenie('zoznam')} />
    );
  }

  if (zobrazenie === 'nova') {
    return (
      <NovaZakazka
        novaZakazka={novaZakazka}
        setNovaZakazka={setNovaZakazka}
        onPridat={handlePridatZakazku}
        onZrusit={() => setZobrazenie('zoznam')}
      />
    );
  }

  if (zobrazenie === 'detail' && aktualnaZakazka) {
    return (
      <DetailZakazky
        zakazka={aktualnaZakazka}
        stavyZakaziek={stavyZakaziek}
        stavyEtap={stavyEtap}
        showInfoZakazky={showInfoZakazky}
        setShowInfoZakazky={setShowInfoZakazky}
        editujemZakazku={editujemZakazku}
        editovanaZakazka={editovanaZakazka}
        setEditovanaZakazka={setEditovanaZakazka}
        onSpat={() => setZobrazenie('zoznam')}
        onNovaEtapa={() => {
          setNovaEtapa({
            ...novaEtapa,
            kontaktnaOsoba: aktualnaZakazka.kontaktnaOsoba || '',
            telefon: aktualnaZakazka.telefon || '',
            email: aktualnaZakazka.email || ''
          });
          setZobrazenie('nova-etapa');
        }}
        onDetailEtapy={(etapa) => {
          setAktualnaEtapa(etapa);
          setZobrazenie('detail-etapy');
        }}
        onZacatEditovatZakazku={() => {
          setEditovanaZakazka({...aktualnaZakazka});
          setEditujemZakazku(true);
        }}
        onUlozitZakazku={handleUlozitZakazku}
        onZrusitEditaciu={() => {
          setEditujemZakazku(false);
          setEditovanaZakazka(null);
        }}
      />
    );
  }

  if (zobrazenie === 'nova-etapa' && aktualnaZakazka) {
    return (
      <NovaEtapa
        aktualnaZakazka={aktualnaZakazka}
        novaEtapa={novaEtapa}
        setNovaEtapa={setNovaEtapa}
        onPridat={handlePridatEtapu}
        onZrusit={() => setZobrazenie('detail')}
      />
    );
  }

  if (zobrazenie === 'detail-etapy' && aktualnaEtapa) {
    return (
      <DetailEtapy
        aktualnaZakazka={aktualnaZakazka}
        aktualnaEtapa={aktualnaEtapa}
        stavyEtap={stavyEtap}
        editujemEtapu={editujemEtapu}
        editovanaEtapa={editovanaEtapa}
        setEditovanaEtapa={setEditovanaEtapa}
        novyDielec={novyDielec}
        setNovyDielec={setNovyDielec}
        editujemDielec={editujemDielec}
        editovanyDielec={editovanyDielec}
        setEditovanyDielec={setEditovanyDielec}
        importStatus={importStatus}
        showImportStatus={showImportStatus}
        setShowImportStatus={setShowImportStatus}
        onSpat={() => setZobrazenie('detail')}
        onZacatEditovatEtapu={() => {
          setEditovanaEtapa({...aktualnaEtapa});
          setEditujemEtapu(true);
        }}
        onUlozitEtapu={handleUlozitEtapu}
        onZrusitEditaciuEtapy={() => {
          setEditujemEtapu(false);
          setEditovanaEtapa(null);
        }}
        onPridatDielec={handlePridatDielec}
        onVymazatDielec={handleVymazatDielec}
        onZacatEditovatDielec={(dielec) => {
          setEditovanyDielec({...dielec});
          setEditujemDielec(true);
        }}
        onUlozitDielec={handleUlozitDielec}
        onZrusitEditaciuDielca={() => {
          setEditujemDielec(false);
          setEditovanyDielec(null);
        }}
        vypocitajPracovneDni={vypocitajPracovneDni}
        generateKalendar={generateKalendar}
        nacitajData={syncAktualneStavy}
        onDetailCasti={() => setZobrazenie('detail-casti')}
      />
    );
  }

  if (zobrazenie === 'detail-casti' && aktualnaEtapa) {
    return (
      <div className="min-h-screen bg-gray-900 p-6">
        <div className="max-w-7xl mx-auto">

          {/* Breadcrumb navigácia */}
          <div className="flex items-center gap-2 text-sm text-gray-400 mb-6">
            <button onClick={() => setZobrazenie('zoznam')} className="hover:text-blue-400">
              Zákazky
            </button>
            <span>/</span>
            <button onClick={() => setZobrazenie('detail')} className="hover:text-blue-400">
              {aktualnaZakazka?.nazov}
            </button>
            <span>/</span>
            <button onClick={() => setZobrazenie('detail-etapy')} className="hover:text-blue-400">
              {aktualnaEtapa?.nazov}
            </button>
            <span>/</span>
            <span className="text-gray-100 font-medium">Časti</span>
          </div>

          <DetailCasti
            etapa={aktualnaEtapa}
            onSpat={() => setZobrazenie('detail-etapy')}
            nacitajData={syncAktualneStavy}
          />

        </div>
      </div>
    );
  }

  return null;
}
