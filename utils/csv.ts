
import { ProcessedRow } from '../types';

export const downloadCSV = (data: ProcessedRow[], filename: string = 'output.csv') => {
  if (data.length === 0) return;

  const headers = ['SKU', 'QUANTITY'];
  const csvContent = [
    headers.join(','),
    ...data.map(row => `${row.SKU},${row.QUANTITY}`)
  ].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  if (link.download !== undefined) {
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
};
