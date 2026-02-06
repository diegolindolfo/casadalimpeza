import React, { useMemo } from 'react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  PieChart, Pie, Cell, ReferenceLine
} from 'recharts';
import { Transaction, TransactionType } from '../types';
import { CHART_COLORS, GRADIENTS } from '../constants';
import { TrendingUp, Wallet, Calendar, ArrowUpRight, ArrowDownRight, MoreHorizontal } from 'lucide-react';

interface DashboardProps {
  transactions: Transaction[];
}

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    // Find the actual data payload (ignore the background bar)
    const dataPoint = payload.find((p: any) => p.dataKey === 'value');
    if (!dataPoint) return null;

    return (
      <div className="bg-white/90 backdrop-blur-md p-4 rounded-2xl shadow-xl border border-white/20 ring-1 ring-black/5">
        <p className="font-bold text-gray-800 mb-1">{label}</p>
        <p className="text-sm font-medium" style={{ color: dataPoint.color }}>
          {dataPoint.name === 'Despesa' ? 'Gasto' : dataPoint.name}: {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(dataPoint.value)}
        </p>
      </div>
    );
  }
  return null;
};

const Dashboard: React.FC<DashboardProps> = ({ transactions }) => {

  const getLocalISO = (date: Date) => {
    const offset = date.getTimezoneOffset() * 60000;
    return new Date(date.getTime() - offset).toISOString().split('T')[0];
  };

  const summary = useMemo(() => {
    const now = new Date();
    const todayStr = getLocalISO(now);
    
    // Helper to get week number (ISO 8601-like, but aligned to local starts)
    const getWeekKey = (dateStr: string) => {
        const [y, m, d] = dateStr.split('-').map(Number);
        const date = new Date(y, m - 1, d);
        const start = new Date(date.getFullYear(), 0, 1);
        const days = Math.floor((date.getTime() - start.getTime()) / (24 * 60 * 60 * 1000));
        const weekNumber = Math.ceil((days + start.getDay() + 1) / 7);
        return `${y}-W${weekNumber}`;
    };

    const currentWeekKey = getWeekKey(todayStr);
    const [currentY, currentM] = todayStr.split('-').map(Number);

    let balDaily = 0;
    let balWeekly = 0;
    let balMonthly = 0;
    let balAnnual = 0;
    let totalIn = 0;
    let totalOut = 0;

    transactions.forEach(t => {
      // Treat Venda as positive, others as negative for balance calculation
      const amount = t.type === TransactionType.VENDA ? t.value : -t.value;
      
      if (t.type === TransactionType.VENDA) totalIn += t.value;
      else totalOut += t.value;

      if (t.date === todayStr) balDaily += amount;
      
      if (getWeekKey(t.date) === currentWeekKey) balWeekly += amount;
      
      const [tY, tM] = t.date.split('-').map(Number);
      if (tY === currentY && tM === currentM) balMonthly += amount;
      if (tY === currentY) balAnnual += amount;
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
    const data: Record<string, { name: string; Entrada: number; Saida: number; sortKey: number }> = {};
    const months = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
    
    transactions.forEach(t => {
      const [y, m] = t.date.split('-').map(Number);
      const key = `${months[m - 1]}`;
      const sortKey = y * 100 + m;
      
      if (!data[key]) data[key] = { name: key, Entrada: 0, Saida: 0, sortKey };
      
      if (t.type === TransactionType.VENDA) {
        data[key].Entrada += t.value;
      } else {
        data[key].Saida += t.value;
      }
    });

    return Object.values(data).sort((a, b) => a.sortKey - b.sortKey); 
  }, [transactions]);

  // Last 7 Days Expenses Data
  const { last7DaysData, weekTotal, weekAverage, dateRangeLabel } = useMemo(() => {
    const days = [];
    let total = 0;
    const today = new Date();
    
    // Generate last 7 days locally correctly
    for (let i = 6; i >= 0; i--) {
        const d = new Date(today);
        d.setDate(today.getDate() - i);
        const dateStr = getLocalISO(d);
        
        // Sum expenses for this day
        const dayValue = transactions
            .filter(t => t.date === dateStr && t.type === TransactionType.DESPESA)
            .reduce((acc, curr) => acc + curr.value, 0);
        
        total += dayValue;

        days.push({
            name: d.toLocaleDateString('pt-BR', { weekday: 'short' }).slice(0, 3), // Seg, Ter...
            fullDate: dateStr,
            value: dayValue
        });
    }

    const maxValue = Math.max(...days.map(d => d.value)) || 100;
    const chartData = days.map(d => ({
        ...d,
        background: maxValue * 1.2 
    }));

    // Date Range Label
    const start = new Date(today);
    start.setDate(today.getDate() - 6);
    const startStr = start.getDate();
    const endStr = today.getDate();
    const monthStr = today.toLocaleDateString('pt-BR', { month: 'long' });
    const capitalizedMonth = monthStr.charAt(0).toUpperCase() + monthStr.slice(1);

    return {
        last7DaysData: chartData,
        weekTotal: total,
        weekAverage: total / 7,
        dateRangeLabel: `Semana ${startStr}-${endStr} ${capitalizedMonth}`
    };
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

        {/* Custom "Last 7 Days" Widget (Styled like request) */}
        <div className="col-span-1 md:col-span-2 lg:col-span-2 bg-white rounded-[2rem] p-8 shadow-sm border border-gray-100 flex flex-col justify-between h-full min-h-[300px]">
            <div className="flex justify-between items-start mb-2">
                <div>
                    <p className="text-sm text-gray-400 font-medium mb-1 flex items-center gap-2">
                        {dateRangeLabel}
                        <Calendar size={14} />
                    </p>
                    <h3 className="text-4xl font-bold text-gray-800 tracking-tight">
                        {formatCurrency(weekTotal)}
                    </h3>
                    <p className="text-xs font-bold text-rose-500 mt-1 uppercase tracking-wide">Despesas (7 dias)</p>
                </div>
                <div className="p-2 bg-gray-50 rounded-full text-gray-400 cursor-pointer hover:bg-gray-100">
                    <MoreHorizontal size={20} />
                </div>
            </div>

            {/* Fixed height container to prevent Recharts resize loop/0 height issues */}
            <div className="w-full h-[200px] mt-4 relative">
                <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                    <BarChart data={last7DaysData} barGap={0} margin={{ top: 10, right: 0, left: -20, bottom: 0 }}>
                        <XAxis 
                            dataKey="name" 
                            axisLine={false} 
                            tickLine={false} 
                            tick={{fill: '#9CA3AF', fontSize: 11, fontWeight: 600}} 
                            dy={10}
                        />
                        <YAxis 
                            axisLine={false} 
                            tickLine={false} 
                            tick={{fill: '#9CA3AF', fontSize: 10}} 
                            orientation="right"
                            tickFormatter={(val) => val >= 1000 ? `${(val/1000).toFixed(1)}k` : val}
                        />
                        <Tooltip content={<CustomTooltip />} cursor={{fill: 'transparent'}} />
                        
                        {/* Background Bar */}
                        <Bar 
                            dataKey="background" 
                            fill="#F3F4F6" 
                            radius={[6, 6, 6, 6]} 
                            barSize={24} 
                            isAnimationActive={false}
                        />
                        
                        {/* Actual Value Bar */}
                        <Bar 
                            dataKey="value" 
                            name="Despesa"
                            fill={CHART_COLORS[TransactionType.DESPESA]} 
                            radius={[6, 6, 6, 6]} 
                            barSize={24}
                            className="drop-shadow-sm"
                        />

                        {/* Average Line */}
                        {weekAverage > 0 && (
                            <ReferenceLine 
                                y={weekAverage} 
                                stroke="#9CA3AF" 
                                strokeDasharray="3 3" 
                                label={{ 
                                    position: 'left', 
                                    value: 'Média', 
                                    fill: '#9CA3AF', 
                                    fontSize: 10 
                                }} 
                            />
                        )}
                    </BarChart>
                </ResponsiveContainer>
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
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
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
                    barSize={20} 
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
          
          {/* Fixed height container */}
          <div className="w-full h-[250px] relative">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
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