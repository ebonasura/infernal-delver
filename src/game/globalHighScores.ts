import {
  collection,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase.ts';
import { HighScoreRecord } from './types.ts';
import { sanitizeInitials } from './highScores.ts';

const COLLECTION_PATH = 'highScores';

// Synchronized verbatim with firebase-blueprint.json & firestore.rules
const NAME_PATTERN = /^[A-Z0-9]{1,6}$/;
const DATE_PATTERN = /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/;
const MIN_SCORE = 10;
const MAX_SCORE = 9999999;
const MIN_LEVEL = 1;
const MAX_LEVEL = 999;
const MAX_QUERY_LIMIT = 25;

export async function fetchGlobalHighScores(maxEntries = 15): Promise<HighScoreRecord[]> {
  const boundedLimit = Math.max(1, Math.min(Math.floor(maxEntries), MAX_QUERY_LIMIT));
  try {
    const q = query(
      collection(db, COLLECTION_PATH),
      where('score', '>', 0),
      orderBy('score', 'desc'),
      limit(boundedLimit)
    );
    const snapshot = await getDocs(q);
    return snapshot.docs
      .map((snap) => {
        const data = snap.data();
        return {
          id: snap.id,
          name: typeof data.name === 'string' ? data.name : 'DELVER',
          score: typeof data.score === 'number' ? data.score : 0,
          level: typeof data.level === 'number' ? data.level : 1,
          date: typeof data.date === 'string' ? data.date : '',
        };
      })
      .filter((r) => r.score > 0);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, COLLECTION_PATH);
  }
}

export async function submitGlobalHighScore(
  rawName: string,
  rawScore: number,
  rawLevel: number
): Promise<HighScoreRecord> {
  const name = sanitizeInitials(rawName);
  const score = Math.min(MAX_SCORE, Math.max(0, Math.floor(rawScore)));
  const level = Math.min(MAX_LEVEL, Math.max(MIN_LEVEL, Math.floor(rawLevel)));
  const date = new Date().toISOString().slice(0, 10);

  if (!NAME_PATTERN.test(name)) {
    throw new Error('Initials must be 1 to 6 letters or numbers.');
  }
  if (score < MIN_SCORE) {
    throw new Error(`Minimum score to post globally is ${MIN_SCORE}.`);
  }
  if (!DATE_PATTERN.test(date)) {
    throw new Error('Invalid date format.');
  }

  const scoreId = `run_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const docPath = `${COLLECTION_PATH}/${scoreId}`;

  try {
    await setDoc(doc(db, COLLECTION_PATH, scoreId), {
      name,
      score,
      level,
      date,
      createdAt: serverTimestamp(),
    });
    return {
      id: scoreId,
      name,
      score,
      level,
      date,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, docPath);
  }
}
