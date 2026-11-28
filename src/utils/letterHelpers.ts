import { Letter, LetterStatus, ReceivedMedium } from '../types';

export const LETTER_STATUSES: LetterStatus[] = [
  'ක්‍රියා කිරීමට ඇති',
  'ක්‍රියා කරමින් පවතී',
  'වැඩ අවසන්',
];

export const RECEIVED_MEDIUMS: ReceivedMedium[] = [
  'සාමාන්‍ය තැපෑල',
  'ලියාපදිංචි තැපෑල',
  'අතින් භාරදීම',
  'විද්‍යුත් තැපෑල (Email)',
  'WhatsApp',
  'ෆැක්ස් (Fax)',
  'වෙනත්',
];

export const STATUS_STYLES: Record<
  LetterStatus,
  {
    label: string;
    bgClass: string;
    textClass: string;
    borderClass: string;
    barClass: string;
    rowTintClass: string;
    activeRingClass: string;
  }
> = {
  'ක්‍රියා කිරීමට ඇති': {
    label: 'ක්‍රියා කිරීමට ඇති',
    bgClass: 'bg-rose-100',
    textClass: 'text-rose-900',
    borderClass: 'border-rose-300',
    barClass: 'bg-rose-600',
    rowTintClass: 'bg-rose-50/40 hover:bg-rose-50/80',
    activeRingClass: 'ring-rose-400',
  },
  'ක්‍රියා කරමින් පවතී': {
    label: 'ක්‍රියා කරමින් පවතී',
    bgClass: 'bg-amber-100',
    textClass: 'text-amber-900',
    borderClass: 'border-amber-300',
    barClass: 'bg-amber-500',
    rowTintClass: 'bg-amber-50/40 hover:bg-amber-50/80',
    activeRingClass: 'ring-amber-400',
  },
  'වැඩ අවසන්': {
    label: 'වැඩ අවසන්',
    bgClass: 'bg-emerald-100',
    textClass: 'text-emerald-900',
    borderClass: 'border-emerald-300',
    barClass: 'bg-emerald-600',
    rowTintClass: 'bg-emerald-50/35 hover:bg-emerald-50/70',
    activeRingClass: 'ring-emerald-400',
  },
};

/**
 * Calculates calendar days elapsed from receivedDate up to today's local date.
 */
export function calculateDaysSinceReceived(receivedDate: string): number {
  if (!receivedDate) return 0;
  const parts = receivedDate.split('-').map((p) => parseInt(p, 10));
  let startMs: number;
  if (parts.length === 3 && parts.every((n) => !Number.isNaN(n))) {
    startMs = new Date(parts[0], parts[1] - 1, parts[2]).getTime();
  } else {
    const parsed = new Date(receivedDate);
    if (Number.isNaN(parsed.getTime())) return 0;
    startMs = new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate()).getTime();
  }

  const now = new Date();
  const todayMs = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const diffDays = Math.floor((todayMs - startMs) / (1000 * 60 * 60 * 24));
  return diffDays < 0 ? 0 : diffDays;
}

export interface SimilarLetterSuggestion {
  letter: Letter;
  score: number;
  reasons: string[];
  isExactNumberMatch: boolean;
}

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .trim()
    .split(/[\s,./\-:;()]+/)
    .filter((w) => w.length >= 2);
}

export interface SimilarReasonLabels {
  exactNum: string;
  similarNum: string;
  exactSender: string;
  similarSender: string;
  relatedSender: string;
  exactSubject: string;
  similarSubject: string;
  relatedWords: string;
}

const DEFAULT_SIMILAR_REASONS: SimilarReasonLabels = {
  exactNum: 'එකම ලිපි අංකය',
  similarNum: 'සමාන ලිපි අංකය',
  exactSender: 'එකම ආයතනය/පුද්ගලයා',
  similarSender: 'සමාන ආයතනය/පුද්ගලයා',
  relatedSender: 'සමාන යොමුකරු',
  exactSubject: 'එකම මාතෘකාව',
  similarSubject: 'සමාන මාතෘකාව',
  relatedWords: 'සමාන මාතෘකා වචන',
};

/**
 * Finds previously entered letters with similar sender, letterNumber, or subject
 * so the officer can quickly select & reuse details or avoid duplicate entry.
 */
export function findSimilarLetters(
  existingLetters: Letter[],
  draft: { sender: string; letterNumber: string; subject: string },
  reasonLabels: SimilarReasonLabels = DEFAULT_SIMILAR_REASONS
): SimilarLetterSuggestion[] {
  const qSender = draft.sender.trim().toLowerCase();
  const qNumber = draft.letterNumber.trim().toLowerCase();
  const qSubject = draft.subject.trim().toLowerCase();

  if (qSender.length < 2 && qNumber.length < 2 && qSubject.length < 2) {
    return [];
  }

  const subjectTokens = tokenize(qSubject);
  const senderTokens = tokenize(qSender);

  const results: SimilarLetterSuggestion[] = [];

  for (const letter of existingLetters) {
    let score = 0;
    const reasons: string[] = [];
    let isExactNumberMatch = false;

    const lNumber = letter.letterNumber.trim().toLowerCase();
    const lSender = letter.sender.trim().toLowerCase();
    const lSubject = letter.subject.trim().toLowerCase();

    if (qNumber.length >= 2) {
      if (lNumber === qNumber) {
        score += 100;
        isExactNumberMatch = true;
        reasons.push(reasonLabels.exactNum);
      } else if (lNumber.includes(qNumber) || qNumber.includes(lNumber)) {
        score += 45;
        reasons.push(reasonLabels.similarNum);
      }
    }

    if (qSender.length >= 2) {
      if (lSender === qSender) {
        score += 60;
        reasons.push(reasonLabels.exactSender);
      } else if (lSender.includes(qSender) || qSender.includes(lSender)) {
        score += 35;
        reasons.push(reasonLabels.similarSender);
      } else if (senderTokens.length > 0) {
        const lSenderTokens = tokenize(lSender);
        const overlap = senderTokens.filter((t) =>
          lSenderTokens.some((lt) => lt.includes(t) || t.includes(lt))
        );
        if (overlap.length > 0) {
          score += overlap.length * 15;
          reasons.push(reasonLabels.relatedSender);
        }
      }
    }

    if (qSubject.length >= 2) {
      if (lSubject === qSubject) {
        score += 60;
        reasons.push(reasonLabels.exactSubject);
      } else if (lSubject.includes(qSubject) || qSubject.includes(lSubject)) {
        score += 35;
        reasons.push(reasonLabels.similarSubject);
      } else if (subjectTokens.length > 0) {
        const lSubjectTokens = tokenize(lSubject);
        const overlap = subjectTokens.filter((t) =>
          lSubjectTokens.some((lt) => lt.includes(t) || t.includes(lt))
        );
        if (overlap.length >= 2 || (subjectTokens.length === 1 && overlap.length === 1)) {
          score += overlap.length * 14;
          reasons.push(reasonLabels.relatedWords);
        }
      }
    }

    if (score >= 25) {
      results.push({
        letter,
        score,
        reasons: Array.from(new Set(reasons)),
        isExactNumberMatch,
      });
    }
  }

  return results.sort((a, b) => b.score - a.score).slice(0, 5);
}

export function getTodayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}
