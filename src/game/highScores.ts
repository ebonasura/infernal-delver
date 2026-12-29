import { HighScoreRecord } from './types.ts';

const RECORDS_KEY = 'infernal_delver_records_v2';
const HIGH_SCORE_KEY = 'infernal_delver_highscore_v2';
const PLAYER_NAME_KEY = 'infernal_delver_player_name';
const LEGACY_RECORDS_KEY = 'infernal_delver_records';
const LEGACY_HIGH_SCORE_KEY = 'infernal_delver_highscore';
const MAX_RECORDS = 10;

export function sanitizeInitials(raw: string): string {
  const cleaned = raw.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
  return cleaned || 'DELVER';
}

export function getSavedPlayerName(): string {
  try {
    const saved = localStorage.getItem(PLAYER_NAME_KEY);
    if (saved) {
      return sanitizeInitials(saved);
    }
  } catch {
    // Ignore storage unavailable
  }
  return 'DELVER';
}

export function setSavedPlayerName(raw: string): string {
  const name = sanitizeInitials(raw);
  try {
    localStorage.setItem(PLAYER_NAME_KEY, name);
  } catch {
    // Ignore storage unavailable
  }
  return name;
}

export function loadHighScoreRecords(): HighScoreRecord[] {
  try {
    const stored = localStorage.getItem(RECORDS_KEY);
    if (!stored) return [];
    const parsed = JSON.parse(stored);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (r): r is HighScoreRecord =>
          r && typeof r.score === 'number' && r.score > 0 && typeof r.name === 'string'
      )
      .sort((a, b) => b.score - a.score || b.level - a.level)
      .slice(0, MAX_RECORDS);
  } catch {
    return [];
  }
}

export function loadBestScore(): number {
  let best = 0;
  try {
    const saved = localStorage.getItem(HIGH_SCORE_KEY);
    if (saved) {
      const parsed = parseInt(saved, 10);
      if (!Number.isNaN(parsed) && parsed > best) {
        best = parsed;
      }
    }
    const records = loadHighScoreRecords();
    if (records.length > 0 && records[0].score > best) {
      best = records[0].score;
    }
  } catch {
    // Ignore storage unavailable
  }
  return best;
}

export function saveBestScore(score: number): number {
  const current = loadBestScore();
  const next = Math.max(current, Math.floor(score));
  try {
    localStorage.setItem(HIGH_SCORE_KEY, next.toString());
  } catch {
    // Ignore storage unavailable
  }
  return next;
}

export function recordRun(
  score: number,
  level: number,
  name?: string
): { recordId: string | null; records: HighScoreRecord[] } {
  const finalScore = Math.floor(score);
  const existing = loadHighScoreRecords();

  if (finalScore <= 0) {
    return { recordId: null, records: existing };
  }

  saveBestScore(finalScore);

  const id = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const entry: HighScoreRecord = {
    id,
    name: sanitizeInitials(name ?? getSavedPlayerName()),
    score: finalScore,
    level,
    date: new Date().toISOString().slice(0, 10),
  };

  const next = [...existing, entry]
    .sort((a, b) => b.score - a.score || b.level - a.level)
    .slice(0, MAX_RECORDS);

  const madeLeaderboard = next.some((r) => r.id === id);

  try {
    localStorage.setItem(RECORDS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage unavailable
  }

  return {
    recordId: madeLeaderboard ? id : null,
    records: next,
  };
}

export function updateRecordName(recordId: string, rawName: string): HighScoreRecord[] {
  const name = setSavedPlayerName(rawName);
  const records = loadHighScoreRecords();
  const updated = records.map((r) => (r.id === recordId ? { ...r, name } : r));
  try {
    localStorage.setItem(RECORDS_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage unavailable
  }
  return updated;
}

export function resetAllHighScores(): void {
  try {
    localStorage.removeItem(RECORDS_KEY);
    localStorage.removeItem(HIGH_SCORE_KEY);
    localStorage.removeItem(LEGACY_RECORDS_KEY);
    localStorage.removeItem(LEGACY_HIGH_SCORE_KEY);
  } catch {
    // Ignore storage unavailable
  }
}
