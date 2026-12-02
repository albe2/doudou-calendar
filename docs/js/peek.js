// Têtes baladeuses : elles surgissent sur la grille ; en attraper débloque des photos secrètes.
import { h, pick, rand, reducedMotion, shuffle, toast } from './dom.js';
import { getHeads } from './heads.js';
import { list } from './texts.js';
import { openExtra } from './reveal.js';
import { addCaught, caughtCount } from './store.js';

export const PER_EXTRA = 5;
export const unlockedExtras = (config) => Math.min(config.extras, Math.floor(caughtCount() / PER_EXTRA));


export async function initPeek(config) {
  const heads = await getHeads();
  const row = h('div', { class: 'head-row', 'aria-hidden': 'true' }, shuffle(heads).slice(0, 5).map((img, i) => h('img', { src: img.src, alt: '', style: { '--i': i } })));
  document.querySelector('.flyer-head').after(row);

  const show = () => {
    const busy = document.hidden || document.querySelector('dialog[open], .peek');
    if (!busy) {
      const side = pick(['left', 'right']);
      const btn = h('button', { class: `peek ${side}`, type: 'button', 'aria-label': 'Attraper la tête', style: { top: `${rand(22, 68)}%` } },
        h('img', { src: pick(heads).src, alt: '', draggable: 'false' }));
      const hide = () => { btn.classList.add('out'); setTimeout(() => btn.remove(), 400); };
      const timer = setTimeout(hide, 3200);
      btn.addEventListener('click', () => {
        if (btn.classList.contains('caught')) return;
        clearTimeout(timer);
        btn.classList.add('caught');
        const before = unlockedExtras(config);
        const n = addCaught();
        const after = unlockedExtras(config);
        setTimeout(() => {
          btn.remove();
          if (after > before) openExtra(after);
        }, 450);
        if (after === before) toast(`${pick(list('tête attrapée'))} ${n} tête${n > 1 ? 's' : ''} attrapée${n > 1 ? 's' : ''}`);
      });
      document.body.append(btn);
    }
    setTimeout(show, reducedMotion() ? 12_000 : rand(5000, 10_000));
  };
  setTimeout(show, 3500);
}
