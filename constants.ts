import { TransactionType } from './types';

export const TYPE_COLORS = {
  [TransactionType.VENDA]: 'text-emerald-700 bg-emerald-100 border-emerald-200',
  [TransactionType.DESPESA]: 'text-rose-700 bg-rose-100 border-rose-200',
  [TransactionType.INVESTIMENTO]: 'text-indigo-700 bg-indigo-100 border-indigo-200',
  [TransactionType.ESTOQUE]: 'text-amber-700 bg-amber-100 border-amber-200',
};

export const TYPE_LABELS = {
  [TransactionType.VENDA]: 'Venda',
  [TransactionType.DESPESA]: 'Despesa',
  [TransactionType.INVESTIMENTO]: 'Investimento',
  [TransactionType.ESTOQUE]: 'Estoque',
};

export const CHART_COLORS = {
  [TransactionType.VENDA]: '#34d399',      // emerald-400 (Mais suave)
  [TransactionType.DESPESA]: '#fb7185',    // rose-400
  [TransactionType.INVESTIMENTO]: '#818cf8', // indigo-400
  [TransactionType.ESTOQUE]: '#fbbf24',     // amber-400
};

export const GRADIENTS = {
  [TransactionType.VENDA]: 'from-emerald-400 to-teal-500',
  [TransactionType.DESPESA]: 'from-rose-400 to-pink-500',
  [TransactionType.INVESTIMENTO]: 'from-indigo-400 to-blue-500',
  [TransactionType.ESTOQUE]: 'from-amber-400 to-orange-500',
  PRIMARY: 'from-blue-600 to-indigo-600'
};