import { Letter } from '../types';
import { AppLanguage } from './i18n';
import { buildLetterSheetRows } from './googleSheets';

function escapeCsvCell(value: string | number): string {
  const str = String(value ?? '');
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function downloadLettersCsv(
  letters: Letter[],
  lang: AppLanguage,
  headers: string[],
  filenamePrefix: string
): void {
  const sortedLetters = [...letters].sort((a, b) =>
    b.receivedDate.localeCompare(a.receivedDate)
  );
  const rows = [headers, ...buildLetterSheetRows(sortedLetters, lang)];
  const csvContent =
    '\uFEFF' + rows.map((row) => row.map(escapeCsvCell).join(',')).join('\r\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const dateStamp = new Date().toISOString().slice(0, 10);
  const safePrefix = filenamePrefix
    .replace(/[^a-zA-Z0-9\u0D80-\u0DFF\u0B80-\u0BFF_-]+/g, '_')
    .replace(/^_+|_+$/g, '');

  const link = document.createElement('a');
  link.href = url;
  link.download = `${safePrefix || 'letters_report'}_${dateStamp}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
