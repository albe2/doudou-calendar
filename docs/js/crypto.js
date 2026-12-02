// Partagé entre le navigateur et scripts/build.mjs.
const enc = new TextEncoder();
const dec = new TextDecoder();

export const ITERATIONS = 600_000;

// « Mon Doudou, à moi ! » et « mon doudou a moi » donnent le même code.
export function normalizeCode(code) {
  return code
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export function toBase64(bytes) {
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(bin);
}

export function fromBase64(text) {
  return Uint8Array.from(atob(text), (c) => c.charCodeAt(0));
}

export async function deriveKeyBytes(code, salt, iterations) {
  const base = await crypto.subtle.importKey('raw', enc.encode(normalizeCode(code)), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations }, base, 256);
  return new Uint8Array(bits);
}

export function importKey(bytes) {
  return crypto.subtle.importKey('raw', bytes, 'AES-GCM', false, ['encrypt', 'decrypt']);
}

// Le nom du fichier est authentifié : on ne peut pas intervertir deux jours.
export async function encryptJson(key, name, value) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const params = { name: 'AES-GCM', iv, additionalData: enc.encode(name) };
  const body = new Uint8Array(await crypto.subtle.encrypt(params, key, enc.encode(JSON.stringify(value))));
  const out = new Uint8Array(12 + body.length);
  out.set(iv);
  out.set(body, 12);
  return out;
}

export async function decryptJson(key, name, bytes) {
  const params = { name: 'AES-GCM', iv: bytes.subarray(0, 12), additionalData: enc.encode(name) };
  const plain = await crypto.subtle.decrypt(params, key, bytes.subarray(12));
  return JSON.parse(dec.decode(plain));
}
