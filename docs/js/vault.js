// Déverrouillage et lecture des fichiers chiffrés.
import { decryptJson, deriveKeyBytes, fromBase64, importKey, toBase64 } from './crypto.js';
import { getKey, setKey } from './store.js';

let key = null;
const cache = new Map();

async function download(path) {
  const res = await fetch(`data/${path}`, { cache: 'no-cache' });
  if (!res.ok) throw new Error(`${path} : ${res.status}`);
  return res;
}

export function load(name) {
  if (!cache.has(name)) {
    const job = download(`${name}.bin`)
      .then((res) => res.arrayBuffer())
      .then((buf) => decryptJson(key, name, new Uint8Array(buf)));
    job.catch(() => cache.delete(name));
    cache.set(name, job);
  }
  return cache.get(name);
}

const dayId = (day) => String(day).padStart(2, '0');
export const loadDay = (day) => load(`d${dayId(day)}`);
export const loadExtra = (n) => load(`x${dayId(n)}`);
export const loadBon = (day) => load(`b${dayId(day)}`);

// Un mauvais code fait échouer le déchiffrement ; une panne réseau remonte telle quelle.
async function tryKey(bytes) {
  key = await importKey(bytes);
  const buf = new Uint8Array(await (await download('config.bin')).arrayBuffer());
  try {
    return await decryptJson(key, 'config', buf);
  } catch {
    key = null;
    return null;
  }
}

export async function unlockWithSavedKey() {
  const saved = getKey();
  if (!saved) return null;
  const config = await tryKey(fromBase64(saved));
  if (!config) setKey(null);
  return config;
}

export async function unlockWithCode(code) {
  const { salt, iterations } = await (await download('manifest.json')).json();
  const bytes = await deriveKeyBytes(code, fromBase64(salt), iterations);
  const config = await tryKey(bytes);
  if (config) setKey(toBase64(bytes));
  return config;
}
