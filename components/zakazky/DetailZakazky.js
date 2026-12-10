import { ArrowLeft, Plus, Edit, Wrench } from 'lucide-react';

export default function DetailZakazky({ 
  zakazka,
  stavyZakaziek,
  stavyEtap,
  showInfoZakazky,
  setShowInfoZakazky,
  editujemZakazku,
  editovanaZakazka,
  setEditovanaZakazka,
  onSpat,
  onNovaEtapa,
  onDetailEtapy,
  onZacatEditovatZakazku,
  onUlozitZakazku,
  onZrusitEditaciu
}) {
  return (
    <div className="min-h-screen bg-gray-900 p-6">
      <div className="max-w-6xl mx-auto">
        {/* HEADER */}
        <div className="flex items-center gap-4 mb-6">
          <button
            onClick={onSpat}
            className="p-2 hover:bg-gray-700 rounded-lg"
          >
            <ArrowLeft size={24} />
          </button>
          <h1 className="text-3xl font-bold text-gray-100">
            {zakazka.nazov}
            {zakazka.cisloZakazky && (
              <span className="ml-3 text-lg font-normal text-gray-500">#{zakazka.cisloZakazky}</span>
            )}
          </h1>
          <span className={`ml-auto px-4 py-2 rounded-full text-sm font-medium ${
            stavyZakaziek[zakazka.stav]?.farba || 'bg-gray-700 text-gray-200'
          }`}>
            {stavyZakaziek[zakazka.stav]?.label || 'Príprava'}
          </span>
        </div>

        {/* INFO PANEL */}
        <div className="bg-gray-800 rounded-lg shadow p-6 mb-6">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-semibold text-gray-100">Informácie o zákazke</h2>
            <div className="flex gap-2">
              {!editujemZakazku && (
                <>
                  <button
                    onClick={() => setShowInfoZakazky(!showInfoZakazky)}
                    className="text-blue-400 hover:text-blue-300 text-sm font-medium"
                  >
                    {showInfoZakazky ? 'Skryť' : 'Zobraziť'}
                  </button>
                  <button
                    onClick={onZacatEditovatZakazku}
                    className="flex items-center gap-2 text-blue-400 hover:text-blue-300 text-sm font-medium"
                  >
                    <Edit size={16} />
                    Upraviť
                  </button>
                </>
              )}
            </div>
          </div>

          {(showInfoZakazky || editujemZakazku) && (
            <>
              {editujemZakazku ? (
                <div className="space-y-4">
                  <div className="grid md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-200 mb-2">
                        Názov zákazky
                      </label>
                      <input
                        type="text"
                        value={editovanaZakazka.nazov}
                        onChange={(e) => setEditovanaZakazka({...editovanaZakazka, nazov: e.target.value})}
                        className="w-full px-4 py-2 border border-gray-600 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-200 mb-2">
                        Číslo zákazky (pre účtovníctvo)
                      </label>
                      <input
                        type="text"
                        value={editovanaZakazka.cisloZakazky || ''}
                        onChange={(e) => setEditovanaZakazka({...editovanaZakazka, cisloZakazky: e.target.value})}
                        className="w-full px-4 py-2 border border-gray-600 rounded-lg"
                        placeholder="napr. ZAK-2024-001"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-200 mb-2">
                        Zákazník
                      </label>
                      <input
                        type="text"
                        value={editovanaZakazka.zakaznik}
                        onChange={(e) => setEditovanaZakazka({...editovanaZakazka, zakaznik: e.target.value})}
                        className="w-full px-4 py-2 border border-gray-600 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-200 mb-2">
                        Kontaktná osoba
                      </label>
                      <input
                        type="text"
                        value={editovanaZakazka.kontaktnaOsoba}
                        onChange={(e) => setEditovanaZakazka({...editovanaZakazka, kontaktnaOsoba: e.target.value})}
                        className="w-full px-4 py-2 border border-gray-600 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-200 mb-2">
                        Telefón
                      </label>
                      <input
                        type="tel"
                        value={editovanaZakazka.telefon}
                        onChange={(e) => setEditovanaZakazka({...editovanaZakazka, telefon: e.target.value})}
                        className="w-full px-4 py-2 border border-gray-600 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-200 mb-2">
                        Email
                      </label>
                      <input
                        type="email"
                        value={editovanaZakazka.email}
                        onChange={(e) => setEditovanaZakazka({...editovanaZakazka, email: e.target.value})}
                        className="w-full px-4 py-2 border border-gray-600 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-200 mb-2">
                        Názov firmy
                      </label>
                      <input
                        type="text"
                        value={editovanaZakazka.nazovFirmy}
                        onChange={(e) => setEditovanaZakazka({...editovanaZakazka, nazovFirmy: e.target.value})}
                        className="w-full px-4 py-2 border border-gray-600 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-200 mb-2">IČO</label>
                      <input
                        type="text"
                        value={editovanaZakazka.ico}
                        onChange={(e) => setEditovanaZakazka({...editovanaZakazka, ico: e.target.value})}
                        className="w-full px-4 py-2 border border-gray-600 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-200 mb-2">DIČ</label>
                      <input
                        type="text"
                        value={editovanaZakazka.dic}
                        onChange={(e) => setEditovanaZakazka({...editovanaZakazka, dic: e.target.value})}
                        className="w-full px-4 py-2 border border-gray-600 rounded-lg"
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label className="block text-sm font-medium text-gray-200 mb-2">
                        Adresa
                      </label>
                      <input
                        type="text"
                        value={editovanaZakazka.adresa}
                        onChange={(e) => setEditovanaZakazka({...editovanaZakazka, adresa: e.target.value})}
                        className="w-full px-4 py-2 border border-gray-600 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-200 mb-2">
                        Stav zákazky
                      </label>
                      <select
                        value={editovanaZakazka.stav}
                        onChange={(e) => setEditovanaZakazka({...editovanaZakazka, stav: e.target.value})}
                        className="w-full px-4 py-2 border border-gray-600 rounded-lg"
                      >
                        {Object.entries(stavyZakaziek).map(([hodnota, {label}]) => (
                          <option key={hodnota} value={hodnota}>{label}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="flex gap-3">
                    <button
                      onClick={onUlozitZakazku}
                      className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700"
                    >
                      Uložiť zmeny
                    </button>
                    <button
                      onClick={onZrusitEditaciu}
                      className="bg-gray-700 text-gray-100 px-6 py-2 rounded-lg hover:bg-gray-600"
                    >
                      Zrušiť
                    </button>
                  </div>
                </div>
              ) : (
                <div className="grid md:grid-cols-2 gap-4 text-sm">
                  {zakazka.cisloZakazky && (
                    <div>
                      <span className="text-gray-300">Číslo zákazky:</span>
                      <span className="ml-2 font-medium">{zakazka.cisloZakazky}</span>
                    </div>
                  )}
                  <div>
                    <span className="text-gray-300">Zákazník:</span>
                    <span className="ml-2 font-medium">{zakazka.zakaznik}</span>
                  </div>
                  {zakazka.kontaktnaOsoba && (
                    <div>
                      <span className="text-gray-300">Kontakt:</span>
                      <span className="ml-2 font-medium">{zakazka.kontaktnaOsoba}</span>
                    </div>
                  )}
                  {zakazka.telefon && (
                    <div>
                      <span className="text-gray-300">Telefón:</span>
                      <span className="ml-2 font-medium">{zakazka.telefon}</span>
                    </div>
                  )}
                  {zakazka.email && (
                    <div>
                      <span className="text-gray-300">Email:</span>
                      <span className="ml-2 font-medium">{zakazka.email}</span>
                    </div>
                  )}
                  {zakazka.nazovFirmy && (
                    <div>
                      <span className="text-gray-300">Firma:</span>
                      <span className="ml-2 font-medium">{zakazka.nazovFirmy}</span>
                    </div>
                  )}
                  {zakazka.ico && (
                    <div>
                      <span className="text-gray-300">IČO:</span>
                      <span className="ml-2 font-medium">{zakazka.ico}</span>
                    </div>
                  )}
                  {zakazka.dic && (
                    <div>
                      <span className="text-gray-300">DIČ:</span>
                      <span className="ml-2 font-medium">{zakazka.dic}</span>
                    </div>
                  )}
                  {zakazka.adresa && (
                    <div className="md:col-span-2">
                      <span className="text-gray-300">Adresa:</span>
                      <span className="ml-2 font-medium">{zakazka.adresa}</span>
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>

        {/* ETAPY */}
        <div className="bg-gray-800 rounded-lg shadow p-6">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-semibold text-gray-100">
              Projekty ({zakazka.etapy?.length || 0})
            </h2>
            <button
              onClick={onNovaEtapa}
              className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
            >
              <Plus size={20} />
              Nový projekt
            </button>
          </div>

          {zakazka.etapy && zakazka.etapy.length > 0 ? (
            <div className="space-y-3">
              {zakazka.etapy.map(etapa => {
                const brany = [
                  { label: 'VTD odsúhlasená', ok: !!etapa.vtd_schvalena },
                  { label: 'Materiál na výrobu objednaný', ok: !!etapa.material_vyroby_objednany },
                  { label: 'Montážny materiál objednaný', ok: !!etapa.material_montaze_objednany },
                  { label: 'Doprava zabezpečená', ok: !!etapa.doprava_zabezpecena },
                ];
                const chybajucaBrana = brany.find(b => !b.ok) || null;
                return (
                  <div
                    key={etapa.id}
                    className="border border-gray-700 rounded-lg p-4 hover:border-blue-700 cursor-pointer transition"
                    onClick={() => onDetailEtapy(etapa)}
                  >
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="font-semibold text-gray-100">{etapa.nazov}</h3>
                          {etapa.tag && (
                            <span className="text-xs bg-gray-700 text-gray-300 px-1.5 py-0.5 rounded">{etapa.tag}</span>
                          )}
                        </div>
                        <div className="flex items-center gap-4 text-sm text-gray-300 flex-wrap">
                          <span>📦 {etapa.dielce?.length || 0} dielcov</span>
                          {etapa.hmotnostPodlaVykazu && (
                            <span>⚖️ {etapa.hmotnostPodlaVykazu} kg</span>
                          )}
                          {etapa.datumUkoncenia && (
                            <span>📅 {new Date(etapa.datumUkoncenia).toLocaleDateString('sk-SK')}</span>
                          )}
                          {chybajucaBrana ? (
                            <span className="text-xs font-medium bg-red-900 text-red-300 px-2 py-0.5 rounded">
                              Čaká na: {chybajucaBrana.label}
                            </span>
                          ) : (
                            <span className="text-xs font-medium bg-green-900 text-green-300 px-2 py-0.5 rounded">
                              Brány OK
                            </span>
                          )}
                        </div>
                        {etapa.spojovaciMaterial && (
                          <p className="text-xs text-gray-400 mt-1.5">
                            🔩 {etapa.spojovaciMaterial}
                          </p>
                        )}
                      </div>
                      <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                        stavyEtap[etapa.stav]?.farba || 'bg-gray-700 text-gray-200'
                      }`}>
                        {stavyEtap[etapa.stav]?.label || 'Plánované'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-8 text-gray-400">
              <Wrench size={48} className="mx-auto mb-3 text-gray-600" />
              <p>Zatiaľ žiadne projekty</p>
              <p className="text-sm">Začni pridaním prvého projektu</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
