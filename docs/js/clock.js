// Heure du serveur plutôt que celle du téléphone. Décembre à Paris est toujours en UTC+1.
import { isLocal } from './dom.js';

let offset = 0;

// Vraie date partout. Sur l'ordi de développement seulement, ?date=2026-12-10 simule un jour.
const fakeParam = isLocal && new URLSearchParams(location.search).get('date');
const fake = fakeParam ? Date.parse(`${fakeParam.includes('T') ? fakeParam : `${fakeParam}T12:00:00`}+01:00`) : NaN;

export async function syncClock() {
  if (!Number.isNaN(fake)) {
    offset = fake - (performance.timeOrigin + performance.now());
    return;
  }
  try {
    const res = await fetch(`data/manifest.json?t=${Date.now()}`, { method: 'HEAD', cache: 'no-store' });
    const date = Date.parse(res.headers.get('Date'));
    if (!Number.isNaN(date)) offset = date - Date.now();
  } catch {
    // Hors ligne : on garde l'heure du téléphone.
  }
}

export const now = () => Date.now() + offset;
export const dayStart = (year, day) => Date.parse(`${year}-12-${String(day).padStart(2, '0')}T00:00:00+01:00`);

// Nombre de cases ouvrables : 0 avant le 1er décembre, 24 à partir du 24.
export function unlockedDays(year) {
  let n = 0;
  while (n < 24 && now() >= dayStart(year, n + 1)) n++;
  return n;
}
