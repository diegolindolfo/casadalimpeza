export enum TransactionType {
  VENDA = 'Venda',
  DESPESA = 'Despesa',
  INVESTIMENTO = 'Investimento',
  ESTOQUE = 'Estoque'
}

export interface Transaction {
  id: string;
  date: string; // ISO String YYYY-MM-DD
  type: TransactionType;
  description: string;
  value: number;
  createdAt: number;
}

export interface BalanceSummary {
  daily: number;
  weekly: number;
  monthly: number;
  annual: number;
  total: number;
}

export interface FilterState {
  startDate: string;
  endDate: string;
  type?: TransactionType | 'ALL';
}

export type Period = 'daily' | 'weekly' | 'monthly' | 'annual';