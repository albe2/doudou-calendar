import { h, shuffle } from '../dom.js';
import { drawHead } from '../heads.js';
import { t } from '../texts.js';

export function play(box, { heads: all, prize, signal }) {
  return new Promise((resolve) => {
    const canvas = h('canvas', { class: 'scratch-canvas' });
    const card = h('div', { class: 'scratch-card' }, h('div', { class: 'scratch-prize' }, prize), canvas);
    const heads = shuffle(all);
    box.append(h('h2', {}, t('grattage titre')), card, h('p', { class: 'hint' }, t('grattage aide')));

    const w = card.clientWidth;
    const hgt = card.clientHeight;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = w * dpr;
    canvas.height = hgt * dpr;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.scale(dpr, dpr);
    ctx.fillStyle = '#f4c6d7';
    ctx.fillRect(0, 0, w, hgt);
    const step = 92;
    for (let y = 0, r = 0; y < hgt + step; y += step, r++) {
      for (let x = r % 2 ? step / 2 : 0, c = 0; x < w + step; x += step, c++) drawHead(ctx, heads[(r + c) % heads.length], x, y, 78, (c % 2 ? 1 : -1) * 0.2);
    }

    let last = null;
    let moves = 0;
    let done = false;
    const pos = (e) => {
      const r = canvas.getBoundingClientRect();
      return { x: (e.clientX - r.left) * (w / r.width), y: (e.clientY - r.top) * (hgt / r.height) };
    };
    const cleared = () => {
      const d = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      let empty = 0;
      let total = 0;
      for (let i = 3; i < d.length; i += 4 * 61) { total++; if (d[i] < 40) empty++; }
      return empty / total;
    };
    const scratch = (e) => {
      if (!last || done) return;
      const p = pos(e);
      ctx.globalCompositeOperation = 'destination-out';
      ctx.lineWidth = 46;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(last.x, last.y);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
      last = p;
      if (++moves % 8 === 0 && cleared() > 0.55) {
        done = true;
        canvas.classList.add('gone');
        setTimeout(resolve, 700);
      }
    };
    canvas.addEventListener('pointerdown', (e) => { canvas.setPointerCapture(e.pointerId); last = pos(e); scratch(e); }, { signal });
    canvas.addEventListener('pointermove', scratch, { signal });
    canvas.addEventListener('pointerup', () => { last = null; }, { signal });
    canvas.addEventListener('pointercancel', () => { last = null; }, { signal });
  });
}
