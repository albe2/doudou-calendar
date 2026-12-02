import { h, shuffle, sleep } from '../dom.js';
import { t } from '../texts.js';

const PAIRS = 6;

export function play(box, { heads, signal }) {
  return new Promise((resolve) => {
    const faces = shuffle(heads).slice(0, PAIRS);
    const msg = h('p', { class: 'hint', role: 'status' }, t('memory aide'));
    let open = [];
    let found = 0;
    let busy = false;
    const cards = shuffle([...faces, ...faces].map((img, i) => ({ img, id: i % faces.length }))).map(({ img, id }, i) => {
      const card = h('button', { class: 'memo', type: 'button', 'data-id': id, 'aria-label': `Carte ${i + 1}` },
        h('span', { class: 'memo-in' }, h('span', { class: 'memo-back' }, '♥'), h('span', { class: 'memo-face' }, h('img', { src: img.src, alt: '', draggable: 'false' }))));
      card.addEventListener('click', async () => {
        if (busy || card.classList.contains('up')) return;
        card.classList.add('up');
        open.push(card);
        if (open.length < 2) return;
        const [a, b] = open;
        open = [];
        if (a.dataset.id === b.dataset.id) {
          a.classList.add('ok');
          b.classList.add('ok');
          found++;
          if (found === faces.length) {
            msg.textContent = t('memory gagné');
            await sleep(900, signal).then(resolve, () => {});
          }
          return;
        }
        busy = true;
        await sleep(800, signal).catch(() => {});
        a.classList.remove('up');
        b.classList.remove('up');
        busy = false;
      }, { signal });
      return card;
    });
    box.append(h('h2', {}, t('memory titre')), h('div', { class: 'memos' }, cards), msg);
  });
}
