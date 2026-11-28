import { Letter, SheetConfig } from '../types';
import { AppLanguage, getMediumLabel, getStatusLabel } from './i18n';
import { calculateDaysSinceReceived } from './letterHelpers';

export class SheetsAuthError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'SheetsAuthError';
    this.status = status;
  }
}

export interface SpreadsheetMetadata {
  spreadsheetId: string;
  title: string;
  spreadsheetUrl: string;
  sheetNames: string[];
  firstSheetName: string;
}

const DEFAULT_HEADERS = [
  'අනු අංකය',
  'ලැබී ගතවූ දින ගණන',
  'වර්තමාන තත්වය',
  'ගොණු අංකය',
  'පිළිතුරු ලිපිය යොමු කළ දිනය',
  'ලිපියේ අංකය',
  'ලිපිය ලැබුණු මාධ්‍යය',
  'ලිපිය යොමුකර ඇති ආයතනය හෝ පුද්ගලයා',
  'ලිපියේ මාතෘකාව',
  'ලිපියේ දිනය',
  'ලැබුණු දිනය',
  'නිලධාරියාගේ නම',
  'User Name',
  'අවසන් යාවත්කාලීනය',
  'ලිපි ID',
];

function quoteSheetName(sheetName: string): string {
  return `'${sheetName.replace(/'/g, "''")}'`;
}

export function extractSpreadsheetId(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  const urlMatch = trimmed.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (urlMatch && urlMatch[1]) {
    return urlMatch[1];
  }

  if (/^[a-zA-Z0-9-_]{20,}$/.test(trimmed)) {
    return trimmed;
  }

  return null;
}

async function parseGoogleError(res: Response, fallbackMsg: string): Promise<Error> {
  let detail = fallbackMsg;
  try {
    const body = (await res.json()) as { error?: { message?: string } };
    if (body?.error?.message) {
      detail = body.error.message;
    }
  } catch {
    // Ignore parse errors
  }

  if (res.status === 401 || res.status === 403) {
    return new SheetsAuthError(
      'Google Sheets authorization expired or insufficient. Please sign in again with "Sign in with Google".',
      res.status
    );
  }
  return new Error(detail);
}

export async function fetchSpreadsheetMetadata(
  accessToken: string,
  spreadsheetId: string
): Promise<SpreadsheetMetadata> {
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
    spreadsheetId
  )}?fields=spreadsheetId,properties.title,spreadsheetUrl,sheets.properties.title`;

  const res = await fetch(url, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!res.ok) {
    throw await parseGoogleError(res, 'Unable to load Google Sheet metadata.');
  }

  const data = (await res.json()) as {
    spreadsheetId: string;
    properties?: { title?: string };
    spreadsheetUrl?: string;
    sheets?: Array<{ properties?: { title?: string } }>;
  };

  const sheetNames = (data.sheets || [])
    .map((s) => s.properties?.title)
    .filter((t): t is string => Boolean(t));

  if (sheetNames.length === 0) {
    throw new Error('No sheet tabs found in the selected Google Sheet.');
  }

  return {
    spreadsheetId: data.spreadsheetId,
    title: data.properties?.title || 'Letter Registry',
    spreadsheetUrl:
      data.spreadsheetUrl || `https://docs.google.com/spreadsheets/d/${data.spreadsheetId}/edit`,
    sheetNames,
    firstSheetName: sheetNames[0],
  };
}

export async function createDepartmentSpreadsheet(
  accessToken: string,
  options?: {
    spreadsheetTitle?: string;
    sheetName?: string;
    headers?: string[];
  }
): Promise<{
  spreadsheetId: string;
  spreadsheetTitle: string;
  sheetName: string;
  spreadsheetUrl: string;
}> {
  const spreadsheetTitle =
    options?.spreadsheetTitle || 'ගොවිජන සංවර්ධන දෙපාර්තමේන්තුව - ආයතන අංශය (ලිපි ලේඛනය)';
  const sheetName = options?.sheetName || 'ලිපි ලේඛනය';
  const headers = options?.headers || DEFAULT_HEADERS;

  const res = await fetch('https://sheets.googleapis.com/v4/spreadsheets', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      properties: {
        title: spreadsheetTitle,
        locale: 'en_US',
      },
      sheets: [
        {
          properties: {
            title: sheetName,
            gridProperties: {
              frozenRowCount: 1,
            },
          },
        },
      ],
    }),
  });

  if (!res.ok) {
    throw await parseGoogleError(res, 'Failed to create Google Sheet.');
  }

  const created = (await res.json()) as {
    spreadsheetId: string;
    spreadsheetUrl?: string;
    properties?: { title?: string };
    sheets?: Array<{ properties?: { title?: string } }>;
  };

  const actualSheetName = created.sheets?.[0]?.properties?.title || sheetName;
  const spreadsheetUrl =
    created.spreadsheetUrl ||
    `https://docs.google.com/spreadsheets/d/${created.spreadsheetId}/edit`;

  const range = `${quoteSheetName(actualSheetName)}!A1:O1`;
  const headerRes = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      created.spreadsheetId
    )}/values/${encodeURIComponent(range)}?valueInputOption=USER_ENTERED`,
    {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        range,
        majorDimension: 'ROWS',
        values: [headers],
      }),
    }
  );

  if (!headerRes.ok) {
    throw await parseGoogleError(headerRes, 'Failed to write Google Sheet header row.');
  }

  return {
    spreadsheetId: created.spreadsheetId,
    spreadsheetTitle: created.properties?.title || spreadsheetTitle,
    sheetName: actualSheetName,
    spreadsheetUrl,
  };
}

export async function syncAllLettersToSheet(
  accessToken: string,
  config: SheetConfig,
  letters: Letter[],
  options?: {
    lang?: AppLanguage;
    headers?: string[];
  }
): Promise<{ updatedRows: number; sheetName: string; syncedAt: string }> {
  const lang = options?.lang || 'si';
  const headers = options?.headers || DEFAULT_HEADERS;

  const metadata = await fetchSpreadsheetMetadata(accessToken, config.spreadsheetId);
  const targetSheetName = metadata.sheetNames.includes(config.sheetName)
    ? config.sheetName
    : metadata.firstSheetName;

  const sortedLetters = [...letters].sort((a, b) =>
    b.receivedDate.localeCompare(a.receivedDate)
  );

  const rows: (string | number)[][] = [
    headers,
    ...buildLetterSheetRows(sortedLetters, lang),
  ];

  const clearRange = `${quoteSheetName(targetSheetName)}!A:O`;
  const clearRes = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      config.spreadsheetId
    )}/values/${encodeURIComponent(clearRange)}:clear`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
    }
  );

  if (!clearRes.ok) {
    throw await parseGoogleError(clearRes, 'Failed to prepare Google Sheet range.');
  }

  const writeRange = `${quoteSheetName(targetSheetName)}!A1:O${rows.length}`;
  const writeRes = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      config.spreadsheetId
    )}/values/${encodeURIComponent(writeRange)}?valueInputOption=USER_ENTERED`,
    {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        range: writeRange,
        majorDimension: 'ROWS',
        values: rows,
      }),
    }
  );

  if (!writeRes.ok) {
    throw await parseGoogleError(writeRes, 'Failed to write letter rows to Google Sheet.');
  }

  return {
    updatedRows: sortedLetters.length,
    sheetName: targetSheetName,
    syncedAt: new Date().toISOString(),
  };
}

export function buildLetterSheetRows(
  letters: Letter[],
  lang: AppLanguage
): (string | number)[][] {
  return letters.map((letter, idx) => [
    idx + 1,
    calculateDaysSinceReceived(letter.receivedDate),
    getStatusLabel(letter.status, lang),
    letter.fileNumber || '',
    letter.replySentDate || '',
    letter.letterNumber,
    letter.receivedMedium ? getMediumLabel(letter.receivedMedium, lang) : '',
    letter.sender,
    letter.subject,
    letter.letterDate,
    letter.receivedDate,
    letter.officerName,
    letter.officerUsername,
    letter.updatedAt
      ? letter.updatedAt.slice(0, 19).replace('T', ' ')
      : letter.createdAt.slice(0, 19).replace('T', ' '),
    letter.id,
  ]);
}

export function sanitizeSheetTabTitle(rawTitle: string): string {
  // Google Sheets forbids: [ ] * ? : / \ and limits tab names to 100 chars
  const cleaned = rawTitle.replace(/[[\]*?:/\\]/g, '-').trim();
  if (!cleaned) return 'Report';
  return cleaned.length > 90 ? cleaned.slice(0, 90).trim() : cleaned;
}

export async function syncReportToGoogleSheetTab(
  accessToken: string,
  config: SheetConfig,
  tabTitle: string,
  letters: Letter[],
  options?: {
    lang?: AppLanguage;
    headers?: string[];
  }
): Promise<{ updatedRows: number; sheetName: string; syncedAt: string }> {
  const lang = options?.lang || 'si';
  const headers = options?.headers || DEFAULT_HEADERS;
  const safeTabTitle = sanitizeSheetTabTitle(tabTitle);

  const metadata = await fetchSpreadsheetMetadata(accessToken, config.spreadsheetId);
  const tabExists = metadata.sheetNames.includes(safeTabTitle);

  if (!tabExists) {
    const addRes = await fetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
        config.spreadsheetId
      )}:batchUpdate`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          requests: [
            {
              addSheet: {
                properties: {
                  title: safeTabTitle,
                  gridProperties: {
                    frozenRowCount: 1,
                  },
                },
              },
            },
          ],
        }),
      }
    );

    if (!addRes.ok) {
      throw await parseGoogleError(addRes, 'Failed to create report tab in Google Sheet.');
    }
  }

  const sortedLetters = [...letters].sort((a, b) =>
    b.receivedDate.localeCompare(a.receivedDate)
  );
  const rows: (string | number)[][] = [
    headers,
    ...buildLetterSheetRows(sortedLetters, lang),
  ];

  const clearRange = `${quoteSheetName(safeTabTitle)}!A:O`;
  const clearRes = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      config.spreadsheetId
    )}/values/${encodeURIComponent(clearRange)}:clear`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
    }
  );

  if (!clearRes.ok) {
    throw await parseGoogleError(clearRes, 'Failed to clear report sheet range.');
  }

  const writeRange = `${quoteSheetName(safeTabTitle)}!A1:O${rows.length}`;
  const writeRes = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      config.spreadsheetId
    )}/values/${encodeURIComponent(writeRange)}?valueInputOption=USER_ENTERED`,
    {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        range: writeRange,
        majorDimension: 'ROWS',
        values: rows,
      }),
    }
  );

  if (!writeRes.ok) {
    throw await parseGoogleError(writeRes, 'Failed to write report rows to Google Sheet.');
  }

  return {
    updatedRows: sortedLetters.length,
    sheetName: safeTabTitle,
    syncedAt: new Date().toISOString(),
  };
}

