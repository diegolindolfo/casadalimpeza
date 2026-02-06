import React, { useState, useMemo } from 'react';
import { Transaction, TransactionType } from '../types';
import { TYPE_COLORS, TYPE_LABELS } from '../constants';
import { Download, Upload, Trash2, Search, ArrowUpCircle, ArrowDownCircle, SlidersHorizontal, ChevronLeft, ChevronRight } from 'lucide-react';
import { exportCSV, parseCSV } from '../services/storageService';

interface Props {
  transactions: Transaction[];
  onDelete: (id: string) => void;
  onImport: (newTransactions: Transaction[]) => void;
}

const TransactionList: React.FC<Props> = ({ transactions, onDelete, onImport }) => {
  const [filterType, setFilterType] = useState<TransactionType | 'ALL'>('ALL');
  
  // Helper to get local YYYY-MM-DD
  const getLocalISO = (date: Date) => {
    const offset = date.getTimezoneOffset() * 60000;
    return new Date(date.getTime() - offset).toISOString().split('T')[0];
  };

  // Initialize with current month using local time
  const [startDate, setStartDate] = useState(() => {
    const date = new Date();
    const firstDay = new Date(date.getFullYear(), date.getMonth(), 1);
    return getLocalISO(firstDay);
  });
  
  const [endDate, setEndDate] = useState(() => {
    const date = new Date();
    const lastDay = new Date(date.getFullYear(), date.getMonth() + 1, 0);
    return getLocalISO(lastDay);
  });
  
  const [searchTerm, setSearchTerm] = useState('');

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (evt) => {
        const text = evt.target?.result as string;
        if (text) {
          const parsed = parseCSV(text);
          if (parsed.length > 0) {
            onImport(parsed);
            alert(`${parsed.length} transações importadas com sucesso!`);
          } else {
            alert('Nenhuma transação válida encontrada ou formato incorreto.');
          }
        }
      };
      reader.readAsText(file);
    }
  };

  const handleMonthChange = (direction: -1 | 1) => {
    if (!startDate) return;
    const [y, m, d] = startDate.split('-').map(Number);
    const currentStart = new Date(y, m - 1, d); // Local Date
    
    // Move to first day of next/prev month
    const newDate = new Date(currentStart.getFullYear(), currentStart.getMonth() + direction, 1);
    
    // Set start to 1st of that month
    const newStart = getLocalISO(newDate);
    
    // Set end to last day of that month
    const lastDay = new Date(newDate.getFullYear(), newDate.getMonth() + 1, 0);
    const newEnd = getLocalISO(lastDay);

    setStartDate(newStart);
    setEndDate(newEnd);
  };

  // Helper to parse string date correctly ignoring timezone
  const parseDateString = (dateStr: string) => {
    const [y, m, d] = dateStr.split('-').map(Number);
    return new Date(y, m - 1, d);
  };

  const filteredData = useMemo(() => {
    return transactions.filter(t => {
      const matchesType = filterType === 'ALL' || t.type === filterType;
      const matchesStart = !startDate || t.date >= startDate;
      const matchesEnd = !endDate || t.date <= endDate;
      const matchesSearch = t.description.toLowerCase().includes(searchTerm.toLowerCase());
      return matchesType && matchesStart && matchesEnd && matchesSearch;
    }).sort((a, b) => {
      // String comparison for YYYY-MM-DD works correctly and is faster/safer than Date parsing
      if (a.date < b.date) return 1;
      if (a.date > b.date) return -1;
      return 0;
    });
  }, [transactions, filterType, startDate, endDate, searchTerm]);

  // Helper to format date header
  const formatDateHeader = (dateStr: string) => {
    const date = parseDateString(dateStr);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const yesterday = new Date(today);
    yesterday.setDate(today.getDate() - 1);

    if (date.getTime() === today.getTime()) return 'Hoje';
    if (date.getTime() === yesterday.getTime()) return 'Ontem';
    return date.toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', weekday: 'short' });
  };

  const formatDateTable = (dateStr: string) => {
     const date = parseDateString(dateStr);
     return {
         day: date.getDate().toString().padStart(2, '0'),
         month: date.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', ''),
         year: date.getFullYear()
     };
  };

  return (
    <div className="space-y-6 animate-fade-in">
      
      {/* Controls Bar */}
      <div className="bg-white rounded-[2rem] p-6 shadow-sm border border-gray-100 flex flex-col xl:flex-row gap-4 xl:gap-6 justify-between items-center">
        
        {/* Search */}
        <div className="relative w-full xl:w-80 group">
            <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 group-focus-within:text-blue-500 transition-colors" size={20} />
            <input 
                type="text" 
                placeholder="Buscar transação..." 
                className="w-full pl-12 pr-4 py-3.5 bg-gray-50 border border-transparent rounded-2xl text-gray-700 focus:bg-white focus:border-blue-200 focus:ring-4 focus:ring-blue-50/50 transition-all outline-none font-medium placeholder-gray-400"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
            />
        </div>

        {/* Filters Row - Responsive Grid */}
        <div className="flex flex-col md:flex-row items-center gap-3 w-full xl:w-auto">
             
             {/* Month Navigation & Date Range */}
             <div className="flex items-center gap-2 bg-gray-50 p-1.5 rounded-2xl w-full md:w-auto">
                <button 
                  onClick={() => handleMonthChange(-1)}
                  className="p-2.5 bg-white text-gray-500 rounded-xl hover:text-blue-600 hover:shadow-sm transition-all active:scale-95 shadow-sm border border-gray-100"
                >
                  <ChevronLeft size={18} />
                </button>
                
                <div className="flex-1 flex gap-2 items-center px-2">
                    <input 
                        type="date" 
                        className="w-[105px] bg-transparent border-none text-xs font-semibold text-gray-600 focus:ring-0 cursor-pointer outline-none p-0 text-center"
                        value={startDate}
                        onChange={(e) => setStartDate(e.target.value)}
                    />
                    <span className="text-gray-300 font-light">|</span>
                    <input 
                        type="date" 
                        className="w-[105px] bg-transparent border-none text-xs font-semibold text-gray-600 focus:ring-0 cursor-pointer outline-none p-0 text-center"
                        value={endDate}
                        onChange={(e) => setEndDate(e.target.value)}
                    />
                </div>

                <button 
                  onClick={() => handleMonthChange(1)}
                  className="p-2.5 bg-white text-gray-500 rounded-xl hover:text-blue-600 hover:shadow-sm transition-all active:scale-95 shadow-sm border border-gray-100"
                >
                  <ChevronRight size={18} />
                </button>
             </div>

             <div className="flex items-center gap-2 px-4 py-3.5 bg-gray-50 rounded-2xl hover:bg-gray-100 transition-colors cursor-pointer relative w-full md:w-auto">
                <SlidersHorizontal className="text-gray-400" size={18} />
                <select 
                    className="bg-transparent border-none text-sm font-semibold text-gray-600 focus:ring-0 cursor-pointer outline-none w-full appearance-none pr-8"
                    value={filterType}
                    onChange={(e) => setFilterType(e.target.value as TransactionType | 'ALL')}
                >
                    <option value="ALL">Todas Categorias</option>
                    {Object.values(TransactionType).map(t => (
                        <option key={t} value={t}>{t}</option>
                    ))}
                </select>
            </div>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-3 w-full xl:w-auto justify-end">
            <button 
              onClick={() => exportCSV(transactions)}
              className="flex-1 xl:flex-none justify-center flex items-center gap-2 p-3.5 text-gray-500 bg-white border border-gray-200 hover:bg-gray-50 hover:text-gray-700 rounded-2xl transition-colors shadow-sm font-medium text-sm"
              title="Exportar CSV"
            >
              <Download size={20} />
            </button>
            <label className="flex-1 xl:flex-none justify-center flex items-center gap-2 p-3.5 text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-2xl cursor-pointer transition-colors shadow-sm border border-blue-100 font-medium text-sm" title="Importar CSV">
              <Upload size={20} />
              <input type="file" accept=".csv" onChange={handleFileUpload} className="hidden" />
            </label>
        </div>
      </div>

      {/* MOBILE CARD VIEW */}
      <div className="md:hidden space-y-2">
        {filteredData.length > 0 ? filteredData.map((t, index) => {
          const isNewDay = index === 0 || t.date !== filteredData[index - 1].date;
          
          return (
            <React.Fragment key={t.id}>
              {/* Date Separator */}
              {isNewDay && (
                <div className="flex items-center gap-3 py-4 px-2">
                  <div className="h-px flex-1 bg-gray-200"></div>
                  <span className="text-xs font-bold text-gray-400 uppercase tracking-wider bg-[#F2F4F8] px-2">
                    {formatDateHeader(t.date)}
                  </span>
                  <div className="h-px flex-1 bg-gray-200"></div>
                </div>
              )}

              <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 relative group active:scale-[0.98] transition-transform">
                <div className="flex justify-between items-start mb-2">
                    <div className="flex items-center gap-2">
                       <span className={`w-2 h-2 rounded-full ${t.type === TransactionType.VENDA ? 'bg-emerald-400' : t.type === TransactionType.DESPESA ? 'bg-rose-400' : 'bg-blue-400'}`}></span>
                       <span className="text-xs font-bold text-gray-500 uppercase tracking-wide">
                        {TYPE_LABELS[t.type]}
                       </span>
                    </div>
                    <button 
                      onClick={() => onDelete(t.id)}
                      className="text-gray-300 hover:text-rose-500 p-1"
                    >
                      <Trash2 size={16} />
                    </button>
                </div>
                
                <div className="flex justify-between items-end">
                   <p className="text-gray-800 font-medium text-base leading-snug w-2/3">{t.description}</p>
                   
                   <div className={`flex items-center gap-1 ${t.type === TransactionType.VENDA ? 'text-emerald-600' : 'text-gray-900'}`}>
                      <span className="font-bold text-lg">
                          {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(t.value)}
                      </span>
                   </div>
                </div>
              </div>
            </React.Fragment>
          );
        }) : (
          <div className="text-center py-10 bg-white rounded-[2rem] border border-gray-100 border-dashed">
             <div className="bg-gray-50 p-4 rounded-full inline-block mb-3">
                <Search size={24} className="text-gray-300" />
             </div>
             <p className="text-gray-400 font-medium">Nenhuma transação neste período</p>
          </div>
        )}
      </div>

      {/* DESKTOP TABLE VIEW */}
      <div className="hidden md:block bg-white rounded-[2rem] shadow-sm border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50/50 text-gray-400 text-xs uppercase tracking-widest border-b border-gray-100">
                <th className="px-8 py-6 font-bold">Data</th>
                <th className="px-6 py-6 font-bold">Categoria</th>
                <th className="px-6 py-6 font-bold">Descrição</th>
                <th className="px-8 py-6 font-bold text-right">Valor</th>
                <th className="px-6 py-6 font-bold text-center"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {filteredData.length > 0 ? filteredData.map((t) => {
                 const { day, month, year } = formatDateTable(t.date);
                 return (
                    <tr key={t.id} className="hover:bg-blue-50/30 transition-colors group">
                    <td className="px-8 py-5">
                        <div className="flex flex-col">
                            <span className="text-gray-900 font-bold text-sm">
                                {day} {month}
                            </span>
                            <span className="text-gray-400 text-xs">
                                {year}
                            </span>
                        </div>
                    </td>
                    <td className="px-6 py-5">
                        <span className={`inline-flex items-center px-3 py-1.5 rounded-xl text-xs font-bold border ${TYPE_COLORS[t.type]}`}>
                        {TYPE_LABELS[t.type]}
                        </span>
                    </td>
                    <td className="px-6 py-5 text-sm text-gray-700 font-medium max-w-xs truncate">
                        {t.description}
                    </td>
                    <td className="px-8 py-5 text-right">
                        <div className={`flex items-center justify-end gap-2 ${t.type === TransactionType.VENDA ? 'text-emerald-600' : 'text-gray-900'}`}>
                            {t.type === TransactionType.VENDA ? <ArrowUpCircle size={16} className="text-emerald-400" /> : <ArrowDownCircle size={16} className="text-gray-300" />}
                            <span className="font-bold text-base">
                                {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(t.value)}
                            </span>
                        </div>
                    </td>
                    <td className="px-6 py-5 text-center">
                        <button 
                        onClick={() => onDelete(t.id)}
                        className="text-gray-300 hover:text-rose-500 hover:bg-rose-50 p-2.5 rounded-xl transition-all opacity-0 group-hover:opacity-100"
                        title="Excluir"
                        >
                        <Trash2 size={18} />
                        </button>
                    </td>
                    </tr>
                 );
              }) : (
                <tr>
                  <td colSpan={5} className="px-6 py-20 text-center">
                    <div className="flex flex-col items-center justify-center text-gray-400">
                        <div className="bg-gray-50 p-4 rounded-full mb-3">
                            <Search size={32} className="text-gray-300" />
                        </div>
                        <p className="font-medium">Nenhuma transação encontrada</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default TransactionList;