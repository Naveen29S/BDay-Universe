import { initializeApp, getApps } from 'firebase/app';
import {
  doc,
  getDoc,
  getFirestore,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';

const firebaseConfig = {
  apiKey:
    import.meta.env.VITE_FIREBASE_API_KEY ||
    'AIzaSyBSTT9Nacz_2iFVAnFR7PycKIcj2mgt6Wc',
  authDomain:
    import.meta.env.VITE_FIREBASE_AUTH_DOMAIN ||
    'bday-universe.firebaseapp.com',
  projectId:
    import.meta.env.VITE_FIREBASE_PROJECT_ID || 'bday-universe',
  storageBucket:
    import.meta.env.VITE_FIREBASE_STORAGE_BUCKET ||
    'bday-universe.firebasestorage.app',
  messagingSenderId:
    import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '860513699440',
  appId:
    import.meta.env.VITE_FIREBASE_APP_ID ||
    '1:860513699440:web:e0dbf99350bf00712616b5',
};

let cachedDb = null;

function getDb() {
  if (cachedDb) return cachedDb;
  const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
  cachedDb = getFirestore(app);
  return cachedDb;
}

async function hashSecret(secret) {
  const input = secret || 'bday-universe-default-edit-key';
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const encoded = new TextEncoder().encode(input);
    const digest = await crypto.subtle.digest('SHA-256', encoded);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  return input.slice(0, 64);
}

function randomUniverseId() {
  const chars = 'abcdefghjkmnpqrstuvwxyz23456789';
  let out = '';
  for (let i = 0; i < 12; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

export async function saveUniverseToCloud(data, existingId = '', editSecret = '') {
  const db = getDb();
  const id = existingId || randomUniverseId();
  const editKeyHash = await hashSecret(editSecret || id);
  const ref = doc(db, 'universes', id);

  const payload = {
    data: JSON.parse(JSON.stringify(data)),
    editKeyHash,
    updatedAt: serverTimestamp(),
  };

  if (!existingId) {
    payload.createdAt = serverTimestamp();
  }

  await setDoc(ref, payload, { merge: Boolean(existingId) });
  return id;
}

export async function loadUniverseFromCloud(universeId) {
  if (!universeId) return null;
  const db = getDb();
  const snap = await getDoc(doc(db, 'universes', universeId));
  if (!snap.exists()) return null;
  return snap.data()?.data || null;
}
