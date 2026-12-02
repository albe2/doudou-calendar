import { h, pick, shuffle, sleep } from '../dom.js';
import { t } from '../texts.js';

const SIZE = 3;

// Carré centré sur les visages.
async function square(src, focus) {
  const img = new Image();
  img.src = src;
  await img.decode();
  const side = Math.min(img.naturalWidth, img.naturalHeight);
  const at = (total, pct) => Math.max(0, Math.min(total - side, (total * pct) / 100 - side / 2));
  const canvas = h('canvas', { width: 720, height: 720 });
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#ffd0e1';
  ctx.fillRect(0, 0, 720, 720);
  ctx.drawImage(img, at(img.naturalWidth, focus[0]), at(img.naturalHeight, focus[1]), side, side, 0, 0, 720, 720);
  return canvas.toDataURL('image/jpeg', 0.85);
}

export async function play(box, { data, heads, signal }) {
  const { src, focus } = data.puzzle ?? (data.media ? { src: data.media.images[0], focus: data.media.focus } : { src: pick(heads).src, focus: [50, 50] });
  const url = await square(src, focus);
  const n = SIZE * SIZE;
  let order = shuffle([...Array(n).keys()]);
  while (order.filter((v, i) => v === i).length > 1) order = shuffle(order);

  const msg = h('p', { class: 'hint', role: 'status' }, t('puzzle aide'));
  const tiles = order.map(() => h('button', { class: 'tile', type: 'button' }));
  const board = h('div', { class: 'puzzle' }, tiles);
  box.append(h('h2', {}, t('puzzle titre')), board, msg);

  const paint = () => tiles.forEach((tile, i) => {
    const v = order[i];
    tile.style.backgroundImage = `url(${url})`;
    tile.style.backgroundPosition = `${(v % SIZE) * 50}% ${Math.floor(v / SIZE) * 50}%`;
    tile.setAttribute('aria-label', `Case ${i + 1}, morceau ${v + 1}`);
  });
  paint();

  await new Promise((resolve) => {
    let picked = null;
    tiles.forEach((tile, i) => tile.addEventListener('click', () => {
      if (picked === null) { picked = i; tile.classList.add('picked'); return; }
      tiles[picked].classList.remove('picked');
      [order[picked], order[i]] = [order[i], order[picked]];
      picked = null;
      paint();
      if (order.every((v, k) => v === k)) resolve();
    }, { signal }));
  });
  board.classList.add('solved');
  msg.textContent = t('puzzle gagné');
  await sleep(1100, signal);
}
