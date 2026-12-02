import { h, sleep } from '../dom.js';
import { play as scratch } from './scratch.js';
import { balloons, moles } from './tap.js';
import { play as wheel } from './wheel.js';
import { play as quiz } from './quiz.js';
import { play as puzzle } from './puzzle.js';
import { play as memory } from './memory.js';
import { t } from '../texts.js';

const GAMES = { scratch, balloons, moles, wheel, quiz, puzzle, memory };
const LAZY_AFTER = 25_000;

// Aucun jeu ne bloque : un bouton « flemme » apparaît au bout d'un moment.
async function playOne(box, name, ctx) {
  const local = new AbortController();
  const stop = () => local.abort(new DOMException('fermé', 'AbortError'));
  ctx.signal.addEventListener('abort', stop, { once: true });
  const area = h('div', { class: `game game-${name}` });
  box.replaceChildren(area);
  const lazy = new Promise((resolve) => {
    const id = setTimeout(() => area.append(h('button', { class: 'btn-link', type: 'button', onclick: resolve }, t('flemme'))), LAZY_AFTER);
    local.signal.addEventListener('abort', () => clearTimeout(id), { once: true });
  });
  const closed = new Promise((_, reject) => ctx.signal.addEventListener('abort', () => reject(ctx.signal.reason), { once: true }));
  const game = GAMES[name](area, { ...ctx, signal: local.signal });
  game.catch(() => {});
  try {
    await Promise.race([game, lazy, closed]);
  } finally {
    ctx.signal.removeEventListener('abort', stop);
    stop();
  }
}

export async function playGame(box, ctx) {
  if (ctx.data.game !== 'finale') return playOne(box, ctx.data.game, ctx);
  const steps = ['quiz', 'puzzle', 'balloons', 'wheel', 'scratch'];
  for (const [i, name] of steps.entries()) {
    const last = i === steps.length - 1;
    box.replaceChildren(h('div', { class: 'game' }, h('p', { class: 'finale-step' }, `Épreuve ${i + 1} / ${steps.length}`),
      h('h2', {}, last ? t('finale dernière') : t('finale titre'))));
    await sleep(1400, ctx.signal);
    await playOne(box, name, { ...ctx, prize: last ? ctx.prize : 'Épreuve suivante' });
  }
}
