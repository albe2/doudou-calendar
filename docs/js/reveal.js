import { $, h, reducedMotion, sleep, toast } from './dom.js';
import { coupon } from './coupon.js';
import { runEffect } from './effects.js';
import { playGame } from './games/index.js';
import { getDoudous, photobomb } from './doudous.js';
import { getHeads } from './heads.js';
import { polaroid, releaseMedia } from './polaroid.js';
import { t } from './texts.js';
import { isOpened, markOpened } from './store.js';
import { loadBon, loadDay, loadExtra } from './vault.js';

const stage = $('stage');
const body = $('stage-body');
let session = null;

export function initStage() {
  $('stage-close').addEventListener('click', () => stage.close());
  stage.addEventListener('close', () => {
    // L'événement arrive après coup : une autre case a pu être ouverte entre-temps.
    if (stage.open) return;
    session?.abort(new DOMException('fermé', 'AbortError'));
    session = null;
    body.replaceChildren();
    releaseMedia();
    document.body.classList.remove('locked');
  });
}

// Ouvre la scène pour une nouvelle partie et renvoie son signal d'annulation.
export function startSession() {
  session?.abort(new DOMException('fermé', 'AbortError'));
  session = new AbortController();
  body.replaceChildren(h('p', { class: 'loading' }, 'Déballage…'));
  document.body.classList.add('locked');
  if (!stage.open) stage.showModal();
  return session.signal;
}

// preview : la page de test rejoue une case sans la marquer ouverte.
export async function openDay(day, config, { replay = false, preview = false, onOpened = () => {} } = {}) {
  const signal = startSession();

  let data;
  let bonFile;
  let heads;
  let doudous;
  try {
    [data, bonFile, heads, doudous] = await Promise.all([loadDay(day), loadBon(day), getHeads(), getDoudous()]);
  } catch {
    if (signal.aborted) return;
    body.replaceChildren(h('div', { class: 'game' }, h('h2', {}, 'Oups, pas de réseau'),
      h('button', { class: 'btn', type: 'button', onclick: () => openDay(day, config, { replay, preview, onOpened }) }, 'Réessayer')));
    return;
  }
  if (signal.aborted) return;

  const { bon } = bonFile;
  const firstTime = !isOpened(day) || preview;
  try {
    if (firstTime || replay) {
      if (!reducedMotion()) {
        body.replaceChildren(h('div', { class: 'parcel', 'aria-hidden': 'true' }, '💝'));
        await sleep(1100, signal);
      }
      await playGame(body, { day, data, heads, config, prize: bon.title, signal });
      if (!preview) {
        markOpened(day);
        onOpened(day);
      }
    }
    showReveal(day, data, bon, heads, doudous, () => openDay(day, config, { replay: true, preview, onOpened }));
    if (firstTime || replay) await runEffect(data.effect, $('fx'), heads, signal);
  } catch (err) {
    if (signal.aborted) return;
    console.error(err);
    toast('Petit bug, réessaie.');
    stage.close();
  }
}

function showReveal(day, data, bon, heads, doudous, onReplay) {
  body.replaceChildren(h('div', { class: 'reveal' },
    h('p', { class: 'bravo' }, day === 24 ? t('victoire noël') : t('victoire')),
    polaroid(data, heads, photobomb(doudous)),
    coupon(day, bon, { big: true }),
    h('div', { class: 'reveal-actions' },
      h('button', { class: 'btn', type: 'button', onclick: () => stage.close() }, 'Ranger dans mes bons'),
      h('button', { class: 'btn-link', type: 'button', onclick: onReplay }, 'Rejouer'))));
  stage.scrollTop = 0;
}

export async function openExtra(n) {
  const signal = startSession();
  try {
    const [data, heads] = await Promise.all([loadExtra(n), getHeads()]);
    if (signal.aborted) return;
    body.replaceChildren(h('div', { class: 'reveal' }, h('p', { class: 'bravo' }, 'Photo secrète !'), polaroid(data, heads),
      h('button', { class: 'btn', type: 'button', onclick: () => stage.close() }, 'Fermer')));
    await runEffect('head-confetti', $('fx'), heads, signal);
  } catch (err) {
    if (signal.aborted) return;
    console.error(err);
    toast('Pas de réseau, elle reste dans tes bons.');
    stage.close();
  }
}
