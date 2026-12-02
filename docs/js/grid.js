import { $, h, pick, toast } from './dom.js';
import { isOpened } from './store.js';
import { list } from './texts.js';
import { loadBon } from './vault.js';

// Mise en page : w = large, t = haute, b = géante. L'ordre remplit 12 rangées de 3 sans trou.
const AREAS = [
  [7, 7, 15], [18, 3, 15], [12, 21, 9], [1, 10, 10], [1, 5, 22], [16, 16, 13],
  [24, 24, 4], [24, 24, 4], [8, 20, 11], [8, 2, 2], [17, 17, 14], [6, 19, 23],
];

let lastTaunt;

export function initGrid(onOpen) {
  const grid = $('grid');
  grid.style.gridTemplateAreas = AREAS.map((row) => `"${row.map((n) => `d${n}`).join(' ')}"`).join(' ');
  for (const day of [...new Set(AREAS.flat())]) {
    const cell = h('button', { class: 'cell', type: 'button', 'data-day': day, style: { 'grid-area': `d${day}` },
      onclick: () => {
        if (cell.dataset.state !== 'locked') return onOpen(day);
        const taunts = list('bloquée');
        lastTaunt = pick(taunts.length > 1 ? taunts.filter((x) => x !== lastTaunt) : taunts);
        toast(lastTaunt);
        const cls = pick(['flee', 'nope']);
        cell.classList.remove('flee', 'nope');
        void cell.offsetWidth;
        cell.classList.add(cls);
      } },
      h('span', { class: 'cell-price' }, String(day), h('sup', {}, 'déc')),
      h('span', { class: 'cell-tag' }));
    cell.addEventListener('animationend', (e) => {
      if (['flee', 'nope'].includes(e.animationName)) cell.classList.remove('flee', 'nope');
    });
    grid.append(cell);
  }
}

export function renderGrid(unlocked) {
  for (const cell of $('grid').children) {
    const day = Number(cell.dataset.day);
    let state = 'locked';
    let tag = 'Bientôt';
    if (isOpened(day)) [state, tag] = ['opened', 'Ouvert'];
    else if (day === unlocked) [state, tag] = ['today', 'Dispo !'];
    else if (day < unlocked) [state, tag] = ['late', 'À rattraper'];
    if (cell.dataset.state === state) continue;
    cell.dataset.state = state;
    cell.querySelector('.cell-tag').textContent = tag;
    cell.setAttribute('aria-label', `${day} décembre, ${tag}`);
    if (state === 'opened') {
      loadBon(day).then(({ thumb, focus, bon }) => {
        if (thumb) {
          cell.style.backgroundImage = `url("${thumb}")`;
          cell.style.backgroundPosition = `${focus[0]}% ${focus[1]}%`;
        } else cell.dataset.emoji = bon.emoji || '🎟️';
      }, () => {});
    }
  }
}
