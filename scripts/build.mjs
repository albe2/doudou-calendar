// Lit content/, vérifie, réduit photos et vidéos et écrit les fichiers chiffrés dans docs/data/.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { norm, parseTextes } from './textes.mjs';
import { ITERATIONS, decryptJson, deriveKeyBytes, encryptJson, fromBase64, importKey, normalizeCode, toBase64 } from '../docs/js/crypto.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'docs/data');
const CONTENT = join(ROOT, 'content');
// Conversions déjà faites, rangées avec le contenu privé : un build sans changement est rapide et identique.
const CACHE = join(CONTENT, '.cache');

const EFFECTS = ['head-confetti', 'heart-rain', 'giant-head', 'dvd-heads', 'gift-explosion', 'head-snow', 'glitch', 'emoji-rain', 'doudou-storm', 'all'];
// Si « jeu » manque : jamais deux fois le même jeu de suite ; le 24 est la finale.
const DEFAULT_GAMES = [
  'scratch', 'puzzle', 'balloons', 'quiz', 'memory', 'wheel', 'puzzle', 'quiz', 'scratch', 'moles', 'memory', 'wheel',
  'quiz', 'puzzle', 'balloons', 'scratch', 'memory', 'quiz', 'wheel', 'moles', 'puzzle', 'quiz', 'memory', 'finale',
];
const VIDEOS = ['.mov', '.mp4', '.m4v'];

const errors = [];
const warnings = [];

if (!existsSync(join(CONTENT, 'textes.md'))) {
  console.error('content/textes.md est introuvable.\nCrée-le avec : cp -R content.example content');
  process.exit(1);
}

const parsed = parseTextes(readFileSync(join(CONTENT, 'textes.md'), 'utf8'));
const data = parsed.data;
errors.push(...parsed.errors);

function checkCode(code) {
  const clean = normalizeCode(String(code ?? ''));
  if (!clean) errors.push('Réglages : « code » est vide.');
  else if (clean === 'code a changer') warnings.push('Le code secret est encore celui de l\'exemple : à changer avant de publier.');
  else if (clean.split(' ').length < 4 || clean.length < 16) {
    warnings.push('Code secret facile à deviner par un programme : préfère une phrase de 4 mots ou plus.');
  }
}

checkCode(data.code);
if (!Number.isInteger(data.year)) errors.push('Réglages : « année » doit être une année, par exemple 2026.');
const numbers = data.days.map((d) => d.day);
for (let n = 1; n <= 24; n++) {
  const count = numbers.filter((x) => x === n).length;
  if (count !== 1) errors.push(`« ## Jour ${n} » doit apparaître une fois (trouvé ${count} fois).`);
}
if (numbers.some((n) => !(n >= 1 && n <= 24))) errors.push('Un jour est hors de 1 → 24.');

const quizPool = [...data.quizzes];
const missingPhotos = [];
const decoys = data.wheelDecoys;

// Garde les fichiers présents ; "photo" est un nom ou une liste (photos qui alternent).
function sources(photo) {
  return [photo ?? []].flat().filter((name) => {
    const ok = existsSync(join(CONTENT, 'photos', name));
    if (!ok) missingPhotos.push(name);
    return ok;
  });
}

const days = [...data.days].sort((a, b) => a.day - b.day).map((d) => {
  const day = { ...d, game: d.game ?? DEFAULT_GAMES[d.day - 1] };
  day.effect = d.effect ?? (d.day === 24 ? 'all' : EFFECTS[(d.day - 1) % 8]);
  if (!d.bon.title) errors.push(`Jour ${d.day} : « bon » manque.`);
  // Les questions sont posées dans l'ordre du fichier, aux jours « quiz » puis à la finale.
  if (day.game === 'quiz' || day.game === 'finale') {
    if (!quizPool.length) errors.push(`Jour ${d.day} : plus de question disponible dans « ## Quiz ».`);
    day.quiz = quizPool.shift() ?? null;
  }
  if (day.game === 'wheel' || day.game === 'finale') {
    day.wheel = Array.from({ length: Math.min(5, decoys.length) }, (_, i) => decoys[(d.day * 3 + i) % decoys.length]);
    if (day.wheel.length < 2) errors.push(`Jour ${d.day} : la roue a besoin d'au moins 2 fausses options.`);
  }
  day.sources = sources(d.photo);
  day.puzzleSource = sources(d.puzzle)[0];
  return day;
});

const extras = data.extras.map((x) => ({ ...x, sources: sources(x.photo) })).filter((x) => x.sources.length);
if (missingPhotos.length) warnings.push(`${missingPhotos.length} photo(s) absente(s), image provisoire utilisée : ${missingPhotos.join(', ')}`);
// Espaces insécables : la ponctuation ne passe jamais seule à la ligne.
function typo(value) {
  if (typeof value === 'string') return value.replace(/ ([:;!?»])/g, '\u00a0$1').replace(/« /g, '«\u00a0');
  if (Array.isArray(value)) return value.map(typo);
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, typo(v)]));
  return value;
}

const todo = JSON.stringify(data).split('À REMPLIR').length - 1;
if (todo) warnings.push(`${todo} textes « À REMPLIR » restent dans textes.md.`);
if (quizPool.length) warnings.push(`${quizPool.length} question(s) du quiz en trop, jamais posée(s).`);

if (errors.length) {
  console.error(`✗ ${errors.length} erreur(s) :\n- ${errors.join('\n- ')}`);
  process.exit(1);
}

const tmp = mkdtempSync(join(tmpdir(), 'doudou-'));

const jobs = [];

// Met une conversion en attente ; le résultat est lu après runJobs().
function queue(op, src, max, png = false) {
  const ext = op === 'video' ? 'mp4' : png ? 'png' : 'jpg';
  const { size, mtimeMs } = statSync(src);
  const id = createHash('sha256').update(JSON.stringify([op, src, max, png, size, mtimeMs])).digest('hex').slice(0, 24);
  jobs.push({ op, src, max, png, out: join(CACHE, `${id}.${ext}`), meta: join(CACHE, `${id}.json`) });
  return jobs.length - 1;
}

function runJobs() {
  const todo = jobs.filter((job) => !existsSync(job.out) || !existsSync(job.meta));
  if (todo.length) {
    mkdirSync(CACHE, { recursive: true });
    const input = join(tmp, 'jobs.json');
    const output = join(tmp, 'results.json');
    const runs = todo.map((job, i) => ({ ...job, out: join(tmp, `${i}${extname(job.out)}`) }));
    writeFileSync(input, JSON.stringify(runs));
    execFileSync('swift', [join(ROOT, 'scripts/media.swift'), input, output], { stdio: ['ignore', 'ignore', 'pipe'] });
    JSON.parse(readFileSync(output, 'utf8')).forEach((result, i) => {
      if (result.error) throw new Error(`${todo[i].src} : ${result.error}`);
      copyFileSync(runs[i].out, todo[i].out);
      writeFileSync(todo[i].meta, JSON.stringify(result));
    });
  }
  for (const job of jobs) job.result = JSON.parse(readFileSync(job.meta, 'utf8'));
}

function dataUrl(id) {
  const { op, png, out } = jobs[id];
  const type = op === 'video' ? 'video/mp4' : png ? 'image/png' : 'image/jpeg';
  return `data:${type};base64,${readFileSync(out).toString('base64')}`;
}

function queueMedia(names) {
  if (!names.length) return null;
  const path = join(CONTENT, 'photos', names[0]);
  const isVideo = VIDEOS.includes(extname(path).toLowerCase());
  return {
    thumb: queue(isVideo ? 'poster' : 'image', path, 360),
    images: isVideo ? [queue('poster', path, 1200)] : names.map((n) => queue('image', join(CONTENT, 'photos', n), 1200)),
    video: isVideo ? queue('video', path, 0) : null,
  };
}

function readMedia(media) {
  if (!media) return { media: null, thumb: null, focus: null };
  const { focus, width, height } = jobs[media.images[0]].result;
  return {
    media: { images: media.images.map(dataUrl), video: media.video === null ? null : dataUrl(media.video), width, height, focus },
    thumb: dataUrl(media.thumb),
    focus,
  };
}

try {
  mkdirSync(OUT, { recursive: true });
  // On garde le sel existant : le code mémorisé sur son téléphone reste valable.
  const manifestPath = join(OUT, 'manifest.json');
  const salt = existsSync(manifestPath)
    ? fromBase64(JSON.parse(readFileSync(manifestPath, 'utf8')).salt)
    : crypto.getRandomValues(new Uint8Array(16));
  const key = await importKey(await deriveKeyBytes(data.code, salt, ITERATIONS));

  const files = new Map();
  files.set('config', {
    year: data.year,
    nickname: data.nickname ?? '',
    texts: data.texts,
    lists: data.lists,
    extras: extras.length,
  });

  const headsDir = join(CONTENT, 'heads');
  const headFiles = existsSync(headsDir)
    ? readdirSync(headsDir).filter((f) => ['.png', '.jpg', '.jpeg', '.heic', '.webp'].includes(extname(f).toLowerCase())).sort()
    : [];
  if (!headFiles.length) warnings.push('Aucune tête dans content/heads, têtes provisoires utilisées.');
  const headJobs = headFiles.map((f) => queue('image', join(headsDir, f), 220, true));
  // content/doudous/dragono.png s'appelle « Dragono » ; ses phrases viennent de « ## Doudous ».
  const doudouDir = join(CONTENT, 'doudous');
  const doudouFiles = existsSync(doudouDir) ? readdirSync(doudouDir).filter((f) => extname(f).toLowerCase() === '.png').sort() : [];
  const doudouJobs = doudouFiles.map((f) => queue('image', join(doudouDir, f), 300, true));
  const doudouNames = doudouFiles.map((f) => f.slice(0, -4).replace(/^\d+-/, ''));
  for (const name of Object.keys(data.doudous)) {
    if (!doudouNames.some((n) => norm(n) === name)) warnings.push(`## Doudous : pas d'image content/doudous/${name}.png pour « ${name} ».`);
  }
  const dayJobs = days.map((d) => queueMedia(d.sources));
  const puzzleJobs = days.map((d) => (d.puzzleSource ? queue('image', join(CONTENT, 'photos', d.puzzleSource), 900) : null));
  const extraJobs = extras.map((x) => queueMedia(x.sources));
  runJobs();

  files.set('heads', headJobs.map(dataUrl));
  files.set('doudous', doudouJobs.map((id, i) => ({
    name: doudouNames[i].charAt(0).toUpperCase() + doudouNames[i].slice(1),
    src: dataUrl(id),
    lines: data.doudous[norm(doudouNames[i])] ?? [],
  })));
  days.forEach((d, i) => {
    const id = String(d.day).padStart(2, '0');
    const { media, thumb, focus } = readMedia(dayJobs[i]);
    files.set(`d${id}`, {
      message: d.message ?? '',
      caption: d.caption ?? '',
      game: d.game,
      effect: d.effect,
      quiz: d.quiz ? { question: d.quiz.question, choices: d.quiz.choices, answers: d.quiz.answers } : null,
      wheel: d.wheel ?? null,
      media,
      puzzle: puzzleJobs[i] === null ? null : { src: dataUrl(puzzleJobs[i]), focus: jobs[puzzleJobs[i]].result.focus },
    });
    files.set(`b${id}`, { bon: d.bon, thumb, focus });
  });
  extras.forEach((x, i) => {
    const { media } = readMedia(extraJobs[i]);
    files.set(`x${String(i + 1).padStart(2, '0')}`, { caption: x.caption ?? '', message: x.message ?? '', media });
  });

  // Un fichier dont le contenu n'a pas changé est gardé tel quel : git ne voit que les vrais changements.
  let total = 0;
  let changed = 0;
  for (const [name, raw] of files) {
    const value = typo(raw);
    const path = join(OUT, `${name}.bin`);
    let same = false;
    if (existsSync(path)) {
      const old = await decryptJson(key, name, new Uint8Array(readFileSync(path))).catch(() => null);
      same = JSON.stringify(old) === JSON.stringify(value);
    }
    if (!same) {
      writeFileSync(path, await encryptJson(key, name, value));
      changed++;
    }
    total += statSync(path).size;
  }
  for (const f of readdirSync(OUT)) if (f.endsWith('.bin') && !files.has(f.slice(0, -4))) rmSync(join(OUT, f));
  writeFileSync(manifestPath, `${JSON.stringify({ salt: toBase64(salt), iterations: ITERATIONS })}\n`);

  console.log(`✓ ${files.size} fichiers chiffrés (${(total / 1024 / 1024).toFixed(1)} Mo) dans docs/data/, ${changed} modifié(s)`);
  if (warnings.length) console.log(`\n⚠ À noter :\n- ${warnings.join('\n- ')}`);
} finally {
  rmSync(tmp, { recursive: true, force: true });
}
