import { h, pick, rand, shuffle, sleep } from '../dom.js';
import { t } from '../texts.js';

const GOAL = 12;
const headImg = (img) => h('img', { src: img.src, alt: '', draggable: 'false' });

function scoreboard(box, title) {
  const score = h('p', { class: 'score', 'aria-live': 'polite' });
  box.append(h('h2', {}, title), score);
  let n = 0;
  const show = () => { score.textContent = `${n} / ${GOAL}`; };
  show();
  return () => { n++; show(); return n >= GOAL; };
}

export function balloons(box, { heads, signal }) {
  return new Promise((resolve) => {
    const hit = scoreboard(box, t('ballons titre'));
    const area = h('div', { class: 'balloon-area' });
    box.append(area);
    let done = false;

    const spawn = () => {
      if (done || signal.aborted) return;
      const b = h('button', { class: 'balloon', type: 'button', 'aria-label': 'Ballon',
        style: { '--x': `${rand(2, 76)}%`, '--t': `${rand(3.2, 5)}s`, '--c': pick(['#ff8fb8', '#eadcff', '#ffffff']) } }, headImg(pick(heads)));
      b.addEventListener('animationend', (e) => { if (e.animationName === 'rise') b.remove(); });
      const pop = () => {
        if (done || b.classList.contains('pop')) return;
        b.classList.add('pop');
        setTimeout(() => b.remove(), 260);
        if (hit()) {
          done = true;
          clearInterval(timer);
          setTimeout(resolve, 500);
        }
      };
      b.addEventListener('pointerdown', pop);
      b.addEventListener('click', pop);
      area.append(b);
    };
    const timer = setInterval(spawn, 520);
    signal.addEventListener('abort', () => clearInterval(timer), { once: true });
    spawn();
  });
}

export async function moles(box, { heads, signal }) {
  const hit = scoreboard(box, t('taupes titre'));
  const holes = Array.from({ length: 9 }, () => h('button', { class: 'hole', type: 'button', 'aria-label': 'Trou' }));
  box.append(h('div', { class: 'holes' }, holes));
  let done = false;
  for (const hole of holes) {
    const whack = () => {
      if (done || !hole.classList.contains('up')) return;
      hole.classList.remove('up');
      hole.classList.add('hit');
      setTimeout(() => hole.classList.remove('hit'), 220);
      done = hit();
    };
    hole.addEventListener('pointerdown', whack);
    hole.addEventListener('click', whack);
  }
  let pace = 1000;
  while (!done) {
    for (const hole of shuffle(holes).slice(0, Math.random() < 0.3 ? 2 : 1)) {
      hole.replaceChildren(headImg(pick(heads)));
      hole.classList.add('up');
    }
    await sleep(pace, signal);
    for (const hole of holes) hole.classList.remove('up');
    await sleep(240, signal);
    pace = Math.max(680, pace - 20);
  }
  await sleep(300, signal);
}
