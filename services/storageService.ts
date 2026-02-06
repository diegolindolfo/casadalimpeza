import { Transaction, TransactionType } from '../types';

const STORAGE_KEY = 'casa_da_limpeza_data_v1';
const SYNC_TIME_KEY = 'casa_da_limpeza_last_sync';
const CONFIG_KEY = 'casa_da_limpeza_config_url_v1';
const FAST_SYNC_KEY = 'casa_da_limpeza_fast_sync_v1';
const AUTO_SYNC_KEY = 'casa_da_limpeza_auto_sync_v1';
const SCRIPT_URL_KEY = 'casa_da_limpeza_script_url_v1';

// URL Padrão (Fallback)
const DEFAULT_CSV_URL = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vR_Q6hiEgPm7FN5RHAciqNbPyRm95wCQMf3pttb6_px6PUAt-0PzONUs0zk-gSD3F5NxdR-bHJbX38o/pub?gid=1571168673&single=true&output=csv';
const DEFAULT_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbzmq8U7o8F3nTGRoawNtc4FGHIB51Xv9LwRAN65-w_JcJoeSIyjHSmIfJpH_V7hs7Agew/exec';

export const getStoredTransactions = (): Transaction[] => {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : [];
  } catch (error) {
    console.error("Failed to load data", error);
    return [];
  }
};

export const saveTransactions = (transactions: Transaction[]) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
  } catch (error) {
    console.error("Failed to save data", error);
  }
};

export const getLastSyncTime = (): string | null => {
  return localStorage.getItem(SYNC_TIME_KEY);
};

export const saveLastSyncTime = () => {
  const now = new Date().toLocaleString('pt-BR');
  localStorage.setItem(SYNC_TIME_KEY, now);
  return now;
};

// Configuration Methods
export const getSyncUrl = (): string => {
  return localStorage.getItem(CONFIG_KEY) || DEFAULT_CSV_URL;
};

export const saveSyncUrl = (url: string) => {
  localStorage.setItem(CONFIG_KEY, url);
};

export const resetSyncUrl = () => {
  localStorage.removeItem(CONFIG_KEY);
  return DEFAULT_CSV_URL;
};

// Script URL Methods (Write Access)
export const getScriptUrl = (): string => {
  return localStorage.getItem(SCRIPT_URL_KEY) || DEFAULT_SCRIPT_URL;
};

export const saveScriptUrl = (url: string) => {
  localStorage.setItem(SCRIPT_URL_KEY, url);
};

export const resetScriptUrl = () => {
  localStorage.removeItem(SCRIPT_URL_KEY);
  return DEFAULT_SCRIPT_URL;
};

// Fast Sync Methods
export const getFastSync = (): boolean => {
  return localStorage.getItem(FAST_SYNC_KEY) === 'true';
};

export const saveFastSync = (enabled: boolean) => {
  localStorage.setItem(FAST_SYNC_KEY, String(enabled));
};

// Auto Sync Methods
export const getAutoSync = (): boolean => {
  return localStorage.getItem(AUTO_SYNC_KEY) === 'true';
};

export const saveAutoSync = (enabled: boolean) => {
  localStorage.setItem(AUTO_SYNC_KEY, String(enabled));
};

export const fetchFromGoogleSheets = async (): Promise<Transaction[]> => {
  const url = getSyncUrl();
  try {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Falha ao acessar planilha (${response.status})`);
    }
    const text = await response.text();
    return parseCSV(text);
  } catch (error) {
    console.error("Erro ao sincronizar com Google Sheets:", error);
    throw error;
  }
};

export const saveToGoogleSheets = async (transaction: Transaction): Promise<boolean> => {
  const scriptUrl = getScriptUrl();
  if (!scriptUrl) return false;

  try {
    // We use no-cors mode because Google Apps Script redirects often cause CORS issues in simple implementations.
    // However, sending text/plain payload usually bypasses preflight.
    await fetch(scriptUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify(transaction),
    });
    return true;
  } catch (error) {
    console.error("Erro ao salvar na planilha:", error);
    throw error;
  }
};

export const parseCSV = (csvText: string): Transaction[] => {
  const lines = csvText.split(/\r?\n/);
  const transactions: Transaction[] = [];
  
  // Headers expected: Data, Tipo, Descricao, Valor
  // Check if first line is header
  const startIndex = lines[0]?.toLowerCase().includes('data') ? 1 : 0;

  for (let i = startIndex; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;

    // Split by comma, respecting quotes
    const matches = line.match(/(".*?"|[^",]+)(?=\s*,|\s*$)/g);
    const safeParts = matches ? matches.map(p => p.replace(/^"|"$/g, '').trim()) : line.split(',').map(p => p.trim());

    if (safeParts.length >= 4) {
      // In CSV from Google, columns might be strictly ordered.
      // Assuming: Data, Tipo, Descricao, Valor
      const dateStr = safeParts[0];
      const typeStr = safeParts[1];
      const descStr = safeParts[2];
      const valueStr = safeParts[3];

      // Normalize Type
      let type: TransactionType = TransactionType.DESPESA; 
      const normType = typeStr.toLowerCase();
      if (normType.includes('venda')) type = TransactionType.VENDA;
      else if (normType.includes('investimento')) type = TransactionType.INVESTIMENTO;
      else if (normType.includes('estoque')) type = TransactionType.ESTOQUE;
      else if (normType.includes('despesa')) type = TransactionType.DESPESA;

      // Parse Value (Handle BRL format 1.000,00 or 1000.00)
      let value = 0;
      try {
        const cleanValue = valueStr.replace(/[R$\s]/g, '');
        if (cleanValue.includes(',') && cleanValue.includes('.')) {
             // 1.000,00 format -> remove dots, replace comma with dot
             value = parseFloat(cleanValue.replace(/\./g, '').replace(',', '.'));
        } else if (cleanValue.includes(',')) {
            // 1000,00 format
             value = parseFloat(cleanValue.replace(',', '.'));
        } else {
             value = parseFloat(cleanValue);
        }
      } catch (e) {
        console.warn(`Invalid value for line ${i}: ${valueStr}`);
      }

      // Parse Date (Assume YYYY-MM-DD or DD/MM/YYYY)
      let date = dateStr;
      if (dateStr.includes('/')) {
        const [d, m, y] = dateStr.split('/');
        // Handle 2 digit year if necessary, but assume 4
        date = `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
      }

      if (!isNaN(value)) {
        transactions.push({
          id: crypto.randomUUID(),
          date,
          type,
          description: descStr,
          value: Math.abs(value),
          createdAt: Date.now()
        });
      }
    }
  }
  return transactions;
};

export const exportCSV = (transactions: Transaction[]) => {
  const headers = ['Data', 'Tipo', 'Descricao', 'Valor'];
  const rows = transactions.map(t => [
    t.date, 
    t.type,
    `"${t.description.replace(/"/g, '""')}"`, // Escape quotes
    t.value.toFixed(2).replace('.', ',') // BRL format
  ]);

  const csvContent = [
    headers.join(','), // Use comma for standard CSV
    ...rows.map(r => r.join(','))
  ].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', `casa_da_limpeza_${new Date().toISOString().split('T')[0]}.csv`);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};