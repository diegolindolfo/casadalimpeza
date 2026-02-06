import React, { useState, useEffect, useRef } from 'react';
import { LayoutDashboard, Receipt, Plus, ShieldCheck, RefreshCw, CheckCircle2, Settings as SettingsIcon, AlertTriangle, X, CloudUpload, Menu } from 'lucide-react';
import Dashboard from './components/Dashboard';
import TransactionList from './components/TransactionList';
import TransactionForm from './components/TransactionForm';
import Settings from './components/Settings';
import { Transaction } from './types';
import { getStoredTransactions, saveTransactions, fetchFromGoogleSheets, getLastSyncTime, saveLastSyncTime, getFastSync, getScriptUrl, saveToGoogleSheets, getAutoSync } from './services/storageService';

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'transactions' | 'settings'>('dashboard');
  const [showForm, setShowForm] = useState(false);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSync, setLastSync] = useState<string | null>(null);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const syncIntervalRef = useRef<number | null>(null);
  
  // Notification State
  const [toast, setToast] = useState<{message: string, type: 'success' | 'error' | 'info'} | null>(null);

  const showToast = (message: string, type: 'success' | 'error' | 'info') => {
      setToast({ message, type });
      setTimeout(() => setToast(null), 4000); // Auto dismiss
  };

  // Sync Logic
  const handleSyncGoogleSheets = async (isAuto = false) => {
    if (!window.navigator.onLine) {
      if (!isAuto) showToast("Você está offline. Conecte-se à internet.", 'error');
      return;
    }
    
    // Check Preferences
    const fastSync = getFastSync();
    
    // If not auto and not fast sync, ask for confirmation
    if (!isAuto && !fastSync) {
        if (!window.confirm("Isso irá substituir os dados atuais pelos dados da planilha do Google. Deseja continuar?")) {
            return;
        }
    }

    if (!isAuto) setIsSyncing(true);
    
    try {
      const sheetData = await fetchFromGoogleSheets();
      if (sheetData.length === 0) {
        if(!isAuto) showToast("Nenhum dado encontrado ou formato inválido.", 'error');
      } else {
        setTransactions(sheetData);
        saveTransactions(sheetData);
        const newTime = saveLastSyncTime();
        setLastSync(newTime);
        
        if (!isAuto) {
            const total = sheetData.reduce((acc, curr) => acc + curr.value, 0);
            const formattedTotal = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(total);
            showToast(`Sincronizado! ${sheetData.length} registros`, 'success');
        } else {
            console.log("Auto-sync completed successfully");
        }
      }
    } catch (error) {
      if (!isAuto) showToast("Erro ao sincronizar. Verifique a URL nas Configurações.", 'error');
    } finally {
      if (!isAuto) setIsSyncing(false);
    }
  };

  useEffect(() => {
    // Load initial data
    const data = getStoredTransactions();
    setTransactions(data);
    setLastSync(getLastSyncTime());

    // Auto Sync on Mount
    if (getAutoSync()) {
        handleSyncGoogleSheets(true);
        const intervalId = window.setInterval(() => {
            handleSyncGoogleSheets(true);
        }, 5 * 60 * 1000);
        syncIntervalRef.current = intervalId;
    }

    return () => {
        if (syncIntervalRef.current) clearInterval(syncIntervalRef.current);
    };
  }, []);

  const handleSaveTransaction = async (newTransaction: Omit<Transaction, 'id' | 'createdAt'>) => {
    const transaction: Transaction = {
      ...newTransaction,
      id: crypto.randomUUID(),
      createdAt: Date.now(),
    };
    
    const updated = [transaction, ...transactions];
    setTransactions(updated);
    saveTransactions(updated);

    const scriptUrl = getScriptUrl();
    if (scriptUrl) {
        showToast('Salvando na planilha...', 'info');
        try {
            await saveToGoogleSheets(transaction);
            showToast('Salvo no App e na Planilha!', 'success');
        } catch (e) {
            showToast('Salvo no App, mas falhou na Planilha.', 'error');
        }
    } else {
        showToast('Transação salva localmente.', 'success');
    }
  };

  const handleDeleteTransaction = (id: string) => {
    if (window.confirm('Tem certeza que deseja excluir esta transação? (Isso não remove da planilha do Google)')) {
      const updated = transactions.filter(t => t.id !== id);
      setTransactions(updated);
      saveTransactions(updated);
      showToast('Transação removida do App.', 'info');
    }
  };

  const handleImport = (imported: Transaction[]) => {
    const updated = [...transactions, ...imported];
    setTransactions(updated);
    saveTransactions(updated);
    showToast(`${imported.length} itens importados!`, 'success');
  };

  const handleNavClick = (tab: 'dashboard' | 'transactions' | 'settings') => {
      setActiveTab(tab);
      setIsMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen flex flex-col md:flex-row font-sans bg-[#F2F4F8] text-gray-800">
      
      {/* Toast Notification */}
      {toast && (
          <div className="fixed top-4 left-1/2 transform -translate-x-1/2 md:left-auto md:right-8 md:translate-x-0 z-[60] animate-in fade-in slide-in-from-top-4 w-[90%] md:w-auto">
              <div className={`flex items-center gap-3 px-6 py-4 rounded-2xl shadow-2xl backdrop-blur-md border ${
                  toast.type === 'success' ? 'bg-emerald-900/95 text-white border-emerald-700' :
                  toast.type === 'error' ? 'bg-rose-900/95 text-white border-rose-700' :
                  'bg-slate-900/95 text-white border-slate-700'
              }`}>
                  {toast.type === 'success' && <CheckCircle2 size={20} className="text-emerald-400 flex-shrink-0" />}
                  {toast.type === 'error' && <AlertTriangle size={20} className="text-rose-400 flex-shrink-0" />}
                  {toast.type === 'info' && <CloudUpload size={20} className="text-blue-400 flex-shrink-0" />}
                  <span className="font-medium text-sm truncate">{toast.message}</span>
                  <button onClick={() => setToast(null)} className="ml-auto opacity-50 hover:opacity-100 p-1">
                      <X size={16} />
                  </button>
              </div>
          </div>
      )}

      {/* Mobile Overlay */}
      {isMobileMenuOpen && (
        <div 
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-30 md:hidden animate-fade-in"
            onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar Navigation - Responsive Drawer */}
      <aside className={`
            fixed md:relative inset-y-0 left-0 z-40
            w-[280px] md:w-72 bg-white flex flex-col border-r border-gray-100
            transform transition-transform duration-300 ease-in-out shadow-2xl md:shadow-none
            ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
      `}>
        <div className="p-8 pb-4">
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-4">
                <div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-xl flex items-center justify-center shadow-lg shadow-blue-200">
                <ShieldCheck size={20} className="text-white" />
                </div>
                <div>
                <h1 className="text-xl font-bold text-gray-900 leading-none">Casa da</h1>
                <span className="text-sm font-medium text-gray-500">Limpeza</span>
                </div>
            </div>
            {/* Close button for mobile inside sidebar */}
            <button 
                onClick={() => setIsMobileMenuOpen(false)}
                className="md:hidden p-2 text-gray-400 hover:text-gray-600"
            >
                <X size={20} />
            </button>
          </div>
          
          <nav className="space-y-2">
            <button 
              onClick={() => handleNavClick('dashboard')}
              className={`w-full flex items-center gap-4 px-5 py-4 rounded-2xl transition-all duration-300 group ${
                activeTab === 'dashboard' 
                ? 'bg-slate-900 text-white shadow-xl shadow-slate-200' 
                : 'text-gray-500 hover:bg-slate-50'
              }`}
            >
              <LayoutDashboard size={22} className={activeTab === 'dashboard' ? 'text-blue-400' : 'text-gray-400 group-hover:text-slate-600'} />
              <span className="font-semibold tracking-wide">Dashboard</span>
            </button>
            
            <button 
              onClick={() => handleNavClick('transactions')}
              className={`w-full flex items-center gap-4 px-5 py-4 rounded-2xl transition-all duration-300 group ${
                activeTab === 'transactions' 
                ? 'bg-slate-900 text-white shadow-xl shadow-slate-200' 
                : 'text-gray-500 hover:bg-slate-50'
              }`}
            >
              <Receipt size={22} className={activeTab === 'transactions' ? 'text-emerald-400' : 'text-gray-400 group-hover:text-slate-600'} />
              <span className="font-semibold tracking-wide">Transações</span>
            </button>

            <button 
              onClick={() => handleNavClick('settings')}
              className={`w-full flex items-center gap-4 px-5 py-4 rounded-2xl transition-all duration-300 group ${
                activeTab === 'settings' 
                ? 'bg-slate-900 text-white shadow-xl shadow-slate-200' 
                : 'text-gray-500 hover:bg-slate-50'
              }`}
            >
              <SettingsIcon size={22} className={activeTab === 'settings' ? 'text-indigo-400' : 'text-gray-400 group-hover:text-slate-600'} />
              <span className="font-semibold tracking-wide">Ajustes</span>
            </button>
          </nav>
        </div>

        <div className="mt-auto p-8">
          <div className="bg-slate-50 p-5 rounded-3xl border border-slate-100">
             <div className="flex justify-between items-center mb-3">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Status Sync</span>
                {lastSync && <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>}
             </div>
             
             {lastSync ? (
                <div className="mb-4">
                  <p className="text-2xl font-bold text-slate-700">{lastSync.split(',')[1].trim().slice(0, 5)}</p>
                  <p className="text-xs text-slate-400">{lastSync.split(',')[0]}</p>
                </div>
             ) : (
                <p className="text-xs text-slate-400 mb-4">Nunca sincronizado</p>
             )}

            <button 
                onClick={() => handleSyncGoogleSheets(false)}
                disabled={isSyncing}
                className={`w-full flex items-center justify-center gap-2 py-3 rounded-xl transition-all text-sm font-semibold shadow-sm ${
                    isSyncing 
                    ? 'bg-slate-200 text-slate-500 cursor-wait' 
                    : 'bg-white border border-slate-200 text-slate-700 hover:border-slate-300 hover:shadow-md'
                }`}
            >
                <RefreshCw size={16} className={isSyncing ? "animate-spin" : ""} />
                {isSyncing ? 'Buscando...' : 'Sincronizar'}
            </button>
          </div>
           <p className="mt-6 text-[10px] text-slate-300 text-center font-medium">CASA DA LIMPEZA v1.6</p>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col h-screen overflow-hidden relative transition-all duration-300">
        
        {/* Mobile Topbar */}
        <header className="bg-white/90 backdrop-blur-md sticky top-0 z-20 border-b border-gray-100 p-4 md:hidden flex justify-between items-center shadow-sm">
            <div className="flex items-center gap-3">
                <button 
                    onClick={() => setIsMobileMenuOpen(true)}
                    className="p-2 -ml-2 text-gray-600 hover:bg-gray-100 rounded-xl transition-colors"
                >
                    <Menu size={24} />
                </button>
                <div className="flex items-center gap-2">
                    <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
                        <ShieldCheck size={16} className="text-white" />
                    </div>
                    <span className="font-bold text-gray-800">Casa da Limpeza</span>
                </div>
            </div>
            <div className="flex gap-2">
                 <button 
                    onClick={() => handleSyncGoogleSheets(false)}
                    className={`p-2 bg-slate-100 text-slate-600 rounded-xl ${isSyncing ? 'opacity-50' : ''}`}
                >
                    <RefreshCw size={20} className={isSyncing ? "animate-spin" : ""} />
                </button>
                <button 
                    onClick={() => setShowForm(true)}
                    className="p-2 bg-blue-600 text-white rounded-xl shadow-lg shadow-blue-200 active:scale-95 transition-transform"
                >
                    <Plus size={20} />
                </button>
            </div>
        </header>

        {/* Content Scroll Area */}
        <div className="flex-1 overflow-y-auto p-4 md:p-10 scrollbar-hide">
            <div className="max-w-6xl mx-auto space-y-6 md:space-y-8 pb-20 md:pb-0">
                {/* Desktop Header Title */}
                <div className="flex justify-between items-end hidden md:flex">
                    <div>
                        <h2 className="text-3xl font-bold text-gray-900 tracking-tight">
                            {activeTab === 'dashboard' ? 'Visão Geral' : activeTab === 'settings' ? 'Configurações' : 'Transações'}
                        </h2>
                        <p className="text-gray-400 font-medium mt-1">
                            {activeTab === 'dashboard' ? 'Acompanhe o desempenho da empresa.' : 'Gerencie seus registros financeiros.'}
                        </p>
                    </div>
                    
                    {activeTab !== 'settings' && (
                        <button 
                            onClick={() => setShowForm(true)}
                            className="flex items-center gap-2 bg-slate-900 hover:bg-slate-800 text-white px-6 py-3 rounded-2xl shadow-xl shadow-slate-200 transition-all active:scale-95 group"
                        >
                            <div className="bg-slate-700 rounded-full p-1 group-hover:bg-slate-600 transition-colors">
                                <Plus size={14} />
                            </div>
                            <span className="font-semibold pr-1">Nova Transação</span>
                        </button>
                    )}
                </div>

                {activeTab === 'dashboard' ? (
                    <Dashboard transactions={transactions} />
                ) : activeTab === 'settings' ? (
                    <Settings />
                ) : (
                    <TransactionList 
                        transactions={transactions} 
                        onDelete={handleDeleteTransaction} 
                        onImport={handleImport}
                    />
                )}
            </div>
        </div>
      </main>

      {/* Modal Form */}
      {showForm && (
        <TransactionForm 
            onSave={handleSaveTransaction} 
            onClose={() => setShowForm(false)} 
        />
      )}
    </div>
  );
};

export default App;