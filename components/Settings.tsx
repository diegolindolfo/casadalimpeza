import React, { useState, useEffect } from 'react';
import { Save, RotateCcw, HelpCircle, FileSpreadsheet, Link as LinkIcon, AlertCircle, Zap, CloudLightning, Copy, Check, RefreshCw } from 'lucide-react';
import { getSyncUrl, saveSyncUrl, resetSyncUrl, getFastSync, saveFastSync, getScriptUrl, saveScriptUrl, resetScriptUrl, getAutoSync, saveAutoSync } from '../services/storageService';

const Settings: React.FC = () => {
  const [url, setUrl] = useState('');
  const [scriptUrl, setScriptUrl] = useState('');
  const [isFastSync, setIsFastSync] = useState(false);
  const [isAutoSync, setIsAutoSync] = useState(false);
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setUrl(getSyncUrl());
    setIsFastSync(getFastSync());
    setIsAutoSync(getAutoSync());
    setScriptUrl(getScriptUrl());
  }, []);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim()) {
      setMessage({ text: 'A URL de leitura não pode estar vazia.', type: 'error' });
      return;
    }
    
    if (!url.includes('docs.google.com') || !url.includes('output=csv')) {
        if(!window.confirm("A URL de leitura parece não ser um link CSV válido. Deseja salvar mesmo assim?")) {
            return;
        }
    }

    saveSyncUrl(url.trim());
    saveScriptUrl(scriptUrl.trim());
    saveFastSync(isFastSync);
    saveAutoSync(isAutoSync);
    setMessage({ text: 'Todas as configurações foram salvas!', type: 'success' });
    
    setTimeout(() => setMessage(null), 3000);
  };

  const handleReset = () => {
    if (window.confirm('Restaurar configurações originais?')) {
      const defaultUrl = resetSyncUrl();
      setUrl(defaultUrl);
      
      const defaultScript = resetScriptUrl();
      setScriptUrl(defaultScript);
      
      saveFastSync(false);
      setIsFastSync(false);
      saveAutoSync(false);
      setIsAutoSync(false);
      setMessage({ text: 'Padrões restaurados.', type: 'success' });
      setTimeout(() => setMessage(null), 3000);
    }
  };

  const codeSnippet = `function doPost(e) {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
  var data = JSON.parse(e.postData.contents);
  // Formata o valor para o padrão brasileiro (opcional, ou envie raw)
  // sheet.appendRow([data.date, data.type, data.description, data.value]);
  sheet.appendRow([data.date, data.type, data.description, data.value]);
  return ContentService.createTextOutput("Sucesso");
}`;

  const handleCopyCode = () => {
    navigator.clipboard.writeText(codeSnippet);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-fade-in pb-10">
      
      {/* Main Settings Card */}
      <div className="bg-white p-8 rounded-[2rem] shadow-sm border border-gray-100">
        <div className="flex items-center gap-4 mb-8">
          <div className="p-3 bg-blue-50 rounded-2xl text-blue-600">
            <FileSpreadsheet size={28} />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-gray-800">Conexão de Dados</h2>
            <p className="text-gray-400">Gerencie a leitura e escrita na planilha</p>
          </div>
        </div>

        <form onSubmit={handleSave} className="space-y-8">
          {/* Read URL */}
          <div>
            <label className="flex items-center gap-2 text-sm font-semibold text-gray-700 mb-3">
              <LinkIcon size={16} className="text-gray-400" />
              URL de Leitura (CSV Público)
            </label>
            <div className="relative group">
              <input
                type="text"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://docs.google.com/spreadsheets/..."
                className="w-full p-4 pr-12 text-sm bg-gray-50 border border-transparent rounded-2xl text-gray-600 focus:bg-white focus:border-blue-200 focus:ring-4 focus:ring-blue-50/50 outline-none transition-all font-mono shadow-inner"
              />
            </div>
          </div>

          {/* Write URL */}
          <div>
            <div className="flex items-center gap-2 mb-3">
                 <label className="flex items-center gap-2 text-sm font-semibold text-gray-700">
                    <CloudLightning size={16} className="text-amber-500" />
                    URL de Escrita (Google Apps Script)
                </label>
                <span className="text-[10px] bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full font-bold">Opcional</span>
            </div>
            
            <div className="relative group">
              <input
                type="text"
                value={scriptUrl}
                onChange={(e) => setScriptUrl(e.target.value)}
                placeholder="Cole a URL do seu Web App aqui..."
                className="w-full p-4 pr-12 text-sm bg-gray-50 border border-transparent rounded-2xl text-gray-600 focus:bg-white focus:border-amber-200 focus:ring-4 focus:ring-amber-50/50 outline-none transition-all font-mono shadow-inner"
              />
            </div>
            <p className="mt-3 text-xs text-gray-400">
              Permite salvar novas transações diretamente na planilha. Veja tutorial abaixo.
            </p>
          </div>

          <div className="pt-2 border-t border-gray-50 space-y-6">
             
             {/* Fast Sync */}
             <div className="flex items-center justify-between">
                <div className="flex gap-4">
                     <div className={`p-2.5 rounded-xl ${isFastSync ? 'bg-indigo-100 text-indigo-600' : 'bg-gray-100 text-gray-400'} transition-colors`}>
                        <Zap size={24} fill={isFastSync ? "currentColor" : "none"} />
                     </div>
                     <div>
                         <p className="font-bold text-gray-800">Sincronização Rápida</p>
                         <p className="text-sm text-gray-400">Pular confirmação ao clicar em "Sincronizar".</p>
                     </div>
                </div>
                
                <label className="relative inline-flex items-center cursor-pointer">
                    <input 
                        type="checkbox" 
                        className="sr-only peer" 
                        checked={isFastSync}
                        onChange={(e) => setIsFastSync(e.target.checked)}
                    />
                    <div className="w-14 h-8 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-indigo-100 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[4px] after:left-[4px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-6 after:w-6 after:transition-all peer-checked:bg-indigo-600"></div>
                </label>
             </div>

             {/* Auto Sync */}
             <div className="flex items-center justify-between">
                <div className="flex gap-4">
                     <div className={`p-2.5 rounded-xl ${isAutoSync ? 'bg-emerald-100 text-emerald-600' : 'bg-gray-100 text-gray-400'} transition-colors`}>
                        <RefreshCw size={24} className={isAutoSync ? "animate-spin-slow" : ""} />
                     </div>
                     <div>
                         <p className="font-bold text-gray-800">Sincronização Automática</p>
                         <p className="text-sm text-gray-400">Atualizar em segundo plano (ao abrir e a cada 5 min).</p>
                     </div>
                </div>
                
                <label className="relative inline-flex items-center cursor-pointer">
                    <input 
                        type="checkbox" 
                        className="sr-only peer" 
                        checked={isAutoSync}
                        onChange={(e) => setIsAutoSync(e.target.checked)}
                    />
                    <div className="w-14 h-8 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-emerald-100 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[4px] after:left-[4px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-6 after:w-6 after:transition-all peer-checked:bg-emerald-500"></div>
                </label>
             </div>

          </div>

          {message && (
            <div className={`p-4 rounded-2xl text-sm font-medium flex items-center gap-3 animate-in fade-in slide-in-from-top-2 ${message.type === 'success' ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' : 'bg-rose-50 text-rose-700 border border-rose-100'}`}>
              <div className={`w-2 h-2 rounded-full ${message.type === 'success' ? 'bg-emerald-500' : 'bg-rose-500'}`}></div>
              {message.text}
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-4 pt-4 border-t border-gray-50">
            <button
              type="submit"
              className="flex items-center justify-center gap-2 bg-slate-900 hover:bg-slate-800 text-white px-8 py-3.5 rounded-2xl transition-all shadow-lg shadow-slate-200 active:scale-95 font-semibold"
            >
              <Save size={18} />
              Salvar Alterações
            </button>
            
            <button
              type="button"
              onClick={handleReset}
              className="flex items-center justify-center gap-2 bg-white hover:bg-gray-50 text-gray-500 border border-gray-200 px-6 py-3.5 rounded-2xl transition-colors font-semibold hover:text-gray-700"
            >
              <RotateCcw size={18} />
              Restaurar
            </button>
          </div>
        </form>
      </div>

      {/* Write Integration Tutorial */}
      <div className="bg-amber-50 border border-amber-100 p-8 rounded-[2rem]">
         <div className="flex items-start gap-5 mb-6">
            <div className="bg-white p-3 rounded-2xl shadow-sm text-amber-500">
               <CloudLightning size={24} />
            </div>
            <div>
              <h3 className="text-lg font-bold text-amber-900">Como ativar a gravação na planilha?</h3>
              <p className="text-amber-700/80 text-sm mt-1">Siga estes passos para permitir que o app escreva no Google Sheets.</p>
            </div>
         </div>

         <div className="space-y-4">
             <div className="bg-white/50 p-4 rounded-2xl border border-amber-100/50">
                <span className="font-bold text-amber-900 text-sm block mb-1">1. Crie o Script</span>
                <p className="text-sm text-amber-800">Na sua planilha, vá em <span className="font-semibold">Extensões {'>'} Apps Script</span>. Apague tudo e cole:</p>
             </div>

             <div className="relative group">
                 <pre className="bg-slate-900 text-slate-300 p-4 rounded-2xl text-xs font-mono overflow-x-auto border border-slate-700">
                    {codeSnippet}
                 </pre>
                 <button 
                    onClick={handleCopyCode}
                    className="absolute top-2 right-2 p-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg transition-colors"
                    title="Copiar código"
                 >
                    {copied ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />}
                 </button>
             </div>

             <div className="bg-white/50 p-4 rounded-2xl border border-amber-100/50 space-y-2">
                <div>
                    <span className="font-bold text-amber-900 text-sm block mb-1">2. Implante como Web App</span>
                    <p className="text-sm text-amber-800">Clique em <span className="font-semibold">Implantar {'>'} Nova implantação</span>.</p>
                </div>
                <ul className="text-xs text-amber-800 list-disc ml-4 space-y-1">
                    <li>Selecione o tipo: <span className="font-semibold">App da Web</span>.</li>
                    <li>Em "Quem pode acessar", escolha: <span className="font-semibold">Qualquer pessoa (Anyone)</span>.</li>
                    <li>Clique em Implantar e copie a URL gerada.</li>
                </ul>
             </div>

             <div className="bg-white/50 p-4 rounded-2xl border border-amber-100/50">
                <span className="font-bold text-amber-900 text-sm block mb-1">3. Configurar</span>
                <p className="text-sm text-amber-800">Cole a URL no campo "URL de Escrita" acima e salve.</p>
             </div>
         </div>
      </div>
    </div>
  );
};

export default Settings;