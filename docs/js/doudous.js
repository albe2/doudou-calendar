// Running gag : les doudous détourés traversent l'écran et s'incrustent sur les photos.
import { h, pick, rand, reducedMotion, toast } from './dom.js';
import { load } from './vault.js';

let job;

export function getDoudous() {
  job ??= load('doudous')
    .then((list) => Promise.all(list.map(async ({ name, src, lines }) => {
      const img = new Image();
      img.src = src;
      await img.decode().catch(() => {});
      return { name, img, lines };
    })))
    .then((list) => list.filter((d) => d.img.naturalWidth > 0))
    .catch(() => { job = undefined; return []; });
  return job;
}

const say = (d) => (d.lines.length ? `${d.name} : « ${pick(d.lines)} »` : `${d.name} est passé par là.`);

// Un doudou traverse l'écran en tournoyant ; le toucher le fait parler.
export async function initFlybys() {
  const doudous = await getDoudous();
  if (!doudous.length || reducedMotion()) return;
  const fly = () => {
    if (!document.hidden && !document.querySelector('dialog[open], .flyby')) {
      const d = pick(doudous);
      const ltr = Math.random() < 0.5;
      const btn = h('button', { class: 'flyby', type: 'button', 'aria-label': d.name,
        style: { '--from': ltr ? '-30vw' : '110vw', '--to': ltr ? '110vw' : '-30vw', '--y': `${rand(15, 70)}vh`, '--spin': `${ltr ? 1 : -1}turn`, '--t': `${rand(4, 6.5)}s` } },
        h('img', { src: d.img.src, alt: '', draggable: 'false' }));
      btn.addEventListener('click', () => {
        toast(say(d));
        btn.classList.add('hit');
      });
      btn.addEventListener('animationend', (e) => { if (e.animationName === 'flyby') btn.remove(); });
      document.body.append(btn);
    }
    setTimeout(fly, rand(9000, 16000));
  };
  setTimeout(fly, 6000);
}

// Un doudou surgit d'un coin de la photo, avec une bulle.
export function photobomb(doudous) {
  if (!doudous.length) return null;
  const d = pick(doudous);
  const side = pick(['left', 'right']);
  return h('div', { class: `photobomb ${side}`, 'aria-hidden': 'true' },
    h('span', { class: 'bubble' }, d.lines.length ? pick(d.lines) : `Coucou, c'est ${d.name} !`),
    h('img', { src: d.img.src, alt: '' }));
}
