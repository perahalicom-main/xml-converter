
export interface StockItem {
  en: string;
  boy: string;
}

export interface ProcessedRow {
  SKU: string;
  QUANTITY: number;
}

export interface ProcessingResult {
  rows: ProcessedRow[];
  totalItemsProcessed: number;
  errors: string[];
}

export interface AppState {
  url: string;
  loading: boolean;
  error: string | null;
  results: ProcessedRow[] | null;
}
