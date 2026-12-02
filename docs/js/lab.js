// Page de test (/games) : lance chaque jeu, chaque effet et chaque case à la demande. Locale uniquement.
import { $, h, isLocal, pick } from './dom.js';
import { EFFECT_NAMES, runEffect } from './effects.js';
import { playGame } from './games/index.js';
import { getHeads } from './heads.js';
import { initStage, openDay, startSession } from './reveal.js';
import { setTexts } from './texts.js';
import { loadBon, loadDay, unlockWithSavedKey } from './vault.js';

const GAMES = [
  { name: 'scratch', title: 'Ticket à gratter', emoji: '🪙', text: 'Gratter les têtes pour révéler le bon.' },
  { name: 'puzzle', title: 'Puzzle photo', emoji: '🧩', text: 'Échanger les 9 morceaux de la photo du jour.' },
  { name: 'balloons', title: 'Ballons', emoji: '🎈', text: 'Éclater 12 ballons-têtes.' },
  { name: 'moles', title: 'Tape-taupe', emoji: '🔨', text: 'Taper 12 têtes qui sortent des trous.' },
  { name: 'quiz', title: 'Quiz', emoji: '❓', text: 'Une question, une tête moqueuse à chaque erreur.' },
  { name: 'memory', title: 'Memory', emoji: '🃏', text: 'Retrouver les 6 paires de têtes.' },
  { name: 'wheel', title: 'Roue truquée', emoji: '🎡', text: 'Tombe sur une fausse option, puis glisse vers le bon.' },
  { name: 'finale', title: 'Finale du 24', emoji: '🎁', text: 'Les 5 épreuves à la suite.' },
];

const SAMPLE = {
  quiz: { question: 'Question de test : quelle est la bonne réponse ?', choices: ['Celle-ci', 'Pas celle-là', 'Encore moins'], answer: 'Celle-ci' },
  wheel: ['Faire la vaisselle', 'Un caillou', 'Rien du tout', 'Sortir les poubelles', 'Une chaussette seule'],
};

let config;
let heads;
let photoDay = null;

function winScreen(onReplay) {
  $('stage-body').replaceChildren(h('div', { class: 'reveal' },
    h('p', { class: 'bravo' }, 'Gagné !'),
    h('div', { class: 'reveal-actions' },
      h('button', { class: 'btn', type: 'button', onclick: onReplay }, 'Rejouer'),
      h('button', { class: 'btn-link', type: 'button', onclick: () => $('stage').close() }, 'Fermer'))));
}

async function launchGame(game) {
  const signal = startSession();
  try {
    // Une vraie photo pour le puzzle : celle du jour 1.
    photoDay ??= await loadDay(1).catch(() => ({ media: null }));
    const data = { ...SAMPLE, game: game.name, media: photoDay.media, puzzle: null };
    await playGame($('stage-body'), { day: 1, data, heads, config, prize: 'Bon de test', signal });
    winScreen(() => launchGame(game));
    await runEffect(pick(EFFECT_NAMES), $('fx'), heads, signal);
  } catch (err) {
    if (!signal.aborted) console.error(err);
  }
}

async function launchEffect(name) {
  const signal = startSession();
  winScreen(() => launchEffect(name));
  $('stage-body').querySelector('.bravo').textContent = name === 'all' ? 'Tous les effets' : name;
  await runEffect(name, $('fx'), heads, signal);
}

function render() {
  $('lab-games').replaceChildren(...GAMES.map((game) => h('button', { class: 'lab-card', type: 'button', onclick: () => launchGame(game) },
    h('span', { class: 'lab-emoji', 'aria-hidden': 'true' }, game.emoji),
    h('span', { class: 'lab-title' }, game.title),
    h('span', { class: 'lab-text' }, game.text))));

  $('lab-effects').replaceChildren(...[...EFFECT_NAMES, 'all'].map((name) => h('button', { class: 'btn btn-small', type: 'button', onclick: () => launchEffect(name) },
    name === 'all' ? 'Tous à la suite' : name)));

  $('lab-days').replaceChildren(...Array.from({ length: 24 }, (_, i) => {
    const day = i + 1;
    const title = h('span', { class: 'lab-day-bon' }, '…');
    const card = h('button', { class: 'lab-day', type: 'button', onclick: () => openDay(day, config, { preview: true }) },
      h('span', { class: 'lab-day-num' }, String(day)), title);
    loadBon(day).then(({ bon, thumb, focus }) => {
      title.textContent = `${bon.emoji ?? ''} ${bon.title}`.trim();
      if (thumb) {
        card.style.backgroundImage = `url("${thumb}")`;
        card.style.backgroundPosition = `${focus[0]}% ${focus[1]}%`;
      }
    }, () => { title.textContent = 'Illisible'; });
    return card;
  }));
}

async function start() {
  if (!isLocal) {
    $('lab-msg').textContent = 'Cette page de test n\'existe qu\'en local.';
    return;
  }
  config = await unlockWithSavedKey().catch(() => null);
  if (!config) {
    $('lab-msg').replaceChildren('Entre d\'abord le code sur ', h('a', { href: './' }, 'le calendrier'), ', puis reviens ici.');
    return;
  }
  setTexts(config);
  heads = await getHeads();
  initStage();
  render();
  $('lab-msg').hidden = true;
  $('lab').hidden = false;
}

start();
