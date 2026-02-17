
import React, { useState, useRef } from 'react';
import { AppState, ProcessedRow } from './types';
import { processXmlUrl, parseXmlString } from './services/xmlProcessor';
import { downloadCSV } from './utils/csv';

const App: React.FC = () => {
  const [state, setState] = useState<AppState>({
    url: '',
    loading: false,
    error: null,
    results: null
  });
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleProcessResult = (rows: ProcessedRow[]) => {
    if (rows.length === 0) {
      setState(prev => ({ 
        ...prev, 
        loading: false, 
        error: "İşlenecek geçerli ürün bulunamadı. Lütfen XML yapısını kontrol edin.", 
        results: null 
      }));
    } else {
      setState(prev => ({ 
        ...prev, 
        loading: false, 
        results: rows, 
        error: null 
      }));
    }
  };

  const handleUrlSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!state.url) return;
    setState(prev => ({ ...prev, loading: true, error: null, results: null }));
    try {
      const result = await processXmlUrl(state.url);
      handleProcessResult(result.rows);
    } catch (err: any) {
      setState(prev => ({ ...prev, loading: false, error: err.message }));
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setState(prev => ({ ...prev, loading: true, error: null, results: null }));
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const content = event.target?.result as string;
        const result = parseXmlString(content);
        handleProcessResult(result.rows);
      } catch (err: any) {
        setState(prev => ({ ...prev, loading: false, error: err.message }));
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-12">
      <header className="mb-10 text-center">
        <div className="inline-flex items-center justify-center w-20 h-20 bg-blue-900 text-white rounded-3xl mb-6 shadow-2xl rotate-3">
          <i className="fa-solid fa-boxes-stacked text-3xl"></i>
        </div>
        <h1 className="text-5xl font-black text-slate-900 mb-2 tracking-tighter uppercase">SKU Mapper <span className="text-blue-600">5X</span></h1>
        <p className="text-slate-500 font-bold uppercase tracking-[0.3em] text-[10px]">Sabit Ölçü & Sıfır Stok Denetleyici</p>
      </header>

      <div className="grid gap-6">
        <section className="bg-white rounded-[2.5rem] shadow-sm border border-slate-200 p-10 transition-all hover:shadow-xl">
          <div className="mb-8 p-4 bg-blue-50 rounded-2xl border border-blue-100">
            <h3 className="text-blue-900 font-black text-xs uppercase mb-2 flex items-center gap-2">
              <i className="fa-solid fa-info-circle"></i> Çalışma Prensibi
            </h3>
            <div className="grid grid-cols-5 gap-2 text-[9px] font-bold text-blue-700 uppercase">
              <div className="bg-white p-2 rounded-lg shadow-sm border border-blue-100">-1: 80cm</div>
              <div className="bg-white p-2 rounded-lg shadow-sm border border-blue-100">-2: 100cm</div>
              <div className="bg-white p-2 rounded-lg shadow-sm border border-blue-100">-3: 120cm</div>
              <div className="bg-white p-2 rounded-lg shadow-sm border border-blue-100">-4: 160cm</div>
              <div className="bg-white p-2 rounded-lg shadow-sm border border-blue-100">-5: 200cm</div>
            </div>
            <p className="mt-3 text-[10px] text-blue-600 italic font-medium">* Ölçüsü bulunmayan varyantlara otomatik 0 miktar atanır.</p>
          </div>

          <form onSubmit={handleUrlSubmit} className="space-y-6">
            <div>
              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 ml-1">URL ile Analiz</label>
              <div className="flex gap-3">
                <input
                  type="url"
                  className="flex-grow px-6 py-5 bg-slate-50 border-2 border-slate-100 rounded-2xl focus:border-blue-500 focus:bg-white outline-none font-bold text-slate-700 transition-all shadow-inner"
                  placeholder="XML Besleme Adresi"
                  value={state.url}
                  onChange={(e) => setState(prev => ({ ...prev, url: e.target.value }))}
                />
                <button
                  type="submit"
                  disabled={state.loading || !state.url}
                  className="px-10 bg-blue-900 text-white font-black rounded-2xl hover:bg-black disabled:bg-slate-200 transition-all shadow-lg active:scale-95"
                >
                  {state.loading ? <i className="fa-solid fa-circle-notch fa-spin"></i> : "İŞLE"}
                </button>
              </div>
            </div>

            <div className="relative flex items-center gap-4 py-2">
              <div className="flex-grow h-px bg-slate-100"></div>
              <span className="text-[10px] font-black text-slate-300 uppercase">Veya</span>
              <div className="flex-grow h-px bg-slate-100"></div>
            </div>

            <div 
              onClick={() => fileInputRef.current?.click()}
              className="group border-2 border-dashed border-slate-200 rounded-3xl p-10 text-center hover:border-blue-600 hover:bg-blue-50/50 transition-all cursor-pointer"
            >
              <input type="file" ref={fileInputRef} onChange={handleFileUpload} accept=".xml" className="hidden" />
              <i className="fa-solid fa-upload text-3xl text-slate-300 group-hover:text-blue-600 group-hover:scale-110 transition-all mb-4 block"></i>
              <p className="text-sm font-black text-slate-700 uppercase tracking-tight">XML Dosyasını Sürükle veya Seç</p>
            </div>
          </form>
        </section>

        {state.error && (
          <div className="p-6 bg-red-50 border-2 border-red-100 text-red-900 rounded-3xl flex items-center gap-4 animate-bounce">
            <i className="fa-solid fa-triangle-exclamation text-2xl text-red-500"></i>
            <p className="font-bold">{state.error}</p>
          </div>
        )}

        {state.results && (
          <section className="bg-white rounded-[2.5rem] shadow-2xl border border-slate-200 overflow-hidden animate-in slide-in-from-bottom-8 duration-700">
            <div className="p-8 border-b-2 border-slate-50 flex justify-between items-center bg-white/80 backdrop-blur-xl">
              <div>
                <h2 className="font-black text-slate-900 text-2xl tracking-tighter flex items-center gap-3">
                  <i className="fa-solid fa-table-list text-blue-600"></i>
                  Sonuç Önizleme
                </h2>
                <p className="text-[10px] text-slate-400 font-black uppercase tracking-[0.2em] mt-2">
                  {state.results.length} SATIR OLUŞTURULDU (STRICT-5 MAPPING)
                </p>
              </div>
              <button 
                onClick={() => downloadCSV(state.results!, 'sku_mapping_fixed.csv')}
                className="bg-green-600 hover:bg-green-700 text-white px-10 py-4 rounded-2xl font-black text-sm transition-all shadow-xl shadow-green-100 flex items-center gap-3 active:scale-95"
              >
                <i className="fa-solid fa-file-csv text-xl"></i>
                EXCEL/CSV İNDİR
              </button>
            </div>
            
            <div className="max-h-[600px] overflow-y-auto scrollbar-hide">
              <table className="w-full text-left border-collapse">
                <thead className="bg-slate-50 sticky top-0 z-10">
                  <tr>
                    <th className="px-10 py-6 text-[10px] font-black text-slate-400 uppercase tracking-widest border-b">Eşleşen SKU-Varyant</th>
                    <th className="px-10 py-6 text-[10px] font-black text-slate-400 uppercase tracking-widest border-b text-center">Net Miktar</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {state.results.map((row, i) => (
                    <tr key={i} className={`hover:bg-blue-50/30 transition-colors group ${row.QUANTITY === 0 ? 'opacity-40' : ''}`}>
                      <td className="px-10 py-5">
                        <div className="flex items-center gap-3">
                          <span className={`w-2 h-2 rounded-full ${row.QUANTITY > 0 ? 'bg-green-500' : 'bg-slate-300'}`}></span>
                          <span className="font-mono text-sm font-black text-slate-700 group-hover:text-blue-600">{row.SKU}</span>
                        </div>
                      </td>
                      <td className="px-10 py-5 text-center">
                        <div className={`inline-flex items-center px-5 py-2 rounded-xl text-xs font-black ${row.QUANTITY > 0 ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-400'}`}>
                          {row.QUANTITY}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </div>

      <footer className="mt-16 text-center">
        <div className="inline-flex gap-8 text-[9px] text-slate-300 font-black uppercase tracking-[0.5em]">
          <span>Strict Mapping V2</span>
          <span>&bull;</span>
          <span>Zero-Stock Inclusion</span>
          <span>&bull;</span>
          <span>Level-1 Protection</span>
        </div>
      </footer>
    </div>
  );
};

export default App;
