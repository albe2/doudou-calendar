import { $, h, toast } from './dom.js';
import { coupon } from './coupon.js';
import { PER_EXTRA, unlockedExtras } from './peek.js';
import { openExtra } from './reveal.js';
import { caughtCount, isUsed, openedDays, setUsed, usedAt } from './store.js';
import { loadBon } from './vault.js';

let config;
let onChange = () => {};

export function initCarnet(cfg, changed) {
  config = cfg;
  onChange = changed;
  $('open-carnet').addEventListener('click', () => {
    document.body.classList.add('locked');
    $('carnet').showModal();
    render();
  });
  $('carnet-close').addEventListener('click', () => $('carnet').close());
  $('carnet').addEventListener('close', () => {
    if (!$('stage').open) document.body.classList.remove('locked');
  });
}

export const availableCount = () => openedDays().filter((d) => !isUsed(d)).length;

async function render() {
  const list = $('carnet-list');
  const days = openedDays();
  if (!days.length) {
    list.replaceChildren(...[h('p', { class: 'empty' }, 'Vide. Comme le frigo un dimanche soir. Ouvre une case !'), secrets()].filter(Boolean));
    return;
  }
  const results = await Promise.allSettled(days.map(loadBon));
  const cards = days.map((day, i) => ({ day, bon: results[i].value?.bon })).filter((c) => c.bon);
  const section = (title, items) => (items.length ? h('section', {}, h('h3', { class: 'carnet-sub' }, title), items.map(card)) : null);
  list.replaceChildren(...[
    section('À dépenser', cards.filter((c) => !isUsed(c.day))),
    section('Déjà consommés', cards.filter((c) => isUsed(c.day))),
    secrets(),
    cards.length < days.length ? h('p', { class: 'empty' }, 'Certains bons n\'ont pas pu être chargés. Vérifie ta connexion.') : null,
  ].filter(Boolean));
}

function secrets() {
  if (!config.extras) return null;
  const n = unlockedExtras(config);
  const left = PER_EXTRA - (caughtCount() % PER_EXTRA);
  const s = left > 1 ? 's' : '';
  return h('section', {}, h('h3', { class: 'carnet-sub' }, `Photos secrètes ${n} / ${config.extras}`),
    h('p', {}, n < config.extras ? `Attrape encore ${left} tête${s} baladeuse${s} sur le calendrier.` : 'Tu les as toutes !'),
    h('div', { class: 'secrets' }, Array.from({ length: n }, (_, i) => h('button', { class: 'btn btn-small', type: 'button',
      'aria-label': `Photo secrète ${i + 1}`, onclick: () => { $('carnet').close(); openExtra(i + 1); } }, String(i + 1)))));
}

function card({ day, bon }) {
  if (!isUsed(day)) return coupon(day, bon, {}, h('button', { class: 'btn btn-small', type: 'button', onclick: () => use(day) }, 'Utiliser'));
  const date = new Date(usedAt(day)).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' });
  return coupon(day, bon, { used: true }, h('span', { class: 'used-date' }, `Le ${date}`),
    h('button', { class: 'btn-link', type: 'button', onclick: () => { setUsed(day, false); changed(); } }, 'Annuler'));
}

function changed() {
  render();
  onChange();
}

function use(day) {
  setUsed(day, true);
  changed();
  toast('Bon utilisé ! 💕');
}
