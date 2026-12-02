// Progression et clé, sur ce téléphone uniquement.
const KEY = 'doudou:key';
const STATE = 'doudou:state';

let state = { opened: {}, used: {}, caught: 0 };
let keyText = null;

function read(name) {
  try { return localStorage.getItem(name); } catch { return null; }
}
function write(name, value) {
  try {
    if (value === null) localStorage.removeItem(name);
    else localStorage.setItem(name, value);
  } catch {
    // Navigation privée : la progression reste en mémoire.
  }
}

try {
  const saved = JSON.parse(read(STATE));
  if (saved) state = { opened: saved.opened ?? {}, used: saved.used ?? {}, caught: saved.caught ?? 0 };
} catch {
  // Sauvegarde illisible : on repart de zéro.
}
keyText = read(KEY);

const save = () => write(STATE, JSON.stringify(state));

export const getKey = () => keyText;
export function setKey(text) { keyText = text; write(KEY, text); }

export const isOpened = (day) => day in state.opened;
export const isUsed = (day) => day in state.used;
export const usedAt = (day) => state.used[day];
export const openedDays = () => Object.keys(state.opened).map(Number).sort((a, b) => a - b);

export const caughtCount = () => state.caught;
export function addCaught() {
  state.caught++;
  save();
  return state.caught;
}

export function markOpened(day) {
  if (!isOpened(day)) state.opened[day] = new Date().toISOString();
  save();
}
export function setUsed(day, used) {
  if (used) state.used[day] = new Date().toISOString();
  else delete state.used[day];
  save();
}
