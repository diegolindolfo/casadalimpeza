import React, { useState, useMemo } from 'react';
import { Transaction, TransactionType } from '../types';
import { TYPE_COLORS, TYPE_LABELS } from '../constants';
import { Download, Upload, Filter, Trash2, Search, ArrowUpCircle, ArrowDownCircle, SlidersHorizontal } from 'lucide-react';
import { exportCSV, parseCSV } from '../services/storageService';

interface Props {
  transactions: Transaction[];
  onDelete: (id: string) => void;
  onImport: (newTransactions: Transaction[]) => void;
}

const TransactionList: React.FC<Props> = ({ transactions, onDelete, onImport }) => {
  const [filterType, setFilterType] = useState<TransactionType | 'ALL'>('ALL');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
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

  const filteredData = useMemo(() => {
    return transactions.filter(t => {
      const matchesType = filterType === 'ALL' || t.type === filterType;
      const matchesStart = !startDate || t.date >= startDate;
      const matchesEnd = !endDate || t.date <= endDate;
      const matchesSearch = t.description.toLowerCase().includes(searchTerm.toLowerCase());
      return matchesType && matchesStart && matchesEnd && matchesSearch;
    }).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [transactions, filterType, startDate, endDate, searchTerm]);

  return (
    <div className="space-y-6 animate-fade-in">
      
      {/* Controls Bar */}
      <div className="bg-white rounded-[2rem] p-6 shadow-sm border border-gray-100 flex flex-col xl:flex-row gap-6 justify-between items-center">
        
        {/* Search */}
        <div className="relative w-full xl:w-96 group">
            <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 group-focus-within:text-blue-500 transition-colors" size={20} />
            <input 
                type="text" 
                placeholder="Buscar transação..." 
                className="w-full pl-12 pr-4 py-3.5 bg-gray-50 border border-transparent rounded-2xl text-gray-700 focus:bg-white focus:border-blue-200 focus:ring-4 focus:ring-blue-50/50 transition-all outline-none font-medium placeholder-gray-400"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
            />
        </div>

        {/* Filters Row */}
        <div className="flex flex-wrap items-center gap-3 w-full xl:w-auto">
             <div className="flex items-center gap-2 px-4 py-3.5 bg-gray-50 rounded-2xl flex-1 md:flex-none hover:bg-gray-100 transition-colors cursor-pointer relative">
                <SlidersHorizontal className="text-gray-400" size={18} />
                <select 
                    className="bg-transparent border-none text-sm font-semibold text-gray-600 focus:ring-0 cursor-pointer outline-none w-full md:w-auto appearance-none pr-8"
                    value={filterType}
                    onChange={(e) => setFilterType(e.target.value as TransactionType | 'ALL')}
                >
                    <option value="ALL">Todas Categorias</option>
                    {Object.values(TransactionType).map(t => (
                        <option key={t} value={t}>{t}</option>
                    ))}
                </select>
            </div>

            <div className="flex gap-2 flex-1 md:flex-none">
                <input 
                    type="date" 
                    className="px-4 py-3.5 bg-gray-50 border border-transparent rounded-2xl text-sm font-medium text-gray-600 focus:bg-white focus:border-blue-200 focus:ring-4 focus:ring-blue-50/50 outline-none w-full transition-all"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                />
                <span className="self-center text-gray-300">-</span>
                <input 
                    type="date" 
                    className="px-4 py-3.5 bg-gray-50 border border-transparent rounded-2xl text-sm font-medium text-gray-600 focus:bg-white focus:border-blue-200 focus:ring-4 focus:ring-blue-50/50 outline-none w-full transition-all"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                />
            </div>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-3 w-full xl:w-auto justify-end">
            <button 
              onClick={() => exportCSV(transactions)}
              className="p-3.5 text-gray-500 bg-white border border-gray-200 hover:bg-gray-50 hover:text-gray-700 rounded-2xl transition-colors shadow-sm"
              title="Exportar CSV"
            >
              <Download size={20} />
            </button>
            <label className="p-3.5 text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-2xl cursor-pointer transition-colors shadow-sm border border-blue-100" title="Importar CSV">
              <Upload size={20} />
              <input type="file" accept=".csv" onChange={handleFileUpload} className="hidden" />
            </label>
        </div>
      </div>

      {/* Modern Card List/Table */}
      <div className="bg-white rounded-[2rem] shadow-sm border border-gray-100 overflow-hidden">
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
              {filteredData.length > 0 ? filteredData.map((t) => (
                <tr key={t.id} className="hover:bg-blue-50/30 transition-colors group">
                  <td className="px-8 py-5">
                     <div className="flex flex-col">
                        <span className="text-gray-900 font-bold text-sm">
                            {new Date(t.date).toLocaleDateString('pt-BR', {day: '2-digit', month: 'short'})}
                        </span>
                        <span className="text-gray-400 text-xs">
                             {new Date(t.date).getFullYear()}
                        </span>
                     </div>
                  </td>
                  <td className="px-6 py-5">
                    <span className={`inline-flex items-center px-3 py-1.5 rounded-xl text-xs font-bold border ${TYPE_COLORS[t.type]}`}>
                      {TYPE_LABELS[t.type]}
                    </span>
                  </td>
                  <td className="px-6 py-5 text-sm text-gray-700 font-medium">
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
              )) : (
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