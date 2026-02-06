import React, { useMemo } from 'react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, 
  PieChart, Pie, Cell, AreaChart, Area
} from 'recharts';
import { Transaction, TransactionType } from '../types';
import { CHART_COLORS, GRADIENTS } from '../constants';
import { TrendingUp, TrendingDown, Wallet, Calendar, ArrowUpRight, ArrowDownRight } from 'lucide-react';

interface DashboardProps {
  transactions: Transaction[];
}

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-white/90 backdrop-blur-md p-4 rounded-2xl shadow-xl border border-white/20 ring-1 ring-black/5">
        <p className="font-bold text-gray-800 mb-1">{label}</p>
        {payload.map((entry: any, index: number) => (
          <p key={index} className="text-sm font-medium" style={{ color: entry.color }}>
            {entry.name}: {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(entry.value)}
          </p>
        ))}
      </div>
    );
  }
  return null;
};

const Dashboard: React.FC<DashboardProps> = ({ transactions }) => {

  const summary = useMemo(() => {
    const now = new Date();
    const today = now.toISOString().split('T')[0];
    
    // Helper to get week number
    const getWeek = (d: Date) => {
      const onejan = new Date(d.getFullYear(), 0, 1);
      return Math.ceil((((d.getTime() - onejan.getTime()) / 86400000) + onejan.getDay() + 1) / 7);
    };
    const currentWeek = getWeek(now);
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();

    let balDaily = 0;
    let balWeekly = 0;
    let balMonthly = 0;
    let balAnnual = 0;
    let totalIn = 0;
    let totalOut = 0;

    transactions.forEach(t => {
      const tDate = new Date(t.date);
      // Treat Venda as positive, others as negative for balance calculation
      const amount = t.type === TransactionType.VENDA ? t.value : -t.value;
      
      if (t.type === TransactionType.VENDA) totalIn += t.value;
      else totalOut += t.value;

      if (t.date === today) balDaily += amount;
      if (getWeek(tDate) === currentWeek && tDate.getFullYear() === currentYear) balWeekly += amount;
      if (tDate.getMonth() === currentMonth && tDate.getFullYear() === currentYear) balMonthly += amount;
      if (tDate.getFullYear() === currentYear) balAnnual += amount;
    });

    return { balDaily, balWeekly, balMonthly, balAnnual, totalIn, totalOut };
  }, [transactions]);

  const pieData = useMemo(() => {
    const data = [
      { name: 'Venda', value: 0 },
      { name: 'Despesa', value: 0 },
      { name: 'Investimento', value: 0 },
      { name: 'Estoque', value: 0 },
    ];
    transactions.forEach(t => {
      const idx = data.findIndex(d => d.name === t.type);
      if (idx !== -1) data[idx].value += t.value;
    });
    return data.filter(d => d.value > 0);
  }, [transactions]);

  const monthlyData = useMemo(() => {
    // Group by month (last 6 months)
    const data: Record<string, { name: string; Entrada: number; Saida: number }> = {};
    const months = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
    
    transactions.forEach(t => {
      const d = new Date(t.date);
      const key = `${months[d.getMonth()]}`; // Just month name for cleaner XAxis
      
      if (!data[key]) data[key] = { name: key, Entrada: 0, Saida: 0 };
      
      if (t.type === TransactionType.VENDA) {
        data[key].Entrada += t.value;
      } else {
        data[key].Saida += t.value;
      }
    });

    return Object.values(data); 
  }, [transactions]);

  const formatCurrency = (val: number) => 
    new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val);

  return (
    <div className="space-y-8 animate-fade-in">
      
      {/* Widget Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        
        {/* Main Balance Widget (Annual) */}
        <div className={`col-span-1 lg:col-span-2 bg-gradient-to-br ${GRADIENTS.PRIMARY} rounded-[2rem] p-8 text-white shadow-xl shadow-blue-200 relative overflow-hidden group`}>
           <div className="absolute top-0 right-0 w-64 h-64 bg-white opacity-5 rounded-full -mr-16 -mt-16 group-hover:scale-110 transition-transform duration-700"></div>
           <div className="absolute bottom-0 left-0 w-32 h-32 bg-indigo-400 opacity-20 rounded-full -ml-10 -mb-10"></div>
           
           <div className="relative z-10 flex flex-col justify-between h-full min-h-[160px]">
             <div className="flex justify-between items-start">
               <div className="bg-white/20 backdrop-blur-sm p-3 rounded-2xl">
                 <Wallet size={24} className="text-white" />
               </div>
               <span className="bg-white/10 px-4 py-1.5 rounded-full text-xs font-semibold tracking-wide backdrop-blur-md">Anual</span>
             </div>
             
             <div>
               <p className="text-blue-100 font-medium text-lg mb-1">Balanço Total</p>
               <h3 className="text-4xl md:text-5xl font-bold tracking-tight">
                 {formatCurrency(summary.balAnnual)}
               </h3>
             </div>
           </div>
        </div>

        {/* Monthly Widget */}
        <div className="bg-white rounded-[2rem] p-6 shadow-sm border border-gray-100 flex flex-col justify-between hover:shadow-md transition-shadow">
          <div className="flex justify-between items-start">
            <span className="text-gray-400 font-medium">Este Mês</span>
            <div className={`p-2 rounded-xl ${summary.balMonthly >= 0 ? 'bg-emerald-100 text-emerald-600' : 'bg-rose-100 text-rose-600'}`}>
              {summary.balMonthly >= 0 ? <ArrowUpRight size={20} /> : <ArrowDownRight size={20} />}
            </div>
          </div>
          <div className="mt-4">
             <h3 className={`text-3xl font-bold ${summary.balMonthly >= 0 ? 'text-gray-800' : 'text-rose-500'}`}>
                {formatCurrency(summary.balMonthly)}
             </h3>
             <p className="text-xs text-gray-400 mt-2">Saldo líquido mensal</p>
          </div>
        </div>

        {/* Weekly & Daily Stack */}
        <div className="flex flex-col gap-6">
            {/* Weekly */}
            <div className="flex-1 bg-white rounded-3xl p-5 shadow-sm border border-gray-100 flex items-center justify-between">
                <div>
                   <p className="text-xs text-gray-400 font-bold uppercase tracking-wider mb-1">Semana</p>
                   <p className="text-xl font-bold text-gray-800">{formatCurrency(summary.balWeekly)}</p>
                </div>
                <div className="bg-amber-50 p-3 rounded-2xl text-amber-500">
                    <TrendingUp size={20} />
                </div>
            </div>
            
            {/* Daily */}
            <div className="flex-1 bg-white rounded-3xl p-5 shadow-sm border border-gray-100 flex items-center justify-between">
                 <div>
                   <p className="text-xs text-gray-400 font-bold uppercase tracking-wider mb-1">Hoje</p>
                   <p className="text-xl font-bold text-gray-800">{formatCurrency(summary.balDaily)}</p>
                </div>
                <div className="bg-indigo-50 p-3 rounded-2xl text-indigo-500">
                    <Calendar size={20} />
                </div>
            </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Monthly Flow Chart */}
        <div className="lg:col-span-2 bg-white p-8 rounded-[2rem] shadow-sm border border-gray-100">
          <div className="flex justify-between items-center mb-8">
             <h3 className="text-xl font-bold text-gray-800">Fluxo Financeiro</h3>
             <div className="flex gap-4 text-sm">
                <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-full bg-emerald-400"></span>
                    <span className="text-gray-500">Entradas</span>
                </div>
                <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-full bg-rose-400"></span>
                    <span className="text-gray-500">Saídas</span>
                </div>
             </div>
          </div>
          
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyData} barGap={8}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F3F4F6" />
                <XAxis 
                    dataKey="name" 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{fill: '#9CA3AF', fontSize: 12, fontWeight: 500}} 
                    dy={10}
                />
                <YAxis 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{fill: '#9CA3AF', fontSize: 12}} 
                    tickFormatter={(val) => `R$${val/1000}k`} 
                />
                <Tooltip content={<CustomTooltip />} cursor={{fill: '#F9FAFB'}} />
                <Bar 
                    dataKey="Entrada" 
                    fill={CHART_COLORS[TransactionType.VENDA]} 
                    radius={[6, 6, 6, 6]} 
                    barSize={20} // Slim, modern bars
                />
                <Bar 
                    dataKey="Saida" 
                    fill={CHART_COLORS[TransactionType.DESPESA]} 
                    radius={[6, 6, 6, 6]} 
                    barSize={20}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Distribution Pie Chart */}
        <div className="bg-white p-8 rounded-[2rem] shadow-sm border border-gray-100 flex flex-col">
          <h3 className="text-xl font-bold text-gray-800 mb-2">Categorias</h3>
          <p className="text-sm text-gray-400 mb-6">Distribuição total de valores</p>
          
          <div className="flex-1 min-h-[250px] w-full relative">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={70}
                  outerRadius={100}
                  paddingAngle={5}
                  dataKey="value"
                  cornerRadius={8}
                >
                  {pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={CHART_COLORS[entry.name as TransactionType]} stroke="none" />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
              </PieChart>
            </ResponsiveContainer>
            {/* Center Text */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <span className="text-2xl font-bold text-gray-300">
                    %
                </span>
            </div>
          </div>
          
          {/* Custom Legend */}
          <div className="mt-4 space-y-3">
             {pieData.map((entry) => (
                 <div key={entry.name} className="flex justify-between items-center text-sm">
                    <div className="flex items-center gap-3">
                        <div className="w-3 h-3 rounded-full" style={{backgroundColor: CHART_COLORS[entry.name as TransactionType]}}></div>
                        <span className="text-gray-600 font-medium">{entry.name}</span>
                    </div>
                    <span className="font-bold text-gray-800">{formatCurrency(entry.value)}</span>
                 </div>
             ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;